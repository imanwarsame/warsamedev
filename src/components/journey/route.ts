import * as THREE from 'three';
import { Line2 } from 'three/examples/jsm/lines/Line2.js';
import { LineGeometry } from 'three/examples/jsm/lines/LineGeometry.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import riversData from './rivers.json';
import { BOUNDS, STOPS, toWorld } from './geo';

/**
 * What is drawn over the chart: the rivers, the route as a pen line (overland from London
 * to Southampton, then an arc over the sea to Copenhagen), a survey pin at each stop, and a
 * few clouds to fly through on the crossing.
 */

export interface JourneyPalette {
	route: string;
	river: string;
	pin: string;
	cloud: string;
	cloudOpacity: number;
	glow: string;
}

export const DAY_JOURNEY: JourneyPalette = {
	route: '#c2410c',
	river: '#8f9be0',
	pin: '#1f1c36',
	cloud: '#ffffff',
	cloudOpacity: 0.75,
	glow: '#f97316',
};

export const NIGHT_JOURNEY: JourneyPalette = {
	route: '#e6f4ff',
	river: '#2c66bd',
	pin: '#f4f5ff',
	cloud: '#a9c8ff',
	cloudOpacity: 0.1,
	glow: '#7dc4ff',
};

type River = { name: string; rank: number; points: [number, number][] };

function softTexture(kind: 'glow' | 'cloud') {
	const size = 128;
	const canvas = document.createElement('canvas');
	canvas.width = canvas.height = size;
	const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
	if (kind === 'glow') {
		const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
		g.addColorStop(0, 'rgba(255,255,255,1)');
		g.addColorStop(0.2, 'rgba(255,255,255,0.5)');
		g.addColorStop(1, 'rgba(255,255,255,0)');
		ctx.fillStyle = g;
		ctx.fillRect(0, 0, size, size);
	} else {
		// A cloud from a handful of overlapping soft puffs.
		let seed = 7;
		const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
		for (let i = 0; i < 14; i++) {
			const x = 30 + rand() * 68;
			const y = 44 + rand() * 40;
			const r = 18 + rand() * 22;
			const g = ctx.createRadialGradient(x, y, 0, x, y, r);
			g.addColorStop(0, 'rgba(255,255,255,0.35)');
			g.addColorStop(1, 'rgba(255,255,255,0)');
			ctx.fillStyle = g;
			ctx.fillRect(0, 0, size, size);
		}
	}
	const t = new THREE.CanvasTexture(canvas);
	t.colorSpace = THREE.SRGBColorSpace;
	return t;
}

export interface Journey {
	group: THREE.Group;
	/** Positions along the whole route, and where the overland leg ends (0 to 1) */
	path: THREE.Vector3[];
	landFraction: number;
	/** Draw the route up to this fraction, and move the pen to its end */
	setProgress(p: number): THREE.Vector3;
	stops: {
		at: THREE.Vector3;
		top: THREE.Vector3;
		reach: number;
		show(k: number, t: number): void;
	}[];
	clouds: THREE.Sprite[];
	setPalette(p: JourneyPalette, dark: boolean): void;
	setResolution(w: number, h: number): void;
	dispose(): void;
}

export function buildJourney(): Journey {
	const group = new THREE.Group();
	const disposables: { dispose(): void }[] = [];
	const lineMaterials: LineMaterial[] = [];

	// ── Rivers ──────────────────────────────────────────────────────────────────────────────
	const riverMat = new LineMaterial({
		color: 0xffffff,
		linewidth: 0.9,
		transparent: true,
		opacity: 0.55,
		fog: true,
	});
	const thamesMat = new LineMaterial({
		color: 0xffffff,
		linewidth: 1.4,
		transparent: true,
		opacity: 0.8,
		fog: true,
	});
	lineMaterials.push(riverMat, thamesMat);
	// Rivers stop inside the map's faded edge rather than running off it, so a river that
	// leaves and re-enters the map becomes separate runs.
	const padLon = (BOUNDS.lon1 - BOUNDS.lon0) * 0.03;
	const padLat = (BOUNDS.lat1 - BOUNDS.lat0) * 0.03;
	const inside = (lon: number, lat: number) =>
		lon > BOUNDS.lon0 + padLon &&
		lon < BOUNDS.lon1 - padLon &&
		lat > BOUNDS.lat0 + padLat &&
		lat < BOUNDS.lat1 - padLat;
	const addRiver = (pts: number[], name: string) => {
		if (pts.length < 6) return;
		const g = new LineGeometry();
		g.setPositions(pts);
		const line = new Line2(g, name === 'Thames' ? thamesMat : riverMat);
		line.renderOrder = 1;
		group.add(line);
		disposables.push(g);
	};
	for (const r of riversData as River[]) {
		let pts: number[] = [];
		for (const [lon, lat] of r.points) {
			if (!inside(lon, lat)) {
				addRiver(pts, r.name);
				pts = [];
				continue;
			}
			const p = toWorld(lon, lat, 0.002);
			pts.push(p.x, p.y, p.z);
		}
		addRiver(pts, r.name);
	}

	// ── Route ───────────────────────────────────────────────────────────────────────────────
	const [wl, so, cph] = STOPS.map((s) => toWorld(s.lon, s.lat, 0.006));
	// Overland: south-west out of London, past Woking and Winchester, down to Southampton.
	const land = new THREE.CatmullRomCurve3(
		[
			wl,
			toWorld(-0.56, 51.33, 0.006),
			toWorld(-0.98, 51.2, 0.006),
			toWorld(-1.31, 51.06, 0.006),
			so,
		],
		false,
		'centripetal',
	);
	// Then up and over the sea, landing at Copenhagen.
	const span = cph.clone().sub(so);
	const sea = new THREE.CubicBezierCurve3(
		so,
		so.clone().add(new THREE.Vector3(span.x * 0.18, 3.2, span.z * 0.05)),
		cph.clone().add(new THREE.Vector3(-span.x * 0.2, 3.0, -span.z * 0.1)),
		cph,
	);
	const path = [...land.getSpacedPoints(160), ...sea.getSpacedPoints(420).slice(1)];
	const landFraction = 160 / (path.length - 1);
	const routeGeo = new LineGeometry();
	routeGeo.setPositions(path.flatMap((p) => [p.x, p.y, p.z]));
	const routeMat = new LineMaterial({
		color: 0xffffff,
		linewidth: 2.2,
		dashed: true,
		dashSize: 0.05,
		gapSize: 0.035,
		transparent: true,
		fog: true,
	});
	lineMaterials.push(routeMat);
	const route = new Line2(routeGeo, routeMat);
	route.computeLineDistances();
	route.renderOrder = 3;
	group.add(route);
	disposables.push(routeGeo, routeMat, riverMat, thamesMat);
	const segments = path.length - 1;
	routeGeo.instanceCount = 0;

	// The pen: a bright point at the head of the line.
	const glowTex = softTexture('glow');
	const penMat = new THREE.SpriteMaterial({
		map: glowTex,
		transparent: true,
		depthWrite: false,
		blending: THREE.AdditiveBlending,
	});
	const pen = new THREE.Sprite(penMat);
	pen.scale.setScalar(0.16);
	pen.renderOrder = 5;
	group.add(pen);
	disposables.push(glowTex, penMat);

	const head = new THREE.Vector3();
	const setProgress = (p: number) => {
		const f = Math.min(1, Math.max(0, p)) * segments;
		routeGeo.instanceCount = Math.ceil(f);
		const i = Math.min(segments - 1, Math.floor(f));
		head.lerpVectors(path[i], path[i + 1], f - i);
		pen.position.copy(head);
		pen.visible = p > 0.001 && p < 0.999;
		return head;
	};

	// ── Pins ────────────────────────────────────────────────────────────────────────────────
	const pinMat = new THREE.MeshBasicMaterial({
		color: 0xffffff,
		transparent: true,
		depthWrite: false,
		fog: true,
	});
	const ringGeo = new THREE.RingGeometry(0.055, 0.068, 48);
	ringGeo.rotateX(-Math.PI / 2);
	const dotGeo = new THREE.CircleGeometry(0.022, 24);
	dotGeo.rotateX(-Math.PI / 2);
	const stemMat = new LineMaterial({
		color: 0xffffff,
		linewidth: 1.2,
		transparent: true,
		fog: true,
	});
	lineMaterials.push(stemMat);
	disposables.push(pinMat, ringGeo, dotGeo, stemMat);
	const reaches = [0, landFraction, 1];
	const stops = [wl, so, cph].map((at, i) => {
		const pin = new THREE.Group();
		pin.position.copy(at);
		const ringMat = pinMat.clone();
		const ring = new THREE.Mesh(ringGeo, ringMat);
		const dot = new THREE.Mesh(dotGeo, pinMat);
		const stemGeo = new LineGeometry();
		const height = i === 2 ? 0.55 : 0.4;
		stemGeo.setPositions([0, 0, 0, 0, height, 0]);
		const stem = new Line2(stemGeo, stemMat);
		pin.add(ring, dot, stem);
		pin.visible = false;
		group.add(pin);
		disposables.push(ringMat, stemGeo);
		return {
			at,
			top: at.clone().setY(height),
			reach: reaches[i],
			show(k: number, t: number) {
				pin.visible = k > 0;
				pin.scale.set(1, k, 1);
				const pulse = (t * 0.6) % 1;
				ring.scale.setScalar(1 + pulse * 1.6);
				ringMat.opacity = k * (1 - pulse) * 0.9;
			},
		};
	});

	// ── Clouds over the crossing ────────────────────────────────────────────────────────────
	const cloudTex = softTexture('cloud');
	disposables.push(cloudTex);
	const clouds: THREE.Sprite[] = [];
	let seed = 11;
	const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
	for (let i = 0; i < 26; i++) {
		const t = 0.12 + rand() * 0.8;
		const p = sea.getPoint(t);
		const m = new THREE.SpriteMaterial({
			map: cloudTex,
			transparent: true,
			depthWrite: false,
			fog: true,
		});
		const s = new THREE.Sprite(m);
		s.position.set(p.x + (rand() - 0.5) * 4, 0.9 + rand() * 2.4, p.z + (rand() - 0.5) * 5);
		s.scale.set(2.2 + rand() * 2.8, 1.1 + rand() * 1.2, 1);
		s.userData.base = 1;
		s.renderOrder = 4;
		group.add(s);
		clouds.push(s);
		disposables.push(m);
	}

	const setPalette = (p: JourneyPalette, dark: boolean) => {
		routeMat.color.set(p.route);
		riverMat.color.set(p.river);
		thamesMat.color.set(p.river);
		pinMat.color.set(p.pin);
		stemMat.color.set(p.pin);
		group.traverse((o) => {
			const m = (o as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined;
			if (m && m !== pinMat && (o as THREE.Mesh).isMesh) m.color.set(p.pin);
		});
		penMat.color.set(p.glow);
		penMat.blending = dark ? THREE.AdditiveBlending : THREE.NormalBlending;
		penMat.needsUpdate = true;
		for (const c of clouds) {
			(c.material as THREE.SpriteMaterial).color.set(p.cloud);
			c.userData.base = p.cloudOpacity;
		}
	};

	return {
		group,
		path,
		landFraction,
		setProgress,
		stops,
		clouds,
		setPalette,
		setResolution: (w, h) => lineMaterials.forEach((m) => m.resolution.set(w, h)),
		dispose: () => disposables.forEach((d) => d.dispose()),
	};
}
