/**
 * Two skylines on one site plate: London on the left, Copenhagen on the right,
 * drawn as an engineer's wireframe model and joined by the water and a dimension line.
 *
 * Shared by the WebGL scene and the static SVG fallback so both always show the same form.
 * Each segment carries an `order` (0 to 1) used to "construct" the model in sequence:
 * the plate and water first, then each building rising floor by floor, London before
 * Copenhagen, then the arc and the dimension line that tie the two together.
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

export interface Label {
	/** Anchor point in model space */
	p: Vec3;
	title: string;
	sub?: string;
	/** Draw above the anchor rather than below it */
	above?: boolean;
}

export interface CityscapeGeometry {
	segments: Segment[];
	/** Joints drawn as small dots */
	nodes: { p: Vec3; order: number }[];
	labels: Label[];
}

const TAU = Math.PI * 2;
const PLATE_X = 6.6;
const PLATE_Z = 1.9;
const PLATE_DEPTH = 0.16;

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
/** Map a value in [0, 1] into a reveal window [start, end]. */
const phase = (t: number, start: number, end: number) => start + (end - start) * clamp01(t);

/** Centre line of the water: the Thames meanders on the left and straightens into the harbour. */
const waterZ = (x: number) => {
	const meander = 0.36 * clamp01((-x - 0.6) / 2);
	return 1.22 + meander * Math.sin(1.45 * x + 1.1);
};

export function buildCityscape(): CityscapeGeometry {
	const segments: Segment[] = [];
	const nodes: CityscapeGeometry['nodes'] = [];

	const add = (a: Vec3, b: Vec3, orderA: number, orderB = orderA, weight = 1) =>
		segments.push({ a, b, orderA, orderB, weight });

	/** Join points in sequence; order is taken from each point's height through `ord`. */
	const polyline = (pts: Vec3[], ord: (p: Vec3) => number, weight = 1) => {
		for (let i = 0; i < pts.length - 1; i++) {
			add(pts[i], pts[i + 1], ord(pts[i]), ord(pts[i + 1]), weight);
		}
	};

	/** Horizontal ring. */
	const ring = (
		cx: number,
		y: number,
		cz: number,
		r: number,
		n: number,
		order: number,
		weight = 1,
	) => {
		const pts: Vec3[] = [];
		for (let i = 0; i <= n; i++) {
			const a = (i / n) * TAU;
			pts.push([cx + r * Math.cos(a), y, cz + r * Math.sin(a)]);
		}
		polyline(pts, () => order, weight);
	};

	/** Square outline at height y, for floors and parapets. */
	const square = (
		cx: number,
		y: number,
		cz: number,
		hx: number,
		hz: number,
		order: number,
		w = 1,
	) => {
		const c: Vec3[] = [
			[cx - hx, y, cz - hz],
			[cx + hx, y, cz - hz],
			[cx + hx, y, cz + hz],
			[cx - hx, y, cz + hz],
			[cx - hx, y, cz - hz],
		];
		polyline(c, () => order, w);
	};

	/** An order function that grows a building upwards over its own window. */
	function riser(height: number, start: number, length = 0.3) {
		return (p: Vec3) => phase(p[1] / height, start, start + length);
	}

	// 1. The site plate: an architectural model base with a faint survey grid.
	for (const y of [0, -PLATE_DEPTH]) {
		square(0, y, 0, PLATE_X, PLATE_Z, y === 0 ? 0.04 : 0.02, y === 0 ? 0.55 : 0.35);
	}
	for (const sx of [-1, 1]) {
		for (const sz of [-1, 1]) {
			add(
				[sx * PLATE_X, -PLATE_DEPTH, sz * PLATE_Z],
				[sx * PLATE_X, 0, sz * PLATE_Z],
				0.02,
				0.04,
				0.35,
			);
		}
	}
	for (let x = -6; x <= 6.001; x += 0.6) {
		add([x, 0, -PLATE_Z], [x, 0, PLATE_Z], 0.05, 0.12, 0.12);
	}
	for (let z = -1.5; z <= 1.501; z += 0.6) {
		add([-PLATE_X, 0, z], [PLATE_X, 0, z], 0.05, 0.12, 0.12);
	}

	// 2. One body of water running through both cities, revealed from London towards Copenhagen.
	const waterOrd = (p: Vec3) => phase((p[0] + PLATE_X) / (PLATE_X * 2), 0.06, 0.3);
	for (const [offset, weight] of [
		[-0.24, 0.5],
		[0, 0.18],
		[0.24, 0.5],
	] as const) {
		const pts: Vec3[] = [];
		for (let x = -PLATE_X; x <= PLATE_X + 0.001; x += 0.2) pts.push([x, 0, waterZ(x) + offset]);
		polyline(pts, waterOrd, weight);
	}

	// ── London ─────────────────────────────────────────────────────────────────────────────

	// Elizabeth Tower: square shaft, clock stage, belfry and a pyramid spire.
	{
		const cx = -5.5;
		const cz = -0.35;
		const H = 4.3;
		const ord = riser(H, 0.1);
		const hw = 0.22;
		for (const [sx, sz] of [
			[-1, -1],
			[1, -1],
			[1, 1],
			[-1, 1],
		]) {
			polyline(
				[
					[cx + sx * hw, 0, cz + sz * hw],
					[cx + sx * hw, 2.6, cz + sz * hw],
				],
				ord,
			);
			polyline(
				[
					[cx + sx * 0.27, 2.6, cz + sz * 0.27],
					[cx + sx * 0.27, 3.2, cz + sz * 0.27],
				],
				ord,
			);
			polyline(
				[
					[cx + sx * hw, 3.2, cz + sz * hw],
					[cx + sx * hw, 3.55, cz + sz * hw],
					[cx, H, cz],
				],
				ord,
			);
			// Corner pinnacles
			polyline(
				[
					[cx + sx * 0.27, 3.2, cz + sz * 0.27],
					[cx + sx * 0.27, 3.42, cz + sz * 0.27],
				],
				ord,
				0.7,
			);
		}
		for (let y = 0.4; y < 2.6; y += 0.44) square(cx, y, cz, hw, hw, ord([0, y, 0]), 0.4);
		for (const y of [2.6, 3.2]) square(cx, y, cz, 0.27, 0.27, ord([0, y, 0]), 0.9);
		square(cx, 3.55, cz, hw, hw, ord([0, 3.55, 0]), 0.8);
		// Clock faces on all four sides
		const faceR = 0.16;
		const y0 = 2.9;
		for (let side = 0; side < 4; side++) {
			const pts: Vec3[] = [];
			for (let i = 0; i <= 20; i++) {
				const a = (i / 20) * TAU;
				const u = faceR * Math.cos(a);
				const v = faceR * Math.sin(a);
				const d = 0.275;
				const p: Vec3 =
					side === 0
						? [cx + u, y0 + v, cz + d]
						: side === 1
							? [cx + d, y0 + v, cz - u]
							: side === 2
								? [cx - u, y0 + v, cz - d]
								: [cx - d, y0 + v, cz + u];
				pts.push(p);
			}
			polyline(pts, () => ord([0, y0, 0]), 0.75);
		}
		nodes.push({ p: [cx, H, cz], order: ord([0, H, 0]) });
	}

	// St Paul's Cathedral: a base, a colonnaded drum and a ribbed dome with its lantern.
	{
		const cx = -4.05;
		const cz = -0.25;
		const H = 2.4;
		const ord = riser(H, 0.14);
		// Base block
		for (const [sx, sz] of [
			[-1, -1],
			[1, -1],
			[1, 1],
			[-1, 1],
		]) {
			polyline(
				[
					[cx + sx * 0.72, 0, cz + sz * 0.45],
					[cx + sx * 0.72, 0.62, cz + sz * 0.45],
				],
				ord,
				0.8,
			);
		}
		square(cx, 0.62, cz, 0.72, 0.45, ord([0, 0.62, 0]), 0.8);
		square(cx, 0.31, cz, 0.72, 0.45, ord([0, 0.31, 0]), 0.3);
		// Drum with columns
		const drumR = 0.46;
		const cols = 16;
		for (let i = 0; i < cols; i++) {
			const a = (i / cols) * TAU;
			polyline(
				[
					[cx + drumR * Math.cos(a), 0.62, cz + drumR * Math.sin(a)],
					[cx + drumR * Math.cos(a), 1.1, cz + drumR * Math.sin(a)],
				],
				ord,
				0.6,
			);
		}
		ring(cx, 1.1, cz, drumR + 0.03, 32, ord([0, 1.1, 0]), 0.9);
		ring(cx, 1.28, cz, 0.41, 32, ord([0, 1.28, 0]), 0.7);
		// Dome: meridian ribs and rings
		const domeR = 0.42;
		const domeY = 1.28;
		const ribs = 16;
		for (let i = 0; i < ribs; i++) {
			const a = (i / ribs) * TAU;
			const pts: Vec3[] = [];
			for (let j = 0; j <= 10; j++) {
				const phi = (j / 10) * (Math.PI / 2) * 0.86;
				const r = domeR * Math.cos(phi);
				pts.push([cx + r * Math.cos(a), domeY + domeR * Math.sin(phi), cz + r * Math.sin(a)]);
			}
			polyline(pts, ord, 0.65);
		}
		for (const phi of [0.35, 0.75, 1.1]) {
			ring(
				cx,
				domeY + domeR * Math.sin(phi),
				cz,
				domeR * Math.cos(phi),
				28,
				ord([0, domeY + domeR * Math.sin(phi), 0]),
				0.45,
			);
		}
		// Lantern, ball and cross
		const lt = domeY + domeR * Math.sin((Math.PI / 2) * 0.86);
		ring(cx, lt, cz, 0.09, 12, ord([0, lt, 0]), 0.8);
		for (let i = 0; i < 4; i++) {
			const a = (i / 4) * TAU + Math.PI / 4;
			polyline(
				[
					[cx + 0.09 * Math.cos(a), lt, cz + 0.09 * Math.sin(a)],
					[cx, lt + 0.3, cz],
				],
				ord,
				0.8,
			);
		}
		polyline(
			[
				[cx, lt + 0.3, cz],
				[cx, H, cz],
			],
			ord,
		);
		nodes.push({ p: [cx, H, cz], order: ord([0, H, 0]) });
	}

	// 30 St Mary Axe: a diagrid of counter-rotating helices, with floor rings.
	{
		const cx = -2.8;
		const cz = -0.7;
		const H = 3.5;
		const ord = riser(H, 0.18);
		const radius = (t: number) =>
			t < 0.35
				? 0.48 - 0.12 * ((0.35 - t) / 0.35) ** 2
				: 0.48 * Math.sqrt(Math.max(0, 1 - ((t - 0.35) / 0.65) ** 2));
		const n = 12;
		const steps = 18;
		const twist = Math.PI * 0.7;
		const top = 0.97;
		for (const dir of [-1, 1]) {
			for (let k = 0; k < n; k++) {
				const pts: Vec3[] = [];
				for (let j = 0; j <= steps; j++) {
					const t = (j / steps) * top;
					const a = (k / n) * TAU + dir * twist * t;
					const r = radius(t);
					pts.push([cx + r * Math.cos(a), t * H, cz + r * Math.sin(a)]);
				}
				polyline(pts, ord, 0.55);
			}
		}
		for (let t = 0.12; t < 0.9; t += 0.13)
			ring(cx, t * H, cz, radius(t), 32, ord([0, t * H, 0]), 0.3);
		ring(cx, 0, cz, radius(0), 32, ord([0, 0, 0]), 0.7);
		nodes.push({ p: [cx, top * H, cz], order: ord([0, H, 0]) });
	}

	// The Shard: a tapering glass pyramid whose facets split apart at the crown.
	{
		const cx = -1.6;
		const cz = -0.05;
		const H = 4.75;
		const ord = riser(H, 0.22, 0.34);
		const base = 0.52;
		const apexAt = 4.95; // where the faces would meet if extended
		const half = (y: number) => base * (1 - y / apexAt);
		const corners = [
			[-1, -1],
			[1, -1],
			[1, 1],
			[-1, 1],
		];
		for (const [sx, sz] of corners) {
			const yTop = 4.15;
			polyline(
				[
					[cx + sx * base, 0, cz + sz * base],
					[cx + sx * half(yTop), yTop, cz + sz * half(yTop)],
				],
				ord,
			);
		}
		// Each face's centre "shard" stands proud and rises past the corners.
		const shardTops = [4.75, 4.45, 4.6, 4.35];
		corners.forEach(([sx, sz], i) => {
			const [nx, nz] = corners[(i + 1) % 4];
			const mx = (sx + nx) / 2;
			const mz = (sz + nz) / 2;
			const yTop = shardTops[i];
			const proud = 1.06;
			polyline(
				[
					[cx + mx * base * proud, 0, cz + mz * base * proud],
					[cx + mx * half(yTop) * proud, yTop, cz + mz * half(yTop) * proud],
				],
				ord,
				0.75,
			);
		});
		for (let y = 0.3; y < 4.1; y += 0.3) {
			square(cx, y, cz, half(y), half(y), ord([0, y, 0]), y > 3.7 ? 0.55 : 0.28);
		}
		square(cx, 0, cz, base, base, ord([0, 0, 0]), 0.8);
		nodes.push({ p: [cx, H, cz], order: ord([0, H, 0]) });
	}

	// ── Copenhagen ─────────────────────────────────────────────────────────────────────────

	// Church of Our Saviour: brick tower, octagonal drum and the spire with its external spiral stair.
	const spireTop: Vec3 = [1.7, 4.7, -0.45];
	{
		const [cx, , cz] = spireTop;
		const H = spireTop[1];
		const ord = riser(H, 0.3, 0.34);
		const hw = 0.3;
		const towerTop = 2.15;
		for (const [sx, sz] of [
			[-1, -1],
			[1, -1],
			[1, 1],
			[-1, 1],
		]) {
			polyline(
				[
					[cx + sx * hw, 0, cz + sz * hw],
					[cx + sx * hw, towerTop, cz + sz * hw],
				],
				ord,
			);
		}
		for (let y = 0.54; y <= towerTop + 0.001; y += 0.54) {
			square(cx, y, cz, hw, hw, ord([0, y, 0]), y > towerTop - 0.01 ? 0.9 : 0.4);
		}
		square(cx, 0, cz, hw, hw, ord([0, 0, 0]), 0.8);
		// Octagonal drum
		const drumTop = 2.45;
		const oct = (y: number, r: number): Vec3[] =>
			Array.from({ length: 9 }, (_, i) => {
				const a = (i / 8) * TAU + Math.PI / 8;
				return [cx + r * Math.cos(a), y, cz + r * Math.sin(a)] as Vec3;
			});
		polyline(oct(towerTop, 0.26), () => ord([0, towerTop, 0]), 0.7);
		polyline(oct(drumTop, 0.26), () => ord([0, drumTop, 0]), 0.8);
		oct(towerTop, 0.26)
			.slice(0, 8)
			.forEach((p, i) => polyline([p, oct(drumTop, 0.26)[i]], ord, 0.6));
		// Spire: a cone, with the helical stair wound round the outside
		const spireBase = drumTop;
		const spireApex = 4.3;
		const coneR = (y: number) => 0.25 * (1 - (y - spireBase) / (spireApex - spireBase));
		oct(spireBase, 0.25)
			.slice(0, 8)
			.forEach((p) => polyline([p, [cx, spireApex, cz]], ord, 0.35));
		const turns = 4;
		const steps = turns * 28;
		const stair: Vec3[] = [];
		const rail: Vec3[] = [];
		for (let j = 0; j <= steps; j++) {
			const t = j / steps;
			const y = spireBase + 0.05 + t * (spireApex - spireBase - 0.2);
			const r = coneR(y) + 0.06;
			const a = t * turns * TAU;
			stair.push([cx + r * Math.cos(a), y, cz + r * Math.sin(a)]);
			rail.push([cx + r * Math.cos(a), y + 0.08, cz + r * Math.sin(a)]);
			if (j % 7 === 0) polyline([stair[j], rail[j]], ord, 0.5);
		}
		polyline(stair, ord, 1);
		polyline(rail, ord, 0.5);
		// Gilded globe and the figure's mast
		const gy = spireApex + 0.08;
		ring(cx, gy, cz, 0.07, 12, ord([0, gy, 0]), 0.8);
		polyline(
			Array.from({ length: 13 }, (_, i) => {
				const a = (i / 12) * TAU;
				return [cx + 0.07 * Math.cos(a), gy + 0.07 * Math.sin(a), cz] as Vec3;
			}),
			() => ord([0, gy, 0]),
			0.8,
		);
		polyline(
			[
				[cx, spireApex, cz],
				[cx, H, cz],
			],
			ord,
		);
		nodes.push({ p: spireTop, order: ord(spireTop) });
	}

	// Nyhavn: a row of narrow gabled townhouses facing the water.
	{
		type Gable = 'peak' | 'step' | 'bell';
		const houses: [number, number, Gable][] = [
			[0.34, 1.05, 'peak'],
			[0.3, 1.3, 'step'],
			[0.36, 0.95, 'bell'],
			[0.28, 1.2, 'peak'],
			[0.34, 1.4, 'step'],
			[0.3, 1.0, 'bell'],
			[0.34, 1.15, 'peak'],
		];
		const zf = 0.55;
		const zb = 0.05;
		let x = 2.55;
		const xs: number[] = [x];
		for (const [w] of houses) xs.push((x += w));

		houses.forEach(([w, h, type], i) => {
			const x0 = xs[i];
			const x1 = xs[i + 1];
			const xm = (x0 + x1) / 2;
			const gH = type === 'step' ? 0.36 : 0.3;
			const top = h + gH;
			const ord = riser(top, 0.34 + i * 0.03, 0.26);
			let gable: [number, number][];
			if (type === 'peak') {
				gable = [
					[x0, h],
					[xm, top],
					[x1, h],
				];
			} else if (type === 'step') {
				const s = w / 6;
				gable = [
					[x0, h],
					[x0, h + gH * 0.33],
					[x0 + s, h + gH * 0.33],
					[x0 + s, h + gH * 0.66],
					[x0 + 2 * s, h + gH * 0.66],
					[x0 + 2 * s, top],
					[x1 - 2 * s, top],
					[x1 - 2 * s, h + gH * 0.66],
					[x1 - s, h + gH * 0.66],
					[x1 - s, h + gH * 0.33],
					[x1, h + gH * 0.33],
					[x1, h],
				];
			} else {
				gable = [];
				for (let j = 0; j <= 12; j++) {
					const u = j / 12;
					const bell = Math.sin(u * Math.PI) ** 0.6 * (0.75 + 0.25 * Math.cos((u - 0.5) * TAU));
					gable.push([x0 + u * w, h + gH * bell]);
				}
			}
			polyline(
				gable.map(([gx, gy]) => [gx, gy, zf] as Vec3),
				ord,
				0.95,
			);
			polyline(
				gable.map(([gx, gy]) => [gx, gy, zb] as Vec3),
				ord,
				0.3,
			);
			// Ridge and eaves running back
			const peak = gable.reduce((m, g) => (g[1] > m[1] ? g : m), gable[0]);
			polyline(
				[
					[peak[0], peak[1], zf],
					[peak[0], peak[1], zb],
				],
				ord,
				0.55,
			);
			for (const ex of [x0, x1]) {
				polyline(
					[
						[ex, h, zf],
						[ex, h, zb],
					],
					ord,
					0.35,
				);
			}
			// Windows: two per floor
			const ww = w * 0.2;
			const wh = 0.11;
			for (let y = 0.16; y + wh < h - 0.05; y += 0.26) {
				for (const u of [0.3, 0.7]) {
					const wx = x0 + u * w;
					polyline(
						[
							[wx - ww / 2, y, zf],
							[wx + ww / 2, y, zf],
							[wx + ww / 2, y + wh, zf],
							[wx - ww / 2, y + wh, zf],
							[wx - ww / 2, y, zf],
						],
						() => ord([0, y, 0]),
						0.4,
					);
				}
			}
		});
		// Party walls, each drawn once to the taller neighbour's eave
		xs.forEach((wx, i) => {
			const hL = i > 0 ? houses[i - 1][1] : 0;
			const hR = i < houses.length ? houses[i][1] : 0;
			const h = Math.max(hL, hR);
			const ord = riser(h + 0.3, 0.34 + Math.max(0, i - 1) * 0.03, 0.26);
			polyline(
				[
					[wx, 0, zf],
					[wx, h, zf],
				],
				ord,
				0.9,
			);
			if (i === 0 || i === houses.length) {
				polyline(
					[
						[wx, 0, zb],
						[wx, h, zb],
					],
					ord,
					0.3,
				);
			}
		});
		polyline(
			[
				[xs[0], 0, zf],
				[xs[xs.length - 1], 0, zf],
			],
			() => 0.34,
			0.8,
		);
	}

	// The Round Tower: a brick cylinder with its spiral ramp inside and the observatory on top.
	{
		const cx = 5.65;
		const cz = -0.55;
		const r = 0.42;
		const H = 1.62;
		const ord = riser(H + 0.3, 0.4, 0.28);
		const n = 18;
		for (let i = 0; i < n; i++) {
			const a = (i / n) * TAU;
			polyline(
				[
					[cx + r * Math.cos(a), 0, cz + r * Math.sin(a)],
					[cx + r * Math.cos(a), H, cz + r * Math.sin(a)],
				],
				ord,
				0.38,
			);
		}
		for (const y of [0, H * 0.5, H]) ring(cx, y, cz, r, 40, ord([0, y, 0]), y === H ? 1 : 0.6);
		ring(cx, H + 0.1, cz, r * 0.98, 40, ord([0, H + 0.1, 0]), 0.5);
		// The famous ramp, faint, inside
		const ramp: Vec3[] = [];
		const turns = 7.5;
		for (let j = 0; j <= turns * 20; j++) {
			const t = j / (turns * 20);
			const a = t * turns * TAU;
			ramp.push([cx + r * 0.62 * Math.cos(a), t * H * 0.95, cz + r * 0.62 * Math.sin(a)]);
		}
		polyline(ramp, ord, 0.2);
		// Observatory dome, set off-centre as on the real tower
		const ox = cx + 0.12;
		const oz = cz - 0.05;
		const dr = 0.17;
		for (let i = 0; i < 8; i++) {
			const a = (i / 8) * TAU;
			const pts: Vec3[] = [];
			for (let j = 0; j <= 6; j++) {
				const phi = (j / 6) * (Math.PI / 2);
				pts.push([
					ox + dr * Math.cos(phi) * Math.cos(a),
					H + 0.1 + dr * Math.sin(phi),
					oz + dr * Math.cos(phi) * Math.sin(a),
				]);
			}
			polyline(pts, ord, 0.6);
		}
		ring(ox, H + 0.1, oz, dr, 16, ord([0, H + 0.1, 0]), 0.7);
		nodes.push({ p: [ox, H + 0.1 + dr, oz], order: ord([0, H + 0.3, 0]) });
	}

	// ── What joins them ────────────────────────────────────────────────────────────────────

	// A dashed arc from the Shard's crown to Our Saviour's spire.
	const shardTop: Vec3 = [-1.6, 4.75, -0.05];
	{
		const mid: Vec3 = [
			(shardTop[0] + spireTop[0]) / 2,
			Math.max(shardTop[1], spireTop[1]) + 1.15,
			(shardTop[2] + spireTop[2]) / 2 + 0.4,
		];
		const bez = (t: number): Vec3 => {
			const u = 1 - t;
			return [0, 1, 2].map(
				(k) => u * u * shardTop[k] + 2 * u * t * mid[k] + t * t * spireTop[k],
			) as Vec3;
		};
		const dashes = 34;
		for (let i = 0; i < dashes; i += 2) {
			const t0 = i / dashes;
			const t1 = (i + 1) / dashes;
			add(bez(t0), bez(t1), phase(t0, 0.74, 0.94), phase(t1, 0.74, 0.94), 0.7);
		}
	}

	// A drafting dimension line along the front of the plate, centre to centre.
	const dimZ = PLATE_Z + 0.42;
	const lonX = -3.6;
	const cphX = 3.75;
	{
		const o0 = 0.82;
		const o1 = 0.98;
		const dimOrd = (p: Vec3) => phase((p[0] - lonX) / (cphX - lonX), o0, o1);
		add([lonX, 0, dimZ], [cphX, 0, dimZ], o0, o1, 0.55);
		for (const x of [lonX, cphX]) {
			// Extension line from the plate, and an architect's slash tick
			add([x, 0, PLATE_Z + 0.06], [x, 0, dimZ + 0.14], dimOrd([x, 0, 0]), dimOrd([x, 0, 0]), 0.55);
			add(
				[x - 0.1, 0, dimZ + 0.1],
				[x + 0.1, 0, dimZ - 0.1],
				dimOrd([x, 0, 0]),
				dimOrd([x, 0, 0]),
				0.8,
			);
		}
	}

	const labels: Label[] = [
		{ p: [lonX, -PLATE_DEPTH, dimZ + 0.2], title: 'London', sub: '51.507° N  0.128° W' },
		{ p: [cphX, -PLATE_DEPTH, dimZ + 0.2], title: 'København', sub: '55.676° N  12.568° E' },
		{ p: [(lonX + cphX) / 2, 0.02, dimZ], title: '955 km', above: true },
	];

	return { segments, nodes, labels };
}

/** Resting view, shared by the scene's camera and the static fallback. */
export const RESTING_VIEW = {
	rotY: -0.2,
	rotX: 0.2,
	distance: 19,
	fovDeg: 30,
	target: [0, 2, 0] as Vec3,
};

/** Half the model's width, used to keep it in frame on narrow screens. */
export const HALF_SPAN = 7.4;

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
