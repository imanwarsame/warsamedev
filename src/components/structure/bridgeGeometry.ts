/**
 * Abstract cable-stayed bridge, described as line segments.
 *
 * Shared by the WebGL scene and the static SVG fallback so both always show the same form.
 * Each segment carries an `order` (0 to 1) used to "construct" the bridge in sequence:
 * foundations and pylon first, then the deck from the centre outwards, then the stay cables.
 */

export type Vec3 = [number, number, number];

export interface Segment {
	a: Vec3;
	b: Vec3;
	/** Reveal order at each end, 0 to 1 */
	orderA: number;
	orderB: number;
	/** Relative opacity weight, 0 to 1 */
	weight: number;
}

export interface BridgeGeometry {
	segments: Segment[];
	/** Joints drawn as small dots */
	nodes: { p: Vec3; order: number }[];
}

const SPAN = 10; // total deck length
const HALF = SPAN / 2;
const PANELS = 20;
const PANEL = SPAN / PANELS;
const DECK_HALF_WIDTH = 0.45;
const TRUSS_DEPTH = 0.32;
const PYLON_TOP = 3.3;
const WATER = -1.7;

/** Map a value in [0, 1] into a reveal window [start, end]. */
const phase = (t: number, start: number, end: number) => start + (end - start) * t;

export function buildBridge(): BridgeGeometry {
	const segments: Segment[] = [];
	const nodes: BridgeGeometry['nodes'] = [];

	const add = (a: Vec3, b: Vec3, orderA: number, orderB = orderA, weight = 1) =>
		segments.push({ a, b, orderA, orderB, weight });

	// Deck reveal: grows outwards from the pylon, so order depends on distance from x = 0.
	const deckOrder = (x: number) => phase(Math.abs(x) / HALF, 0.28, 0.72);

	// 1. Reference "water line" grid, a quiet drawing-board backdrop.
	for (let i = -2; i <= 2; i++) {
		const z = i * 0.9;
		add([-7, WATER, z], [7, WATER, z], 0, 0.12, 0.28);
	}
	for (let x = -6; x <= 6; x += 2) {
		add([x, WATER, -1.8], [x, WATER, 1.8], 0.04, 0.12, 0.2);
	}

	// 2. Abutments at each end.
	for (const x of [-HALF, HALF]) {
		for (const z of [-DECK_HALF_WIDTH, DECK_HALF_WIDTH]) {
			add([x, WATER, z], [x, -TRUSS_DEPTH, z], 0.08, 0.2, 0.8);
		}
		add([x, -TRUSS_DEPTH, -DECK_HALF_WIDTH], [x, -TRUSS_DEPTH, DECK_HALF_WIDTH], 0.2, 0.22, 0.8);
	}

	// 3. Pylon: two legs rising from the water, leaning in to a slim head (a tall "A").
	const legSteps = 8;
	for (const side of [-1, 1]) {
		for (let s = 0; s < legSteps; s++) {
			const t0 = s / legSteps;
			const t1 = (s + 1) / legSteps;
			const y0 = WATER + (PYLON_TOP - WATER) * t0;
			const y1 = WATER + (PYLON_TOP - WATER) * t1;
			const z0 = side * (DECK_HALF_WIDTH * 1.35 - 1.1 * DECK_HALF_WIDTH * t0);
			const z1 = side * (DECK_HALF_WIDTH * 1.35 - 1.1 * DECK_HALF_WIDTH * t1);
			add([0, y0, z0], [0, y1, z1], phase(t0, 0.02, 0.3), phase(t1, 0.02, 0.3), 1);
		}
	}
	const legZ = (y: number) =>
		DECK_HALF_WIDTH * 1.35 - 1.1 * DECK_HALF_WIDTH * ((y - WATER) / (PYLON_TOP - WATER));
	// Cross beams under the deck and near the head.
	for (const y of [-TRUSS_DEPTH - 0.15, PYLON_TOP * 0.72]) {
		const z = legZ(y);
		const o = phase((y - WATER) / (PYLON_TOP - WATER), 0.02, 0.3);
		add([0, y, -z], [0, y, z], o, o, 0.9);
	}
	nodes.push({ p: [0, PYLON_TOP, legZ(PYLON_TOP)], order: 0.3 });
	nodes.push({ p: [0, PYLON_TOP, -legZ(PYLON_TOP)], order: 0.3 });

	// 4. Deck: a Warren truss on each side, linked by cross members.
	for (const z of [-DECK_HALF_WIDTH, DECK_HALF_WIDTH]) {
		for (let i = 0; i < PANELS; i++) {
			const x0 = -HALF + i * PANEL;
			const x1 = x0 + PANEL;
			const xm = x0 + PANEL / 2;
			// Top chord
			add([x0, 0, z], [x1, 0, z], deckOrder(x0), deckOrder(x1));
			// Diagonals down to the bottom chord node at mid-panel
			add([x0, 0, z], [xm, -TRUSS_DEPTH, z], deckOrder(x0), deckOrder(xm), 0.75);
			add([xm, -TRUSS_DEPTH, z], [x1, 0, z], deckOrder(xm), deckOrder(x1), 0.75);
			// Bottom chord
			if (i < PANELS - 1) {
				add(
					[xm, -TRUSS_DEPTH, z],
					[xm + PANEL, -TRUSS_DEPTH, z],
					deckOrder(xm),
					deckOrder(xm + PANEL),
					0.75,
				);
			}
		}
	}
	for (let i = 0; i <= PANELS; i++) {
		const x = -HALF + i * PANEL;
		add([x, 0, -DECK_HALF_WIDTH], [x, 0, DECK_HALF_WIDTH], deckOrder(x), deckOrder(x), 0.55);
		if (i % 2 === 0) nodes.push({ p: [x, 0, DECK_HALF_WIDTH], order: deckOrder(x) });
		if (i < PANELS) {
			// Lateral bracing in the bottom plane, alternating direction
			const xm = x + PANEL / 2;
			const zA = i % 2 === 0 ? -DECK_HALF_WIDTH : DECK_HALF_WIDTH;
			add(
				[xm, -TRUSS_DEPTH, zA],
				[xm + PANEL, -TRUSS_DEPTH, -zA],
				deckOrder(xm),
				deckOrder(xm + PANEL),
				0.35,
			);
		}
	}

	// 5. Stay cables: a semi-harp fanning from the pylon head to the deck, both sides, both planes.
	const cables = 9;
	for (const side of [-1, 1]) {
		for (let k = 0; k < cables; k++) {
			const xDeck = side * (0.75 + k * ((HALF - 0.9) / (cables - 1)));
			const anchorY = PYLON_TOP * (0.76 + 0.22 * (k / (cables - 1)));
			const zTop = legZ(anchorY);
			const o = phase(k / (cables - 1), 0.7, 1);
			for (const zs of [-1, 1]) {
				add([0, anchorY, zs * zTop], [xDeck, 0, zs * DECK_HALF_WIDTH], o - 0.04, o, 0.62);
			}
		}
	}

	return { segments, nodes };
}

/** Simple view used by the static fallback, matching the scene's resting camera. */
export const RESTING_VIEW = {
	rotY: -0.52,
	rotX: 0.1,
	distance: 17,
	fovDeg: 30,
	target: [0, 0.55, 0] as Vec3,
};

/** Rotate a point around Y then X, then apply a perspective projection. */
export function projectPoint(
	p: Vec3,
	view = RESTING_VIEW,
	width = 1000,
	height = 640,
): { x: number; y: number; depth: number } {
	const [tx, ty, tz] = view.target;
	let x = p[0] - tx;
	let y = p[1] - ty;
	let z = p[2] - tz;

	const cy = Math.cos(view.rotY);
	const sy = Math.sin(view.rotY);
	[x, z] = [x * cy + z * sy, -x * sy + z * cy];

	const cx = Math.cos(view.rotX);
	const sx = Math.sin(view.rotX);
	[y, z] = [y * cx - z * sx, y * sx + z * cx];

	const depth = view.distance - z;
	const f = 1 / Math.tan((view.fovDeg * Math.PI) / 180 / 2);
	const scale = (f * height) / 2 / depth;
	return { x: width / 2 + x * scale, y: height / 2 - y * scale, depth };
}
