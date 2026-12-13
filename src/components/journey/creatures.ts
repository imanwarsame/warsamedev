import * as THREE from 'three';
import { toWorld } from './geo';

/**
 * An easter egg, after the sea monsters of old charts: a serpent in the North Sea, a kraken
 * in the Kattegat, and a mermaid diving in the Øresund off Copenhagen. Each rises out of
 * the flat sea, with rings on the water where it breaks the surface, and moves slowly.
 */

export interface CreaturePalette {
	body: string;
	ring: string;
}

export const DAY_CREATURES: CreaturePalette = { body: '#4a4f9c', ring: '#6a6fc4' };
export const NIGHT_CREATURES: CreaturePalette = { body: '#4f9ae6', ring: '#7dc4ff' };

/** Where the serpent swims, for its chart caption. */
export const SERPENT_AT = toWorld(4.2, 54.9);

/** A tube along a curve whose radius follows `radius(t)` from one end (0) to the other (1). */
function taperedTube(
	curve: THREE.Curve<THREE.Vector3>,
	radius: (t: number) => number,
	segments = 48,
) {
	const radial = 10;
	const geometry = new THREE.TubeGeometry(curve, segments, 1, radial, false);
	const pos = geometry.attributes.position as THREE.BufferAttribute;
	const centre = new THREE.Vector3();
	const v = new THREE.Vector3();
	for (let i = 0; i <= segments; i++) {
		const t = i / segments;
		curve.getPointAt(t, centre);
		const r = Math.max(radius(t), 0.0005);
		for (let j = 0; j <= radial; j++) {
			const k = i * (radial + 1) + j;
			v.fromBufferAttribute(pos, k).sub(centre).multiplyScalar(r).add(centre);
			pos.setXYZ(k, v.x, v.y, v.z);
		}
	}
	geometry.computeVertexNormals();
	return geometry;
}

const curve = (points: [number, number, number][]) =>
	new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));

export interface Creatures {
	group: THREE.Group;
	update(t: number): void;
	setPalette(p: CreaturePalette): void;
	dispose(): void;
}

export function buildCreatures(): Creatures {
	const group = new THREE.Group();
	const disposables: { dispose(): void }[] = [];
	// Anything below the sea's surface is cut away (the renderer must allow local clipping).
	const body = new THREE.MeshLambertMaterial({
		color: DAY_CREATURES.body,
		clippingPlanes: [new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)],
	});
	disposables.push(body);

	// Soft light for the creatures only (the map and route are unlit).
	const hemi = new THREE.HemisphereLight(0xffffff, 0x8088b0, 1.6);
	const sun = new THREE.DirectionalLight(0xffffff, 1.4);
	sun.position.set(-2, 4, 3);
	group.add(hemi, sun);

	const ringGeo = new THREE.BufferGeometry().setFromPoints(
		Array.from({ length: 49 }, (_, i) => {
			const a = (i / 48) * Math.PI * 2;
			return new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
		}),
	);
	disposables.push(ringGeo);

	// Rings spread out from where each creature breaks the surface, fading as they go.
	type Ring = { line: THREE.Line; material: THREE.LineBasicMaterial; size: number; phase: number };
	const rings: Ring[] = [];
	const ripple = (parent: THREE.Object3D, x: number, z: number, size: number) => {
		for (let i = 0; i < 1; i++) {
			const material = new THREE.LineBasicMaterial({
				color: DAY_CREATURES.ring,
				transparent: true,
			});
			const line = new THREE.Line(ringGeo, material);
			line.position.set(x, 0.004, z);
			parent.add(line);
			disposables.push(material);
			rings.push({ line, material, size, phase: i * 0.5 + ((x * 7.3 + z * 3.1) % 0.3) });
		}
	};

	const mesh = (geometry: THREE.BufferGeometry, parent: THREE.Object3D) => {
		const m = new THREE.Mesh(geometry, body);
		parent.add(m);
		disposables.push(geometry);
		return m;
	};

	// ── Sea serpent: a head on an arched neck, then humps getting smaller towards the tail ──
	const serpent = new THREE.Group();
	serpent.position.copy(SERPENT_AT);
	serpent.rotation.y = 0.35;
	serpent.scale.setScalar(2.2);
	mesh(
		taperedTube(
			curve([
				[0.0, 0, 0],
				[0.02, 0.14, 0],
				[0.1, 0.26, 0],
				[0.21, 0.29, 0],
				[0.3, 0.24, 0],
				[0.36, 0.2, 0],
			]),
			(t) =>
				0.03 + 0.012 * Math.exp(-((t - 0.82) ** 2) / 0.006) - 0.022 * Math.max(0, t - 0.88) * 8,
		),
		serpent,
	);
	ripple(serpent, 0.0, 0, 0.07);
	const humps: THREE.Mesh[] = [];
	[
		[-0.16, 0.2, 0.12, 0.026],
		[-0.42, 0.18, 0.1, 0.022],
		[-0.64, 0.14, 0.075, 0.017],
	].forEach(([x, w, h, r]) => {
		const points: [number, number, number][] = [];
		for (let i = 0; i <= 8; i++) {
			const a = (i / 8) * Math.PI;
			points.push([x + w / 2 - (Math.cos(a) * w) / 2, Math.sin(a) * h, 0]);
		}
		const m = mesh(
			taperedTube(curve(points), (t) => r * (0.75 + 0.25 * Math.sin(Math.PI * t))),
			serpent,
		);
		humps.push(m);
		ripple(serpent, x + w / 2, 0, w * 0.55);
	});
	// The tail flicks up out of the water.
	const tail = mesh(
		taperedTube(
			curve([
				[-0.78, 0, 0],
				[-0.84, 0.06, 0],
				[-0.86, 0.11, 0],
				[-0.82, 0.13, 0],
			]),
			(t) => 0.013 * (1 - t) + 0.001,
			24,
		),
		serpent,
	);
	ripple(serpent, -0.78, 0, 0.05);
	group.add(serpent);

	// ── Kraken: tentacles curling up out of the water ──────────────────────────────────────
	const kraken = new THREE.Group();
	kraken.position.copy(toWorld(12.05, 56.4));
	kraken.scale.setScalar(1.5);
	const tentacles: THREE.Object3D[] = [];
	const arms = 6;
	for (let i = 0; i < arms; i++) {
		const a = (i / arms) * Math.PI * 2 + 0.3;
		const reach = 0.12 + (i % 2) * 0.06;
		const height = 0.22 + ((i * 37) % 5) * 0.03;
		// A sinuous rise leaning outwards, then the tip rolls over into a curl: drawn in the
		// arm's own vertical plane, with +x pointing away from the kraken's centre.
		const pts: [number, number, number][] = [];
		for (let k = 0; k <= 8; k++) {
			const u = k / 8;
			pts.push([0.09 * u + 0.035 * Math.sin(u * Math.PI * 1.5), height * u, 0]);
		}
		const [ex, ey] = pts[pts.length - 1];
		const r0 = 0.075;
		for (let k = 1; k <= 14; k++) {
			const u = k / 14;
			const ang = Math.PI - u * Math.PI * 1.8;
			const rr = r0 * (1 - 0.65 * u);
			pts.push([ex + r0 + Math.cos(ang) * rr, ey + Math.sin(ang) * rr, 0]);
		}
		const pivot = new THREE.Group();
		pivot.position.set(Math.cos(a) * reach, 0, Math.sin(a) * reach);
		pivot.rotation.y = -a;
		mesh(
			taperedTube(curve(pts), (t) => 0.026 * (1 - t) ** 1.1 + 0.002, 64),
			pivot,
		);
		kraken.add(pivot);
		ripple(kraken, pivot.position.x, pivot.position.z, 0.05);
		pivot.userData.phase = i * 1.3;
		tentacles.push(pivot);
	}
	group.add(kraken);

	// ── Mermaid: her tail, diving, in the Øresund off Copenhagen ────────────────────────────
	const mermaid = new THREE.Group();
	mermaid.position.copy(toWorld(12.78, 55.56));
	mermaid.rotation.y = -0.6;
	mermaid.scale.setScalar(0.8);
	const fluke = new THREE.Group();
	mesh(
		taperedTube(
			curve([
				[0, 0, 0],
				[0.03, 0.12, 0],
				[0.02, 0.24, 0],
				[-0.01, 0.31, 0],
			]),
			(t) => 0.045 * (1 - t * 0.7),
			32,
		),
		fluke,
	);
	// The fin: two lobes spreading from the tip of the tail.
	const fin = new THREE.Shape();
	fin.moveTo(0, 0);
	fin.bezierCurveTo(-0.05, 0.03, -0.12, 0.08, -0.15, 0.15);
	fin.bezierCurveTo(-0.09, 0.12, -0.04, 0.1, 0, 0.08);
	fin.bezierCurveTo(0.04, 0.1, 0.09, 0.12, 0.15, 0.15);
	fin.bezierCurveTo(0.12, 0.08, 0.05, 0.03, 0, 0);
	const finGeo = new THREE.ExtrudeGeometry(fin, { depth: 0.008, bevelEnabled: false });
	finGeo.translate(0, 0, -0.004);
	const finMesh = mesh(finGeo, fluke);
	finMesh.position.set(-0.01, 0.29, 0);
	finMesh.rotation.z = 0.08;
	mermaid.add(fluke);
	ripple(mermaid, 0, 0, 0.09);
	group.add(mermaid);

	const update = (t: number) => {
		// Unhurried: the humps rise and settle, the arms sway, the tail lifts now and then.
		humps.forEach((m, i) => m.scale.set(1, 0.85 + 0.15 * Math.sin(t * 0.7 - i * 0.9), 1));
		tail.rotation.z = Math.sin(t * 0.6) * 0.08;
		tentacles.forEach((p) => (p.rotation.z = Math.sin(t * 0.5 + p.userData.phase) * 0.1));
		const dive = 0.5 + 0.5 * Math.sin(t * 0.35);
		fluke.position.y = -0.12 * (1 - dive);
		fluke.rotation.z = (1 - dive) * 0.2;
		fluke.scale.y = 0.6 + 0.4 * dive;
		for (const r of rings) {
			const k = (((t * 0.22 + r.phase) % 1) + 1) % 1;
			r.line.scale.setScalar(r.size * (1 + k * 1.4));
			r.material.opacity = 0.55 * Math.sin(Math.PI * k);
		}
	};

	return {
		group,
		update,
		setPalette: (p) => {
			body.color.set(p.body);
			rings.forEach((r) => r.material.color.set(p.ring));
		},
		dispose: () => disposables.forEach((d) => d.dispose()),
	};
}
