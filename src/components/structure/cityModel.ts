import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/**
 * London and Copenhagen as a museum model: two islands on a plinth with the North Sea between.
 * London: Elizabeth Tower, St Paul's, 30 St Mary Axe and the Shard, with the Thames.
 * Copenhagen: the Church of Our Saviour with its gold stair, Nyhavn and the Round Tower.
 * A gold arc carries a point of light from one skyline to the other.
 *
 * Every building sits in a group whose origin is its footprint, so the scene can grow it
 * out of the plinth. Units are arbitrary; the plinth is 14.6 wide.
 */

export interface CityModel {
	root: THREE.Group;
	/** Groups that rise out of the plinth in the intro, with a start delay in seconds */
	risers: { obj: THREE.Object3D; delay: number }[];
	boats: THREE.Object3D[];
	waterNormal: THREE.Texture;
	arc: { tube: THREE.Mesh; curve: THREE.QuadraticBezierCurve3; traveller: THREE.Object3D };
	/** Points a camera should keep in frame */
	bounds: THREE.Box3;
	setTheme(dark: boolean): void;
	dispose(): void;
}

const PX = 7.2;
const PZ = 2.7;
const LAND_TOP = 0;
const LAND_DEPTH = 0.12;
const WATER_Y = -0.065;
/** Where each island meets the open sea */
const LONDON_COAST = -0.75;
const CPH_COAST = 0.95;

/** Centre line of the river: the Thames meanders; Copenhagen's harbour runs straight. */
const riverZ = (x: number) => (x < 0 ? 1.15 + 0.32 * Math.sin(1.35 * x + 0.9) : 1.2);
const RIVER_HALF = 0.3;

/** Small deterministic random, so the city looks the same on every visit. */
function seeded(seed: number) {
	let s = seed >>> 0;
	return () => {
		s = (s * 1664525 + 1013904223) >>> 0;
		return s / 4294967296;
	};
}

type Canvas2D = { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D };
function canvas2d(w: number, h: number): Canvas2D {
	const canvas = document.createElement('canvas');
	canvas.width = w;
	canvas.height = h;
	return { canvas, ctx: canvas.getContext('2d') as CanvasRenderingContext2D };
}

function texture(canvas: HTMLCanvasElement, colour = true) {
	const t = new THREE.CanvasTexture(canvas);
	if (colour) t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 4;
	return t;
}

/** Glass facade: floor lines and mullions as a colour map, scattered lit offices as emissive. */
function glassTextures(seed: number, rows: number, cols: number, base: string, line: string) {
	const rand = seeded(seed);
	const w = 512;
	const h = 1024;
	const map = canvas2d(w, h);
	map.ctx.fillStyle = base;
	map.ctx.fillRect(0, 0, w, h);
	map.ctx.strokeStyle = line;
	map.ctx.globalAlpha = 0.55;
	map.ctx.lineWidth = 2;
	for (let r = 0; r <= rows; r++) {
		const y = (r / rows) * h;
		map.ctx.beginPath();
		map.ctx.moveTo(0, y);
		map.ctx.lineTo(w, y);
		map.ctx.stroke();
	}
	map.ctx.globalAlpha = 0.2;
	for (let c = 0; c <= cols; c++) {
		const x = (c / cols) * w;
		map.ctx.beginPath();
		map.ctx.moveTo(x, 0);
		map.ctx.lineTo(x, h);
		map.ctx.stroke();
	}
	const glow = canvas2d(w / 2, h / 2);
	glow.ctx.fillStyle = '#000';
	glow.ctx.fillRect(0, 0, w / 2, h / 2);
	const cw = w / 2 / cols;
	const ch = h / 2 / rows;
	for (let r = 0; r < rows; r++) {
		for (let c = 0; c < cols; c++) {
			if (rand() > 0.34) continue;
			const warm = rand();
			glow.ctx.fillStyle = warm > 0.25 ? '#ffd29a' : '#cfe4ff';
			glow.ctx.globalAlpha = 0.5 + rand() * 0.5;
			glow.ctx.fillRect(c * cw + 1, r * ch + 1, cw - 2, ch - 2);
		}
	}
	return { map: texture(map.canvas), emissive: texture(glow.canvas) };
}

/** The Gherkin's diagrid with its dark spiral bands. Lathe UVs run round (u) and up (v). */
function diagridTextures() {
	const w = 1024;
	const h = 1024;
	const { canvas, ctx } = canvas2d(w, h);
	ctx.fillStyle = '#2c4258';
	ctx.fillRect(0, 0, w, h);
	const slope = w * 0.42;
	// Six dark spirals
	ctx.fillStyle = '#16212e';
	for (let i = 0; i < 6; i++) {
		for (const shift of [-w, 0, w]) {
			const x = (i / 6) * w + shift;
			ctx.beginPath();
			ctx.moveTo(x, h);
			ctx.lineTo(x + w / 20, h);
			ctx.lineTo(x + w / 20 + slope, 0);
			ctx.lineTo(x + slope, 0);
			ctx.closePath();
			ctx.fill();
		}
	}
	ctx.strokeStyle = '#a9bccd';
	ctx.lineWidth = 3;
	const n = 24;
	for (let i = 0; i < n; i++) {
		for (const shift of [-w, 0, w]) {
			for (const dir of [-1, 1]) {
				const x = (i / n) * w + shift;
				ctx.beginPath();
				ctx.moveTo(x, h);
				ctx.lineTo(x + dir * slope, 0);
				ctx.stroke();
			}
		}
	}
	ctx.globalAlpha = 0.3;
	ctx.lineWidth = 1.5;
	for (let r = 0; r < 40; r++) {
		ctx.beginPath();
		ctx.moveTo(0, (r / 40) * h);
		ctx.lineTo(w, (r / 40) * h);
		ctx.stroke();
	}
	const glow = canvas2d(256, 512);
	const rand = seeded(7);
	glow.ctx.fillStyle = '#000';
	glow.ctx.fillRect(0, 0, 256, 512);
	for (let r = 0; r < 40; r++) {
		for (let c = 0; c < 32; c++) {
			if (rand() > 0.3) continue;
			glow.ctx.fillStyle = '#ffd7a3';
			glow.ctx.globalAlpha = 0.4 + rand() * 0.6;
			glow.ctx.fillRect(c * 8 + 1, r * 12.8 + 2, 6, 9);
		}
	}
	return { map: texture(canvas), emissive: texture(glow.canvas) };
}

/** A tileable normal map of soft ripples for the water. */
function rippleNormal() {
	const size = 256;
	const { canvas, ctx } = canvas2d(size, size);
	const img = ctx.createImageData(size, size);
	const height = (x: number, y: number) => {
		const u = (x / size) * Math.PI * 2;
		const v = (y / size) * Math.PI * 2;
		return (
			Math.sin(u * 3 + v * 2) * 0.5 +
			Math.sin(u * 5 - v * 4 + 1.3) * 0.3 +
			Math.sin(u * 9 + v * 7 + 2.1) * 0.15 +
			Math.sin(-u * 13 + v * 11) * 0.08
		);
	};
	for (let y = 0; y < size; y++) {
		for (let x = 0; x < size; x++) {
			const dx = height(x + 1, y) - height(x - 1, y);
			const dy = height(x, y + 1) - height(x, y - 1);
			const n = new THREE.Vector3(-dx * 2, -dy * 2, 1).normalize();
			const i = (y * size + x) * 4;
			img.data[i] = (n.x * 0.5 + 0.5) * 255;
			img.data[i + 1] = (n.y * 0.5 + 0.5) * 255;
			img.data[i + 2] = (n.z * 0.5 + 0.5) * 255;
			img.data[i + 3] = 255;
		}
	}
	ctx.putImageData(img, 0, 0);
	const t = texture(canvas, false);
	t.wrapS = t.wrapT = THREE.RepeatWrapping;
	t.repeat.set(6, 2.4);
	return t;
}

/** Engraved brass plaque for the plinth's front face. */
function plaqueTexture(title: string, sub: string, aspect: number) {
	const w = 1024;
	const h = Math.round(w / aspect);
	const { canvas, ctx } = canvas2d(w, h);
	const g = ctx.createLinearGradient(0, 0, w, h);
	g.addColorStop(0, '#caa565');
	g.addColorStop(0.5, '#e6c98d');
	g.addColorStop(1, '#b89150');
	ctx.fillStyle = g;
	ctx.fillRect(0, 0, w, h);
	ctx.strokeStyle = 'rgba(60, 40, 10, 0.5)';
	ctx.lineWidth = 3;
	ctx.strokeRect(10, 10, w - 20, h - 20);
	ctx.fillStyle = '#3a2a12';
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	ctx.font = `600 ${Math.round(h * (sub ? 0.4 : 0.5))}px Inter, "Helvetica Neue", Arial, sans-serif`;
	const spaced = (s: string) => s.split('').join('  ');
	ctx.fillText(spaced(title.toUpperCase()), w / 2, sub ? h * 0.42 : h / 2 + 4);
	if (sub) {
		ctx.font = `500 ${Math.round(h * 0.17)}px Inter, "Helvetica Neue", Arial, sans-serif`;
		ctx.globalAlpha = 0.8;
		ctx.fillText(sub, w / 2, h * 0.76);
	}
	return texture(canvas);
}

/** Radial glow sprite texture, for lamps at dusk. */
function glowTexture() {
	const { canvas, ctx } = canvas2d(64, 64);
	const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
	g.addColorStop(0, 'rgba(255, 220, 160, 1)');
	g.addColorStop(0.25, 'rgba(255, 190, 120, 0.45)');
	g.addColorStop(1, 'rgba(255, 170, 90, 0)');
	ctx.fillStyle = g;
	ctx.fillRect(0, 0, 64, 64);
	return texture(canvas);
}

class Helix extends THREE.Curve<THREE.Vector3> {
	constructor(
		private cx: number,
		private cz: number,
		private y0: number,
		private y1: number,
		private r0: number,
		private r1: number,
		private turns: number,
	) {
		super();
	}
	getPoint(t: number, target = new THREE.Vector3()) {
		const a = t * this.turns * Math.PI * 2;
		const r = this.r0 + (this.r1 - this.r0) * t;
		return target.set(
			this.cx + r * Math.cos(a),
			this.y0 + (this.y1 - this.y0) * t,
			this.cz + r * Math.sin(a),
		);
	}
}

export function buildCityModel(): CityModel {
	const root = new THREE.Group();
	const risers: CityModel['risers'] = [];
	const boats: THREE.Object3D[] = [];
	const disposables: { dispose(): void }[] = [];
	const track = <T extends { dispose(): void }>(d: T) => (disposables.push(d), d);

	// ── Materials ───────────────────────────────────────────────────────────────────────────
	const std = (p: THREE.MeshStandardMaterialParameters) =>
		track(new THREE.MeshStandardMaterial(p));
	const M = {
		plinth: std({ color: '#262a36', roughness: 0.55, metalness: 0.15 }),
		land: std({ color: '#ece8e0', roughness: 0.92 }),
		quay: std({ color: '#d9d3c7', roughness: 0.9 }),
		portland: std({ color: '#eee7da', roughness: 0.82 }),
		portlandShade: std({ color: '#ddd4c4', roughness: 0.85 }),
		lead: std({ color: '#8d949e', roughness: 0.45, metalness: 0.35 }),
		slate: std({ color: '#2c3039', roughness: 0.5, metalness: 0.3 }),
		gold: std({ color: '#d8ab55', roughness: 0.26, metalness: 1 }),
		brick: std({ color: '#a8583a', roughness: 0.9 }),
		brickDark: std({ color: '#8c4630', roughness: 0.9 }),
		sandstone: std({ color: '#e2cfa8', roughness: 0.85 }),
		copper: std({ color: '#6fa392', roughness: 0.55, metalness: 0.2 }),
		roofTile: std({ color: '#7b3a2c', roughness: 0.8 }),
		roofSlate: std({ color: '#3a3d46', roughness: 0.7 }),
		frame: std({ color: '#f7f3ea', roughness: 0.6 }),
		tree: std({ color: '#93ab88', roughness: 0.95, flatShading: true }),
		treeDark: std({ color: '#7d9775', roughness: 0.95, flatShading: true }),
		trunk: std({ color: '#7a6652', roughness: 0.9 }),
		hullWhite: std({ color: '#f4f1ea', roughness: 0.5 }),
		hullWood: std({ color: '#8a5a3a', roughness: 0.6 }),
		hullBlue: std({ color: '#2f4f73', roughness: 0.5 }),
		lampPost: std({ color: '#2a2d34', roughness: 0.5, metalness: 0.6 }),
	};
	// Things that light up at dusk: [material, emissive intensity by day, at dusk]
	const glowing: [THREE.MeshStandardMaterial, number, number][] = [];
	const glowMat = (p: THREE.MeshStandardMaterialParameters, day: number, dusk: number) => {
		const m = std(p);
		glowing.push([m, day, dusk]);
		return m;
	};
	const pane = glowMat(
		{ color: '#56657c', roughness: 0.2, metalness: 0.5, emissive: '#ffc77d' },
		0,
		1.6,
	);
	const clockFace = glowMat({ color: '#f2e8cf', roughness: 0.5, emissive: '#ffdca3' }, 0.08, 2.2);
	const bulb = glowMat({ color: '#fff1d6', emissive: '#ffcf8a' }, 0.2, 3.2);
	const goldGlow = glowMat(
		{ color: '#e7c27a', roughness: 0.3, metalness: 1, emissive: '#ffcc77' },
		0.15,
		1.2,
	);

	const shardTex = glassTextures(3, 72, 28, '#30465c', '#c3d4e4');
	track(shardTex.map);
	track(shardTex.emissive);
	const shardGlass = glowMat(
		{
			color: '#ffffff',
			map: shardTex.map,
			emissiveMap: shardTex.emissive,
			emissive: '#ffffff',
			roughness: 0.12,
			metalness: 0.75,
		},
		0,
		1.1,
	);
	const gherkinTex = diagridTextures();
	track(gherkinTex.map);
	track(gherkinTex.emissive);
	const gherkinGlass = glowMat(
		{
			color: '#ffffff',
			map: gherkinTex.map,
			emissiveMap: gherkinTex.emissive,
			emissive: '#ffffff',
			roughness: 0.18,
			metalness: 0.6,
		},
		0,
		1.0,
	);
	const towerTex = glassTextures(11, 40, 14, '#3a4658', '#b5c4d4');
	track(towerTex.map);
	track(towerTex.emissive);
	const officeGlass = glowMat(
		{
			color: '#ffffff',
			map: towerTex.map,
			emissiveMap: towerTex.emissive,
			emissive: '#ffffff',
			roughness: 0.2,
			metalness: 0.55,
		},
		0,
		0.9,
	);

	const waterNormal = track(rippleNormal());
	const water = track(
		new THREE.MeshPhysicalMaterial({
			color: '#2d5c7c',
			roughness: 0.12,
			metalness: 0.1,
			clearcoat: 1,
			clearcoatRoughness: 0.08,
			normalMap: waterNormal,
			normalScale: new THREE.Vector2(0.35, 0.35),
		}),
	);

	// ── Helpers ─────────────────────────────────────────────────────────────────────────────
	const geo = <T extends THREE.BufferGeometry>(g: T) => track(g);
	const mesh = (
		g: THREE.BufferGeometry,
		m: THREE.Material | THREE.Material[],
		parent: THREE.Object3D,
	) => {
		const o = new THREE.Mesh(g, m);
		parent.add(o);
		return o;
	};
	/** Box standing on y = base. */
	const box = (
		parent: THREE.Object3D,
		m: THREE.Material,
		w: number,
		h: number,
		d: number,
		x = 0,
		base = 0,
		z = 0,
	) => {
		const o = mesh(geo(new THREE.BoxGeometry(w, h, d)), m, parent);
		o.position.set(x, base + h / 2, z);
		return o;
	};
	const cyl = (
		parent: THREE.Object3D,
		m: THREE.Material,
		rTop: number,
		rBottom: number,
		h: number,
		seg: number,
		x = 0,
		base = 0,
		z = 0,
	) => {
		const o = mesh(geo(new THREE.CylinderGeometry(rTop, rBottom, h, seg)), m, parent);
		o.position.set(x, base + h / 2, z);
		return o;
	};
	const sphere = (
		parent: THREE.Object3D,
		m: THREE.Material,
		r: number,
		x: number,
		y: number,
		z: number,
	) => {
		const o = mesh(geo(new THREE.SphereGeometry(r, 20, 14)), m, parent);
		o.position.set(x, y, z);
		return o;
	};
	/** A landmark or block: a group at its footprint that rises in the intro. */
	const building = (x: number, z: number, delay: number) => {
		const g = new THREE.Group();
		g.position.set(x, LAND_TOP, z);
		root.add(g);
		risers.push({ obj: g, delay });
		return g;
	};
	/** Delay grows left to right, so London rises before Copenhagen. */
	const sweep = (x: number) => 0.25 + ((x + PX) / (2 * PX)) * 1.5;

	// ── Plinth, islands, water ──────────────────────────────────────────────────────────────
	const plinth = mesh(
		geo(new RoundedBoxGeometry(PX * 2 + 0.4, 0.72, PZ * 2 + 0.4, 4, 0.08)),
		M.plinth,
		root,
	);
	plinth.position.y = LAND_TOP - LAND_DEPTH - 0.36;

	const waterPlane = mesh(geo(new THREE.PlaneGeometry(PX * 2, PZ * 2)), water, root);
	waterPlane.rotation.x = -Math.PI / 2;
	waterPlane.position.y = WATER_Y;

	// Shapes are drawn in (x, -z) and extruded upwards, so each island has real quay walls.
	const island = (x0: number, x1: number, edge: (x: number) => number, north: boolean) => {
		const s = new THREE.Shape();
		const step = 0.1;
		const xs: number[] = [];
		for (let x = x0; x < x1; x += step) xs.push(x);
		xs.push(x1);
		if (north) {
			s.moveTo(x0, PZ);
			s.lineTo(x1, PZ);
			for (let i = xs.length - 1; i >= 0; i--) s.lineTo(xs[i], -edge(xs[i]));
		} else {
			s.moveTo(x0, -PZ);
			for (const x of xs) s.lineTo(x, -edge(x));
			s.lineTo(x1, -PZ);
		}
		s.closePath();
		const g = geo(
			new THREE.ExtrudeGeometry(s, { depth: LAND_DEPTH, bevelEnabled: false, curveSegments: 4 }),
		);
		const o = mesh(g, [M.land, M.quay], root);
		o.rotation.x = -Math.PI / 2;
		o.position.y = LAND_TOP - LAND_DEPTH;
	};
	const back = (x: number) => riverZ(x) - RIVER_HALF;
	const front = (x: number) => riverZ(x) + RIVER_HALF;
	island(-PX, LONDON_COAST, back, true);
	island(-PX, LONDON_COAST, front, false);
	island(CPH_COAST, PX, back, true);
	island(CPH_COAST, PX, front, false);

	// Brass plaques on the plinth's front face
	const plaques: [string, string, number, number, number][] = [
		['London', '51.5072° N  ·  0.1276° W', -3.9, 2.3, 0.42],
		['955 km', '', 0.1, 1.0, 0.24],
		['København', '55.6761° N  ·  12.5683° E', 3.9, 2.3, 0.42],
	];
	for (const [title, sub, x, w, h] of plaques) {
		const tex = track(plaqueTexture(title, sub, w / h));
		const m = std({ map: tex, roughness: 0.35, metalness: 0.85 });
		const p = mesh(geo(new THREE.BoxGeometry(w, h, 0.02)), m, root);
		p.position.set(x, plinth.position.y, PZ + 0.2 + 0.011);
	}

	// ── London ──────────────────────────────────────────────────────────────────────────────

	// Elizabeth Tower
	{
		const g = building(-5.45, -0.55, sweep(-5.45));
		box(g, M.portland, 0.46, 2.6, 0.46);
		for (const [sx, sz] of [
			[-1, -1],
			[1, -1],
			[1, 1],
			[-1, 1],
		]) {
			box(g, M.portlandShade, 0.07, 2.62, 0.07, sx * 0.23, 0, sz * 0.23);
		}
		for (let y = 0.5; y < 2.6; y += 0.52) box(g, M.portlandShade, 0.5, 0.035, 0.5, 0, y);
		// Narrow window slots up the shaft
		for (let y = 0.3; y < 2.4; y += 0.26) {
			for (const s of [-1, 1]) {
				box(g, pane, 0.05, 0.14, 0.01, s * 0.09, y, 0.231);
				box(g, pane, 0.01, 0.14, 0.05, 0.231, y, s * 0.09);
			}
		}
		box(g, M.portland, 0.58, 0.62, 0.58, 0, 2.6);
		const faceGeo = geo(new THREE.CircleGeometry(0.2, 40));
		const rimGeo = geo(new THREE.TorusGeometry(0.205, 0.016, 8, 40));
		for (let i = 0; i < 4; i++) {
			const pivot = new THREE.Group();
			pivot.rotation.y = (i * Math.PI) / 2;
			pivot.position.y = 2.91;
			g.add(pivot);
			const face = mesh(faceGeo, clockFace, pivot);
			face.position.z = 0.292;
			const rim = mesh(rimGeo, M.gold, pivot);
			rim.position.z = 0.292;
		}
		box(g, M.portlandShade, 0.62, 0.05, 0.62, 0, 3.22);
		box(g, M.portland, 0.48, 0.36, 0.48, 0, 3.27);
		for (let i = 0; i < 4; i++) {
			const pivot = new THREE.Group();
			pivot.rotation.y = (i * Math.PI) / 2;
			g.add(pivot);
			for (const s of [-1, 1]) box(pivot, M.slate, 0.1, 0.24, 0.02, s * 0.11, 3.33, 0.235);
		}
		const spire = cyl(g, M.slate, 0.01, 0.35, 0.86, 4, 0, 3.63);
		spire.rotation.y = Math.PI / 4;
		for (const [sx, sz] of [
			[-1, -1],
			[1, -1],
			[1, 1],
			[-1, 1],
		]) {
			const p = cyl(g, M.slate, 0.005, 0.05, 0.3, 4, sx * 0.26, 3.27, sz * 0.26);
			p.rotation.y = Math.PI / 4;
		}
		cyl(g, M.gold, 0.004, 0.012, 0.24, 6, 0, 4.42);
		sphere(g, M.gold, 0.025, 0, 4.48, 0);
	}

	// St Paul's Cathedral
	{
		const g = building(-3.95, -0.6, sweep(-3.95));
		box(g, M.portland, 1.8, 0.58, 0.72);
		box(g, M.portland, 0.78, 0.58, 1.34);
		box(g, M.portlandShade, 1.84, 0.05, 0.76, 0, 0.58);
		box(g, M.portlandShade, 0.82, 0.05, 1.38, 0, 0.58);
		// West front towers
		for (const s of [-1, 1]) {
			box(g, M.portland, 0.22, 0.9, 0.22, -0.82, 0, s * 0.24);
			const cap = cyl(g, M.lead, 0.01, 0.1, 0.22, 8, -0.82, 0.9, s * 0.24);
			cap.rotation.y = Math.PI / 8;
		}
		// Portico columns on the west front
		for (let i = 0; i < 6; i++)
			cyl(g, M.portland, 0.022, 0.022, 0.42, 8, -0.94, 0.05, -0.15 + i * 0.06);
		box(g, M.portland, 0.12, 0.12, 0.42, -0.95, 0.47);
		// Drum, peristyle, attic
		cyl(g, M.portland, 0.52, 0.54, 0.16, 40, 0, 0.6);
		cyl(g, M.portlandShade, 0.43, 0.43, 0.46, 40, 0, 0.76);
		const colGeo = geo(new THREE.CylinderGeometry(0.022, 0.024, 0.42, 8));
		const cols = new THREE.InstancedMesh(colGeo, M.portland, 24);
		const m4 = new THREE.Matrix4();
		for (let i = 0; i < 24; i++) {
			const a = (i / 24) * Math.PI * 2;
			cols.setMatrixAt(i, m4.makeTranslation(0.5 * Math.cos(a), 0.97, 0.5 * Math.sin(a)));
		}
		g.add(cols);
		cyl(g, M.portland, 0.55, 0.55, 0.06, 40, 0, 1.18);
		cyl(g, M.portland, 0.42, 0.44, 0.16, 40, 0, 1.24);
		const dome = mesh(
			geo(new THREE.SphereGeometry(0.42, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2)),
			M.lead,
			g,
		);
		dome.position.y = 1.4;
		dome.scale.y = 1.15;
		// Ribs
		const ribGeo = geo(new THREE.TorusGeometry(0.425, 0.007, 4, 32, Math.PI / 2));
		for (let i = 0; i < 16; i++) {
			const rib = mesh(ribGeo, M.portlandShade, g);
			rib.position.y = 1.4;
			rib.rotation.set(0, (i / 16) * Math.PI * 2, 0);
			rib.scale.set(1, 1.15, 1);
		}
		cyl(g, M.portland, 0.08, 0.1, 0.24, 16, 0, 1.86);
		cyl(g, M.lead, 0.005, 0.08, 0.14, 16, 0, 2.1);
		sphere(g, M.gold, 0.035, 0, 2.27, 0);
		box(g, M.gold, 0.012, 0.12, 0.012, 0, 2.29);
		box(g, M.gold, 0.06, 0.012, 0.012, 0, 2.36);
	}

	// 30 St Mary Axe
	{
		const g = building(-2.75, -1.0, sweep(-2.75));
		const H = 3.4;
		const pts: THREE.Vector2[] = [];
		for (let i = 0; i <= 48; i++) {
			const t = i / 48;
			const r =
				t < 0.35
					? 0.48 - 0.11 * ((0.35 - t) / 0.35) ** 2
					: 0.48 * Math.sqrt(Math.max(0, 1 - ((t - 0.35) / 0.65) ** 2));
			pts.push(new THREE.Vector2(Math.max(r, 0.0001), t * H));
		}
		mesh(geo(new THREE.LatheGeometry(pts, 64)), gherkinGlass, g);
	}

	// The Shard
	{
		const g = building(-1.6, -0.25, sweep(-1.6));
		const H = 4.25;
		const body = cyl(g, shardGlass, 0.07, 0.74, H, 4);
		body.rotation.y = Math.PI / 4;
		const apothem = (y: number) => 0.523 * (1 - y / 4.6);
		const tilt = Math.atan(0.523 / 4.6);
		const heights = [1.15, 0.85, 1.0, 0.75];
		heights.forEach((len, i) => {
			const pivot = new THREE.Group();
			pivot.rotation.y = (i * Math.PI) / 2;
			g.add(pivot);
			const yc = 3.55 + len / 2;
			const fin = mesh(geo(new THREE.BoxGeometry(0.2 - i * 0.02, len, 0.012)), shardGlass, pivot);
			fin.position.set((i % 2 ? -1 : 1) * 0.03, yc, apothem(yc) + 0.03);
			fin.rotation.x = -tilt;
		});
	}

	// The City and Westminster: pale massing behind and beside the landmarks
	{
		const rand = seeded(42);
		const keepClear: [number, number, number][] = [
			[-5.45, -0.55, 0.55],
			[-3.95, -0.6, 1.05],
			[-2.75, -1.0, 0.65],
			[-1.6, -0.25, 0.75],
		];
		const clear = (x: number, z: number) =>
			keepClear.every(([cx, cz, r]) => Math.hypot(x - cx, z - cz) > r);
		for (let x = -6.85; x < LONDON_COAST - 0.25; x += 0.42) {
			for (let z = -2.45; z < back(x) - 0.3; z += 0.42) {
				const jx = x + (rand() - 0.5) * 0.08;
				const jz = z + (rand() - 0.5) * 0.08;
				if (!clear(jx, jz) || rand() < 0.12) continue;
				const city = jx > -3.4 && jx < -1.2;
				const h = city ? 0.5 + rand() * 1.4 : 0.22 + rand() * 0.45;
				const w = 0.26 + rand() * 0.1;
				const d = 0.26 + rand() * 0.1;
				const g = building(jx, jz, sweep(jx) + rand() * 0.25);
				const tall = h > 1.1;
				box(g, tall ? officeGlass : rand() > 0.5 ? M.portland : M.portlandShade, w, h, d);
				if (!tall && rand() > 0.6) box(g, M.roofSlate, w * 0.6, 0.06, d * 0.6, 0, h);
			}
		}
		// South Bank: a terrace of trees along the Thames
		for (let x = -6.8; x < LONDON_COAST - 0.2; x += 0.34) {
			const g = building(x, front(x) + 0.28 + (rand() - 0.5) * 0.1, sweep(x) + 0.3);
			const s = 0.8 + rand() * 0.4;
			cyl(g, M.trunk, 0.012, 0.016, 0.12 * s, 5);
			const crown = mesh(
				geo(new THREE.IcosahedronGeometry(0.11 * s, 1)),
				rand() > 0.5 ? M.tree : M.treeDark,
				g,
			);
			crown.position.y = 0.17 * s;
		}
		// Low blocks further back on the south bank
		for (let x = -6.7; x < LONDON_COAST - 0.3; x += 0.5) {
			for (let z = front(x) + 0.65; z < PZ - 0.2; z += 0.5) {
				if (rand() < 0.35) continue;
				const g = building(x + (rand() - 0.5) * 0.1, z, sweep(x) + 0.35);
				box(g, rand() > 0.5 ? M.portland : M.portlandShade, 0.32, 0.12 + rand() * 0.25, 0.3);
			}
		}
	}

	// ── Copenhagen ──────────────────────────────────────────────────────────────────────────

	// Church of Our Saviour
	const spireTop = new THREE.Vector3(1.8, 4.72, -0.65);
	{
		const g = building(spireTop.x, spireTop.z, sweep(1.8) - 0.3);
		box(g, M.brick, 0.62, 2.15, 0.62);
		for (const y of [0.7, 1.4, 2.1]) box(g, M.sandstone, 0.66, 0.05, 0.66, 0, y);
		for (let i = 0; i < 4; i++) {
			const pivot = new THREE.Group();
			pivot.rotation.y = (i * Math.PI) / 2;
			g.add(pivot);
			for (const y of [0.95, 1.65]) box(pivot, pane, 0.12, 0.3, 0.01, 0, y, 0.311);
		}
		cyl(g, M.sandstone, 0.31, 0.33, 0.08, 8, 0, 2.15);
		const drum = cyl(g, M.slate, 0.27, 0.29, 0.3, 8, 0, 2.23);
		drum.rotation.y = Math.PI / 8;
		const torus = mesh(geo(new THREE.TorusGeometry(0.3, 0.012, 6, 32)), M.gold, g);
		torus.rotation.x = Math.PI / 2;
		torus.position.y = 2.53;
		const spire = cyl(g, M.slate, 0.008, 0.26, 1.8, 8, 0, 2.53);
		spire.rotation.y = Math.PI / 8;
		// The gold stair, and its handrail, winding four times round the spire
		const stair = new Helix(0, 0, 2.58, 4.18, 0.29, 0.06, 4);
		mesh(geo(new THREE.TubeGeometry(stair, 400, 0.022, 6)), goldGlow, g);
		const rail = new Helix(0, 0, 2.66, 4.26, 0.3, 0.07, 4);
		mesh(geo(new THREE.TubeGeometry(rail, 400, 0.008, 5)), M.gold, g);
		sphere(g, M.gold, 0.075, 0, 4.4, 0);
		cyl(g, M.gold, 0.006, 0.01, 0.3, 6, 0, 4.45);
		sphere(g, M.gold, 0.022, 0, 4.72, 0);
	}

	// Nyhavn: a row of coloured, gabled townhouses on the quay
	{
		type Gable = 'peak' | 'step' | 'bell';
		const houses: [number, number, Gable, string][] = [
			[0.34, 0.95, 'peak', '#e2a23b'],
			[0.3, 1.18, 'step', '#c7553f'],
			[0.36, 0.86, 'bell', '#4a7596'],
			[0.28, 1.08, 'peak', '#efdcab'],
			[0.34, 1.28, 'step', '#df7e45'],
			[0.3, 0.92, 'bell', '#82a785'],
			[0.34, 1.05, 'peak', '#f2c24f'],
			[0.32, 1.2, 'step', '#b8473b'],
		];
		const depth = 0.55;
		const zFront = back(3) - 0.28;
		let x = 2.55;
		const frames: THREE.Matrix4[] = [];
		const panes: THREE.Matrix4[] = [];
		houses.forEach(([w, h, type, colour], i) => {
			const facade = std({ color: colour, roughness: 0.85 });
			const g = building(x + w / 2, zFront - depth / 2, sweep(x) + i * 0.04);
			box(g, facade, w, h, depth);
			const gH = type === 'step' ? 0.36 : 0.3;
			const s = new THREE.Shape();
			const hw = w / 2;
			s.moveTo(-hw, 0);
			if (type === 'peak') {
				s.lineTo(0, gH);
			} else if (type === 'step') {
				const k = w / 6;
				const pts: [number, number][] = [
					[-hw, gH * 0.33],
					[-hw + k, gH * 0.33],
					[-hw + k, gH * 0.66],
					[-hw + 2 * k, gH * 0.66],
					[-hw + 2 * k, gH],
					[hw - 2 * k, gH],
					[hw - 2 * k, gH * 0.66],
					[hw - k, gH * 0.66],
					[hw - k, gH * 0.33],
					[hw, gH * 0.33],
				];
				for (const [px, py] of pts) s.lineTo(px, py);
			} else {
				for (let j = 1; j < 16; j++) {
					const u = j / 16;
					const bell =
						Math.sin(u * Math.PI) ** 0.6 * (0.78 + 0.22 * Math.cos((u - 0.5) * Math.PI * 2));
					s.lineTo(-hw + u * w, gH * bell);
				}
			}
			s.lineTo(hw, 0);
			s.closePath();
			const gable = mesh(
				geo(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 6 })),
				[facade, type === 'peak' ? M.roofTile : M.roofSlate],
				g,
			);
			gable.position.set(0, h, -depth / 2);
			// Windows: white frames with dark panes, two or three per floor, a door at the quay
			const per = w > 0.33 ? 3 : 2;
			for (let y = 0.2; y + 0.13 < h - 0.04; y += 0.24) {
				for (let k = 0; k < per; k++) {
					const wx = x + ((k + 0.5) / per) * w;
					frames.push(
						new THREE.Matrix4().makeTranslation(wx, LAND_TOP + y + 0.065, zFront + 0.006),
					);
					panes.push(
						new THREE.Matrix4().makeTranslation(wx, LAND_TOP + y + 0.065, zFront + 0.012),
					);
				}
			}
			box(g, M.slate, 0.06, 0.13, 0.01, 0, 0, depth / 2 + 0.006);
			x += w;
		});
		const frameMesh = new THREE.InstancedMesh(
			geo(new THREE.BoxGeometry(0.075, 0.12, 0.01)),
			M.frame,
			frames.length,
		);
		frames.forEach((m, i) => frameMesh.setMatrixAt(i, m));
		const paneMesh = new THREE.InstancedMesh(
			geo(new THREE.BoxGeometry(0.055, 0.095, 0.004)),
			pane,
			panes.length,
		);
		panes.forEach((m, i) => paneMesh.setMatrixAt(i, m));
		// Windows appear once the row is up
		const windows = building(0, 0, sweep(4.5) + 0.5);
		windows.position.set(0, 0, 0);
		windows.add(frameMesh, paneMesh);

		// Boats moored in the canal
		const boatSpecs: [number, THREE.Material, number][] = [
			[2.85, M.hullWood, 1],
			[3.45, M.hullWhite, 0.85],
			[4.05, M.hullBlue, 1.1],
			[4.6, M.hullWhite, 0.9],
		];
		for (const [bx, hull, s] of boatSpecs) {
			const b = new THREE.Group();
			b.position.set(bx, WATER_Y, riverZ(bx) + (bx % 2 > 1 ? -0.1 : 0.08));
			const h = mesh(geo(new THREE.CapsuleGeometry(0.06 * s, 0.32 * s, 4, 10)), hull, b);
			h.rotation.z = Math.PI / 2;
			h.scale.set(0.55, 1, 1);
			const deck = mesh(geo(new THREE.BoxGeometry(0.3 * s, 0.015, 0.09 * s)), M.hullWood, b);
			deck.position.y = 0.03;
			cyl(b, M.frame, 0.004, 0.006, 0.55 * s, 5, 0.02, 0.03);
			root.add(b);
			boats.push(b);
		}
	}

	// The Round Tower
	{
		const g = building(5.65, -0.75, sweep(5.65));
		cyl(g, M.brick, 0.45, 0.46, 1.65, 48);
		cyl(g, M.sandstone, 0.47, 0.47, 0.06, 48, 0, 1.6);
		const rail = mesh(geo(new THREE.TorusGeometry(0.45, 0.008, 4, 48)), M.lampPost, g);
		rail.rotation.x = Math.PI / 2;
		rail.position.y = 1.78;
		const postGeo = geo(new THREE.CylinderGeometry(0.005, 0.005, 0.12, 4));
		const posts = new THREE.InstancedMesh(postGeo, M.lampPost, 36);
		const m4 = new THREE.Matrix4();
		for (let i = 0; i < 36; i++) {
			const a = (i / 36) * Math.PI * 2;
			posts.setMatrixAt(i, m4.makeTranslation(0.45 * Math.cos(a), 1.72, 0.45 * Math.sin(a)));
		}
		g.add(posts);
		// Windows rise round the tower, following the ramp inside
		for (let i = 0; i < 14; i++) {
			const a = i * 0.9;
			const pivot = new THREE.Group();
			pivot.rotation.y = a;
			g.add(pivot);
			box(pivot, pane, 0.07, 0.13, 0.02, 0, 0.12 + i * 0.1, 0.455);
		}
		cyl(g, M.sandstone, 0.17, 0.17, 0.12, 24, 0.12, 1.66, -0.05);
		const dome = mesh(
			geo(new THREE.SphereGeometry(0.17, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2)),
			M.copper,
			g,
		);
		dome.position.set(0.12, 1.78, -0.05);
	}

	// Indre By: low brick and copper-roofed massing, and a line of trees on the far quay
	{
		const rand = seeded(9);
		const keepClear: [number, number, number][] = [
			[1.8, -0.65, 0.6],
			[5.65, -0.75, 0.68],
		];
		const nyhavn = (x: number, z: number) => x > 2.35 && x < 5.4 && z > -0.1;
		const clear = (x: number, z: number) =>
			!nyhavn(x, z) && keepClear.every(([cx, cz, r]) => Math.hypot(x - cx, z - cz) > r);
		// Kept quiet, mostly pale render with copper and slate roofs, so Nyhavn's colour stands out.
		const roofs = [M.copper, M.roofSlate, M.roofSlate, M.roofTile];
		const walls = [M.portland, M.portland, M.portlandShade, M.sandstone, M.brick];
		for (let x = CPH_COAST + 0.3; x < PX - 0.2; x += 0.42) {
			for (let z = -2.45; z < back(x) - 0.3; z += 0.42) {
				const jx = x + (rand() - 0.5) * 0.06;
				if (!clear(jx, z) || rand() < 0.1) continue;
				const h = 0.25 + rand() * 0.32;
				const w = 0.3 + rand() * 0.06;
				const d = 0.3 + rand() * 0.06;
				const g = building(jx, z, sweep(jx) + rand() * 0.25);
				box(g, walls[Math.floor(rand() * walls.length)], w, h, d);
				const roof = cyl(
					g,
					roofs[Math.floor(rand() * roofs.length)],
					0.001,
					w * 0.72,
					0.16,
					4,
					0,
					h,
				);
				roof.rotation.y = Math.PI / 4;
				roof.scale.set(1, 1, d / w);
			}
		}
		// Christianshavn, across the harbour
		for (let x = CPH_COAST + 0.3; x < PX - 0.2; x += 0.34) {
			const g = building(x, front(x) + 0.26, sweep(x) + 0.3);
			const s = 0.8 + rand() * 0.4;
			cyl(g, M.trunk, 0.012, 0.016, 0.12 * s, 5);
			const crown = mesh(
				geo(new THREE.IcosahedronGeometry(0.11 * s, 1)),
				rand() > 0.5 ? M.tree : M.treeDark,
				g,
			);
			crown.position.y = 0.17 * s;
		}
		for (let x = CPH_COAST + 0.3; x < PX - 0.3; x += 0.5) {
			for (let z = front(x) + 0.65; z < PZ - 0.2; z += 0.5) {
				if (rand() < 0.3) continue;
				const g = building(x, z, sweep(x) + 0.35);
				const h = 0.18 + rand() * 0.2;
				box(g, walls[Math.floor(rand() * walls.length)], 0.34, h, 0.32);
				const roof = cyl(g, roofs[Math.floor(rand() * roofs.length)], 0.001, 0.24, 0.12, 4, 0, h);
				roof.rotation.y = Math.PI / 4;
			}
		}
	}

	// ── Street lamps along both waterfronts ─────────────────────────────────────────────────
	const lampSprites: THREE.Sprite[] = [];
	{
		const spots: THREE.Vector3[] = [];
		const add = (x0: number, x1: number) => {
			for (let x = x0; x < x1; x += 0.45) {
				spots.push(new THREE.Vector3(x, LAND_TOP, front(x) + 0.07));
				spots.push(new THREE.Vector3(x + 0.22, LAND_TOP, back(x + 0.22) - 0.07));
			}
		};
		add(-6.9, LONDON_COAST - 0.1);
		add(CPH_COAST + 0.15, PX - 0.2);
		const posts = new THREE.InstancedMesh(
			geo(new THREE.CylinderGeometry(0.006, 0.008, 0.18, 4)),
			M.lampPost,
			spots.length,
		);
		const bulbs = new THREE.InstancedMesh(
			geo(new THREE.SphereGeometry(0.018, 8, 6)),
			bulb,
			spots.length,
		);
		const m4 = new THREE.Matrix4();
		const glow = track(glowTexture());
		const spriteMat = track(
			new THREE.SpriteMaterial({
				map: glow,
				blending: THREE.AdditiveBlending,
				depthWrite: false,
				transparent: true,
				opacity: 0,
			}),
		);
		spots.forEach((p, i) => {
			posts.setMatrixAt(i, m4.makeTranslation(p.x, p.y + 0.09, p.z));
			bulbs.setMatrixAt(i, m4.makeTranslation(p.x, p.y + 0.19, p.z));
			const s = new THREE.Sprite(spriteMat);
			s.position.set(p.x, p.y + 0.19, p.z);
			s.scale.setScalar(0.22);
			lampSprites.push(s);
			root.add(s);
		});
		const lamps = building(0, 0, sweep(PX) + 0.2);
		lamps.position.set(0, 0, 0);
		lamps.add(posts, bulbs);
	}

	// ── The arc from the Shard's crown to Our Saviour's globe ───────────────────────────────
	const shardTop = new THREE.Vector3(-1.6, 4.72, -0.25);
	const curve = new THREE.QuadraticBezierCurve3(
		shardTop,
		new THREE.Vector3((shardTop.x + spireTop.x) / 2, 6.1, (shardTop.z + spireTop.z) / 2 + 0.4),
		spireTop,
	);
	const arcMat = glowMat(
		{ color: '#e9c681', emissive: '#ffcf86', roughness: 0.3, metalness: 0.6 },
		0.6,
		2.2,
	);
	const tube = mesh(geo(new THREE.TubeGeometry(curve, 160, 0.011, 6)), arcMat, root);
	tube.geometry.setDrawRange(0, 0);
	const traveller = new THREE.Group();
	const head = mesh(geo(new THREE.SphereGeometry(0.045, 16, 12)), bulb, traveller);
	head.castShadow = false;
	const halo = new THREE.Sprite(
		track(
			new THREE.SpriteMaterial({
				map: track(glowTexture()),
				blending: THREE.AdditiveBlending,
				depthWrite: false,
				transparent: true,
			}),
		),
	);
	halo.scale.setScalar(0.55);
	traveller.add(halo);
	traveller.visible = false;
	root.add(traveller);

	// Shadows: everything solid casts and receives, except the water and the glows.
	root.traverse((o) => {
		if ((o as THREE.Mesh).isMesh || (o as THREE.InstancedMesh).isInstancedMesh) {
			o.castShadow = true;
			o.receiveShadow = true;
		}
	});
	waterPlane.castShadow = false;
	tube.castShadow = false;
	head.castShadow = false;

	const setTheme = (dark: boolean) => {
		for (const [m, day, dusk] of glowing) m.emissiveIntensity = dark ? dusk : day;
		M.land.color.set(dark ? '#3a4152' : '#ece8e0');
		M.quay.color.set(dark ? '#30374a' : '#d9d3c7');
		M.plinth.color.set(dark ? '#141826' : '#262a36');
		water.color.set(dark ? '#0f2240' : '#2d5c7c');
		(lampSprites[0]?.material as THREE.SpriteMaterial | undefined)?.setValues({
			opacity: dark ? 0.9 : 0,
		});
		halo.material.opacity = dark ? 1 : 0.7;
	};

	const bounds = new THREE.Box3(
		new THREE.Vector3(-PX - 0.2, -0.85, -PZ),
		new THREE.Vector3(PX + 0.2, 6.1, PZ + 0.2),
	);

	return {
		root,
		risers,
		boats,
		waterNormal,
		arc: { tube, curve, traveller },
		bounds,
		setTheme,
		dispose: () => disposables.forEach((d) => d.dispose()),
	};
}
