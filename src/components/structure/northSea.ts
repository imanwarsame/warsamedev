import * as THREE from 'three';

/**
 * The North Sea basin, from the Thames estuary to the Øresund, as a survey relief.
 *
 * The coastline comes from a land mask (see scripts/build-north-sea-mask.py). Land is raised
 * and the sea floor lowered by distance from the coast, roughened with noise and lifted
 * further in the Scottish and Norwegian mountains. The shader draws it the way an engineer
 * reads ground: contour lines, a graticule, a hard coastline, and very little else.
 */

/** Geographic bounds of the mask; must match scripts/build-north-sea-mask.py. */
export const BOUNDS = { lon0: -6, lon1: 17.5, lat0: 48.8, lat1: 60.2 };
export const WIDTH = 20;
export const DEPTH = (WIDTH * 1711) / 2048;

/** Longitude and latitude to a point on the relief's base plane. */
export function project(lon: number, lat: number): THREE.Vector2 {
	const u = (lon - BOUNDS.lon0) / (BOUNDS.lon1 - BOUNDS.lon0);
	const v = (BOUNDS.lat1 - lat) / (BOUNDS.lat1 - BOUNDS.lat0);
	return new THREE.Vector2((u - 0.5) * WIDTH, (v - 0.5) * DEPTH);
}

export const LONDON = { lon: -0.1276, lat: 51.5072 };
export const COPENHAGEN = { lon: 12.5683, lat: 55.6761 };

export interface Palette {
	landFill: string;
	seaFill: string;
	landLine: string;
	seaLine: string;
	coast: string;
	fillAlpha: number;
	lineAlpha: number;
	glow: string;
}

export const DAY: Palette = {
	landFill: '#ebe6dc',
	seaFill: '#dfe2f0',
	landLine: '#2b2840',
	seaLine: '#4f46e5',
	coast: '#14122a',
	fillAlpha: 0.75,
	lineAlpha: 0.75,
	glow: '#c2410c',
};

export const NIGHT: Palette = {
	landFill: '#121a31',
	seaFill: '#081026',
	landLine: '#f1dcb0',
	seaLine: '#6f9cf0',
	coast: '#fff1d6',
	fillAlpha: 0.95,
	lineAlpha: 1,
	glow: '#ffc27a',
};

// ── Height field ────────────────────────────────────────────────────────────────────────────

function hash(x: number, y: number) {
	const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
	return s - Math.floor(s);
}

function valueNoise(x: number, y: number) {
	const xi = Math.floor(x);
	const yi = Math.floor(y);
	const xf = x - xi;
	const yf = y - yi;
	const u = xf * xf * (3 - 2 * xf);
	const v = yf * yf * (3 - 2 * yf);
	const a = hash(xi, yi);
	const b = hash(xi + 1, yi);
	const c = hash(xi, yi + 1);
	const d = hash(xi + 1, yi + 1);
	return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function fbm(x: number, y: number, octaves = 5) {
	let sum = 0;
	let amp = 0.5;
	let f = 1;
	for (let i = 0; i < octaves; i++) {
		sum += amp * valueNoise(x * f, y * f);
		f *= 2.03;
		amp *= 0.5;
	}
	return sum;
}

/** Separable box blur, run twice for a near-Gaussian falloff. */
function blur(src: Float32Array, w: number, h: number, r: number) {
	let a = src.slice();
	let b = new Float32Array(src.length);
	for (let pass = 0; pass < 2; pass++) {
		for (let y = 0; y < h; y++) {
			let acc = 0;
			const row = y * w;
			for (let x = -r; x <= r; x++) acc += a[row + Math.min(w - 1, Math.max(0, x))];
			for (let x = 0; x < w; x++) {
				b[row + x] = acc / (2 * r + 1);
				acc += a[row + Math.min(w - 1, x + r + 1)] - a[row + Math.max(0, x - r)];
			}
		}
		[a, b] = [b, a];
		for (let x = 0; x < w; x++) {
			let acc = 0;
			for (let y = -r; y <= r; y++) acc += a[Math.min(h - 1, Math.max(0, y)) * w + x];
			for (let y = 0; y < h; y++) {
				b[y * w + x] = acc / (2 * r + 1);
				acc += a[Math.min(h - 1, y + r + 1) * w + x] - a[Math.max(0, y - r) * w + x];
			}
		}
		[a, b] = [b, a];
	}
	return a;
}

/** Chamfer distance, in cells, from every cell to the nearest cell where `inside` is false. */
function distance(inside: (i: number) => boolean, w: number, h: number) {
	const d = new Float32Array(w * h);
	const far = 1e6;
	for (let i = 0; i < d.length; i++) d[i] = inside(i) ? far : 0;
	const a = 1;
	const b = Math.SQRT2;
	for (let y = 0; y < h; y++) {
		for (let x = 0; x < w; x++) {
			const i = y * w + x;
			if (!d[i]) continue;
			let v = d[i];
			if (x > 0) v = Math.min(v, d[i - 1] + a);
			if (y > 0) {
				v = Math.min(v, d[i - w] + a);
				if (x > 0) v = Math.min(v, d[i - w - 1] + b);
				if (x < w - 1) v = Math.min(v, d[i - w + 1] + b);
			}
			d[i] = v;
		}
	}
	for (let y = h - 1; y >= 0; y--) {
		for (let x = w - 1; x >= 0; x--) {
			const i = y * w + x;
			if (!d[i]) continue;
			let v = d[i];
			if (x < w - 1) v = Math.min(v, d[i + 1] + a);
			if (y < h - 1) {
				v = Math.min(v, d[i + w] + a);
				if (x < w - 1) v = Math.min(v, d[i + w + 1] + b);
				if (x > 0) v = Math.min(v, d[i + w - 1] + b);
			}
			d[i] = v;
		}
	}
	return d;
}

const smooth = (e0: number, e1: number, x: number) => {
	const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
	return t * t * (3 - 2 * t);
};

/** Heights for a gx by gz grid, row 0 in the north. The coastline sits at height 0. */
function heights(mask: Float32Array, gx: number, gz: number) {
	const cell = WIDTH / gx;
	const inland = distance((i) => mask[i] >= 0.5, gx, gz);
	const offshore = distance((i) => mask[i] < 0.5, gx, gz);
	const raw = new Float32Array(mask.length);
	for (let z = 0; z < gz; z++) {
		const lat = BOUNDS.lat1 - (z / (gz - 1)) * (BOUNDS.lat1 - BOUNDS.lat0);
		for (let x = 0; x < gx; x++) {
			const i = z * gx + x;
			const lon = BOUNDS.lon0 + (x / (gx - 1)) * (BOUNDS.lon1 - BOUNDS.lon0);
			const nx = x / gx;
			const nz = z / gz;
			const rough = fbm(nx * 8, nz * 8);
			if (mask[i] >= 0.5) {
				const dw = inland[i] * cell;
				// Mountains: the Scottish Highlands and southern Norway stand above the lowlands.
				const highlands =
					smooth(55.8, 57.4, lat) * smooth(-2, -4.5, lon) +
					smooth(57.7, 58.8, lat) * smooth(4.8, 6.5, lon) * smooth(11.5, 9.5, lon) * 1.5;
				const ridge = 1 - Math.abs(fbm(nx * 16 + 3.1, nz * 16 + 7.7) * 2 - 1);
				const rise = 1 - Math.exp(-dw / 0.6);
				raw[i] = rise * (0.06 + 0.2 * rough + highlands * (0.25 + 0.45 * ridge));
			} else {
				const dw = offshore[i] * cell;
				// The sea floor shelves away from the coast; the Norwegian Trench runs along Norway's south.
				const trench = smooth(56.8, 57.8, lat) * smooth(3.5, 5.5, lon) * smooth(10.5, 8.5, lon);
				const shelf = 1 - Math.exp(-dw / 1.4);
				raw[i] = -shelf * (0.18 + 0.1 * rough) - trench * 0.3 * (1 - Math.exp(-dw / 0.3));
			}
		}
	}
	// Soften the terraces of the distance field without moving the coast.
	const soft = blur(raw, gx, gz, Math.max(1, Math.round(gx / 260)));
	for (let i = 0; i < raw.length; i++) {
		raw[i] = mask[i] >= 0.5 ? Math.max(0.002, soft[i]) : Math.min(-0.002, soft[i]);
	}
	return raw;
}

async function loadMask(url: string, gx: number, gz: number) {
	const img = new Image();
	img.decoding = 'async';
	img.src = url;
	await img.decode();
	const canvas = document.createElement('canvas');
	canvas.width = gx;
	canvas.height = gz;
	const ctx = canvas.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D;
	ctx.imageSmoothingQuality = 'high';
	ctx.drawImage(img, 0, 0, gx, gz);
	const data = ctx.getImageData(0, 0, gx, gz).data;
	const mask = new Float32Array(gx * gz);
	for (let i = 0; i < mask.length; i++) mask[i] = data[i * 4] / 255;
	const texture = new THREE.Texture(img);
	texture.needsUpdate = true;
	texture.anisotropy = 8;
	return { mask, texture };
}

// ── Shaders ─────────────────────────────────────────────────────────────────────────────────

const reliefVertex = /* glsl */ `
varying vec3 vWorld;
varying vec3 vNormal;
varying vec2 vUv;
void main() {
	vUv = uv;
	vNormal = normalize(normal);
	vec4 world = modelMatrix * vec4(position, 1.0);
	vWorld = world.xyz;
	gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const reliefFragment = /* glsl */ `
uniform sampler2D uMask;
uniform vec3 uLandFill;
uniform vec3 uSeaFill;
uniform vec3 uLandLine;
uniform vec3 uSeaLine;
uniform vec3 uCoast;
uniform vec3 uGlow;
uniform float uFillAlpha;
uniform float uLineAlpha;
uniform float uReveal;
uniform vec2 uOrigin;
uniform vec2 uPointer;
uniform float uPointerOn;
uniform float uScan;
uniform vec4 uBounds;
uniform vec2 uSize;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec2 vUv;

float isoline(float v, float width) {
	float f = abs(fract(v - 0.5) - 0.5);
	float w = max(fwidth(v) * width, 1e-4);
	return 1.0 - smoothstep(0.0, w, f);
}

void main() {
	float mask = texture2D(uMask, vUv).r;
	float land = smoothstep(0.42, 0.58, mask);
	float h = vWorld.y;

	// Contours: a fine interval with every fifth line heavier, denser on land than at sea.
	float interval = mix(0.032, 0.026, land);
	// Offset by half an interval so no line sits on the coast itself, which has its own line.
	float level = h / interval + 0.5;
	float minor = isoline(level, 1.0);
	float major = isoline(level / 5.0, 1.6);
	float coast = 1.0 - smoothstep(0.0, max(fwidth(mask) * 1.6, 1e-3), abs(mask - 0.5));

	// Graticule every degree, faint, at sea only.
	float lon = mix(uBounds.x, uBounds.y, vUv.x);
	float lat = mix(uBounds.w, uBounds.z, vUv.y);
	float grat = max(isoline(lon, 0.8), isoline(lat, 0.8)) * (1.0 - land);

	// Survey light: a slow sweep across the relief, and a pool of light under the cursor.
	float scan = exp(-pow((vWorld.x - uScan) / 0.7, 2.0));
	float pd = length(vWorld.xz - uPointer);
	float pointer = exp(-pd * pd / 1.6) * uPointerOn;

	// Hill shade from the north-west, as on a survey sheet.
	vec3 lightDir = normalize(vec3(-0.8, 1.1, -0.9));
	float shade = clamp(dot(normalize(vNormal), lightDir), 0.0, 1.0);

	vec3 fill = mix(uSeaFill, uLandFill, land) * mix(0.82, 1.1, shade);
	vec3 lineCol = mix(uSeaLine, uLandLine, land);
	float lines = (minor * 0.34 + major * 0.62) * mix(0.55, 1.0, land);
	// Let the coastline speak for itself: contours yield to it right at the shore.
	lines *= smoothstep(0.004, 0.022, abs(h));
	lines = max(lines, grat * 0.09);
	lines *= 1.0 + scan * 1.4 + pointer * 1.8;
	lines = min(1.0, lines);

	vec3 col = mix(fill, lineCol, lines * uLineAlpha);
	col = mix(col, uCoast, coast * 0.5);
	col = mix(col, uGlow, pointer * 0.18 + scan * 0.04);

	// Reveal outwards from London, and dissolve the edges of the sheet.
	float od = length(vWorld.xz - uOrigin);
	float reveal = smoothstep(uReveal, uReveal - 2.5, od);
	float front = exp(-pow((od - uReveal + 0.6) / 0.5, 2.0)) * step(0.01, uReveal);
	vec2 e = vUv * (1.0 - vUv) * 4.0;
	float edge = smoothstep(0.0, 0.5, e.x) * smoothstep(0.0, 0.45, e.y);

	float alpha = max(uFillAlpha, max(lines * uLineAlpha, coast * 0.65)) * reveal * edge;
	col = mix(col, uGlow, front * 0.6);
	gl_FragColor = vec4(col, alpha);
	#include <colorspace_fragment>
}
`;

const beamVertex = /* glsl */ `
varying vec2 vUv;
void main() {
	vUv = uv;
	gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const beamFragment = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity;
uniform float uDraw;
uniform float uPulse;
uniform float uMode;
varying vec2 vUv;
void main() {
	float a;
	if (uMode < 0.5) {
		// Vertical beam: bright at the ground, fading upward.
		a = pow(1.0 - vUv.y, 2.2);
	} else {
		// Arc: drawn along its length, carrying a travelling pulse.
		if (vUv.x > uDraw) discard;
		float ends = smoothstep(0.0, 0.06, vUv.x) * smoothstep(1.0, 0.94, vUv.x);
		float pulse = exp(-pow((vUv.x - uPulse) * 18.0, 2.0));
		a = ends * (0.45 + pulse * 1.6);
	}
	gl_FragColor = vec4(uColor * (1.0 + a), a * uOpacity);
	#include <colorspace_fragment>
}
`;

const ringFragment = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity;
uniform float uTime;
varying vec2 vUv;
void main() {
	vec2 c = vUv - 0.5;
	float r = length(c) * 2.0;
	float core = 1.0 - smoothstep(0.05, 0.09, r);
	float t = fract(uTime * 0.35);
	float ring = exp(-pow((r - t) * 14.0, 2.0)) * (1.0 - t);
	float ring2 = exp(-pow((r - fract(t + 0.5)) * 14.0, 2.0)) * (1.0 - fract(t + 0.5));
	float halo = exp(-r * r * 30.0) * 0.6;
	float a = (core + ring + ring2 + halo) * uOpacity;
	if (a < 0.003) discard;
	gl_FragColor = vec4(uColor, a);
	#include <colorspace_fragment>
}
`;

// ── Model ───────────────────────────────────────────────────────────────────────────────────

export interface NorthSea {
	root: THREE.Group;
	relief: THREE.Mesh;
	uniforms: {
		uReveal: { value: number };
		uPointer: { value: THREE.Vector2 };
		uPointerOn: { value: number };
		uScan: { value: number };
	};
	arc: { uniforms: { uDraw: { value: number }; uPulse: { value: number } } };
	markers: {
		name: string;
		sub: string;
		/** Top of the beam, where the label hangs */
		anchor: THREE.Vector3;
		time: { value: number };
		beamOpacity: { value: number };
		ringOpacity: { value: number };
	}[];
	london: THREE.Vector3;
	copenhagen: THREE.Vector3;
	setPalette(p: Palette, dark: boolean): void;
	dispose(): void;
}

export async function buildNorthSea(maskUrl: string, detail: 'high' | 'low'): Promise<NorthSea> {
	const gx = detail === 'high' ? 520 : 300;
	const gz = Math.round((gx * DEPTH) / WIDTH);
	const { mask, texture } = await loadMask(maskUrl, gx, gz);
	const h = heights(mask, gx, gz);

	const geometry = new THREE.PlaneGeometry(WIDTH, DEPTH, gx - 1, gz - 1);
	geometry.rotateX(-Math.PI / 2);
	const pos = geometry.attributes.position as THREE.BufferAttribute;
	for (let i = 0; i < pos.count; i++) pos.setY(i, h[i]);
	geometry.computeVertexNormals();

	const london2 = project(LONDON.lon, LONDON.lat);
	const cph2 = project(COPENHAGEN.lon, COPENHAGEN.lat);
	const heightAt = (p: THREE.Vector2) => {
		const x = Math.round((p.x / WIDTH + 0.5) * (gx - 1));
		const z = Math.round((p.y / DEPTH + 0.5) * (gz - 1));
		return Math.max(0, h[z * gx + x]);
	};
	const london = new THREE.Vector3(london2.x, heightAt(london2), london2.y);
	const copenhagen = new THREE.Vector3(cph2.x, heightAt(cph2), cph2.y);

	const col = (c: string) => new THREE.Color(c);
	const uniforms = {
		uMask: { value: texture },
		uLandFill: { value: col(NIGHT.landFill) },
		uSeaFill: { value: col(NIGHT.seaFill) },
		uLandLine: { value: col(NIGHT.landLine) },
		uSeaLine: { value: col(NIGHT.seaLine) },
		uCoast: { value: col(NIGHT.coast) },
		uGlow: { value: col(NIGHT.glow) },
		uFillAlpha: { value: NIGHT.fillAlpha },
		uLineAlpha: { value: NIGHT.lineAlpha },
		uReveal: { value: 0 },
		uOrigin: { value: london2.clone() },
		uPointer: { value: new THREE.Vector2(999, 999) },
		uPointerOn: { value: 0 },
		uScan: { value: -20 },
		uBounds: { value: new THREE.Vector4(BOUNDS.lon0, BOUNDS.lon1, BOUNDS.lat0, BOUNDS.lat1) },
		uSize: { value: new THREE.Vector2(WIDTH, DEPTH) },
	};
	const material = new THREE.ShaderMaterial({
		vertexShader: reliefVertex,
		fragmentShader: reliefFragment,
		uniforms,
		transparent: true,
		depthWrite: true,
	});
	const relief = new THREE.Mesh(geometry, material);
	const root = new THREE.Group();
	root.add(relief);

	// Survey markers: a pulsing target on the ground and a beam of light above each city.
	const disposables: { dispose(): void }[] = [geometry, material, texture];
	const markers: NorthSea['markers'] = [];
	const beamMaterials: THREE.ShaderMaterial[] = [];
	const ringMaterials: THREE.ShaderMaterial[] = [];
	const addMarker = (at: THREE.Vector3, name: string, sub: string, beamH: number) => {
		const beamU = {
			uColor: { value: col(NIGHT.glow) },
			uOpacity: { value: 0 },
			uDraw: { value: 1 },
			uPulse: { value: 0 },
			uMode: { value: 0 },
		};
		const beamMat = new THREE.ShaderMaterial({
			vertexShader: beamVertex,
			fragmentShader: beamFragment,
			uniforms: beamU,
			transparent: true,
			depthWrite: false,
			blending: THREE.AdditiveBlending,
		});
		const beamGeo = new THREE.CylinderGeometry(0.012, 0.012, beamH, 8, 1, true);
		const beam = new THREE.Mesh(beamGeo, beamMat);
		beam.position.set(at.x, at.y + beamH / 2, at.z);
		root.add(beam);

		const ringU = {
			uColor: { value: col(NIGHT.glow) },
			uOpacity: { value: 0 },
			uTime: { value: 0 },
		};
		const ringMat = new THREE.ShaderMaterial({
			vertexShader: beamVertex,
			fragmentShader: ringFragment,
			uniforms: ringU,
			transparent: true,
			depthWrite: false,
			blending: THREE.AdditiveBlending,
		});
		const ringGeo = new THREE.PlaneGeometry(1.6, 1.6);
		const ring = new THREE.Mesh(ringGeo, ringMat);
		ring.rotation.x = -Math.PI / 2;
		ring.position.set(at.x, at.y + 0.02, at.z);
		root.add(ring);

		disposables.push(beamGeo, beamMat, ringGeo, ringMat);
		beamMaterials.push(beamMat);
		ringMaterials.push(ringMat);
		markers.push({
			name,
			sub,
			anchor: new THREE.Vector3(at.x, at.y + beamH, at.z),
			time: ringU.uTime,
			beamOpacity: beamU.uOpacity,
			ringOpacity: ringU.uOpacity,
		});
	};
	addMarker(london, 'London', '51.5072° N · 0.1276° W', 1.6);
	addMarker(copenhagen, 'København', '55.6761° N · 12.5683° E', 1.6);

	// One thread of light across the sea.
	const curve = new THREE.QuadraticBezierCurve3(
		london.clone().setY(london.y + 0.02),
		new THREE.Vector3((london.x + copenhagen.x) / 2, 4.2, (london.z + copenhagen.z) / 2 + 0.6),
		copenhagen.clone().setY(copenhagen.y + 0.02),
	);
	const arcU = {
		uColor: { value: col(NIGHT.glow) },
		uOpacity: { value: 1 },
		uDraw: { value: 0 },
		uPulse: { value: -1 },
		uMode: { value: 1 },
	};
	const arcMat = new THREE.ShaderMaterial({
		vertexShader: beamVertex,
		fragmentShader: beamFragment,
		uniforms: arcU,
		transparent: true,
		depthWrite: false,
		blending: THREE.AdditiveBlending,
	});
	const arcGeo = new THREE.TubeGeometry(curve, 240, 0.014, 6);
	root.add(new THREE.Mesh(arcGeo, arcMat));
	disposables.push(arcMat, arcGeo);

	const setPalette = (p: Palette, dark: boolean) => {
		uniforms.uLandFill.value.set(p.landFill);
		uniforms.uSeaFill.value.set(p.seaFill);
		uniforms.uLandLine.value.set(p.landLine);
		uniforms.uSeaLine.value.set(p.seaLine);
		uniforms.uCoast.value.set(p.coast);
		uniforms.uGlow.value.set(p.glow);
		uniforms.uFillAlpha.value = p.fillAlpha;
		uniforms.uLineAlpha.value = p.lineAlpha;
		// Additive light reads on a dark ground; on paper the same marks are drawn normally.
		const blending = dark ? THREE.AdditiveBlending : THREE.NormalBlending;
		for (const m of [...beamMaterials, ...ringMaterials, arcMat]) {
			m.uniforms.uColor.value.set(p.glow);
			m.blending = blending;
			m.needsUpdate = true;
		}
	};

	return {
		root,
		relief,
		uniforms,
		arc: { uniforms: arcU },
		markers,
		london,
		copenhagen,
		setPalette,
		dispose: () => disposables.forEach((d) => d.dispose()),
	};
}
