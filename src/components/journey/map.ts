import * as THREE from 'three';
import { BOUNDS, LAT_REF, MAP_D, MAP_W } from './geo';

/**
 * The ground: a flat, illustrated chart with a faint graticule.
 *
 * By day it is engraved paper: faint contours, hatched towns, water-lines echoing the
 * coast and an inked coastline. By night it is a chart under glass: a glowing coast, a sea
 * that deepens offshore and towns picked out as warm city lights.
 *
 * The coast is drawn from a signed distance field built here from the land mask, so it
 * stays crisp however close the camera comes.
 */

export interface MapPalette {
	land: string;
	sea: string;
	ink: string;
	water: string;
	town: string;
	contour: string;
	grid: string;
	/** City lights (night only) */
	lights: string;
	night: boolean;
}

export const DAY_MAP: MapPalette = {
	land: '#f6f2ea',
	sea: '#e4e6f3',
	ink: '#1f1c36',
	water: '#6a6fc4',
	town: '#7a5b4a',
	contour: '#b9ab92',
	grid: '#8c88b8',
	lights: '#000000',
	night: false,
};

export const NIGHT_MAP: MapPalette = {
	land: '#0e1730',
	sea: '#060b1b',
	ink: '#7dc4ff',
	water: '#2f6fb8',
	town: '#1b2747',
	contour: '#1a2747',
	grid: '#3a5a9a',
	lights: '#ffb45c',
	night: true,
};

/** Chamfer distance in cells from each cell where `inside` holds to the nearest where it does not. */
function chamfer(inside: Uint8Array, w: number, h: number) {
	const d = new Float32Array(w * h);
	for (let i = 0; i < d.length; i++) d[i] = inside[i] ? 1e6 : 0;
	const D = Math.SQRT2;
	for (let y = 0; y < h; y++) {
		for (let x = 0; x < w; x++) {
			const i = y * w + x;
			if (!d[i]) continue;
			let v = d[i];
			if (x > 0) v = Math.min(v, d[i - 1] + 1);
			if (y > 0) {
				v = Math.min(v, d[i - w] + 1);
				if (x > 0) v = Math.min(v, d[i - w - 1] + D);
				if (x < w - 1) v = Math.min(v, d[i - w + 1] + D);
			}
			d[i] = v;
		}
	}
	for (let y = h - 1; y >= 0; y--) {
		for (let x = w - 1; x >= 0; x--) {
			const i = y * w + x;
			if (!d[i]) continue;
			let v = d[i];
			if (x < w - 1) v = Math.min(v, d[i + 1] + 1);
			if (y < h - 1) {
				v = Math.min(v, d[i + w] + 1);
				if (x < w - 1) v = Math.min(v, d[i + w + 1] + D);
				if (x > 0) v = Math.min(v, d[i + w - 1] + D);
			}
			d[i] = v;
		}
	}
	return d;
}

/** One pass of a 3x3 box blur, to take the corners off the chamfer distance. */
function soften(src: Float32Array, w: number, h: number) {
	const out = new Float32Array(src.length);
	for (let y = 0; y < h; y++) {
		for (let x = 0; x < w; x++) {
			let s = 0;
			for (let j = -1; j <= 1; j++) {
				const yy = Math.min(h - 1, Math.max(0, y + j));
				for (let i = -1; i <= 1; i++) s += src[yy * w + Math.min(w - 1, Math.max(0, x + i))];
			}
			out[y * w + x] = s / 9;
		}
	}
	return out;
}

/** A wide, soft blur (three box passes, each separable) for the glow around towns. */
function haloBlur(src: Float32Array, w: number, h: number, r: number) {
	let a: Float32Array = src;
	let b: Float32Array = new Float32Array(src.length);
	for (let pass = 0; pass < 3; pass++) {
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

/**
 * Load the land/urban image and turn it into a half-float texture:
 * R signed distance to the coast, G town, B a soft halo around towns.
 */
async function loadField(url: string, maxWidth: number) {
	const img = new Image();
	img.src = url;
	await img.decode();
	const w = Math.min(maxWidth, img.naturalWidth);
	const h = Math.round((img.naturalHeight * w) / img.naturalWidth);
	const canvas = document.createElement('canvas');
	canvas.width = w;
	canvas.height = h;
	const ctx = canvas.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D;
	ctx.drawImage(img, 0, 0, w, h);
	const px = ctx.getImageData(0, 0, w, h).data;

	const n = w * h;
	const mask = new Float32Array(n);
	const land = new Uint8Array(n);
	const sea = new Uint8Array(n);
	for (let i = 0; i < n; i++) {
		mask[i] = px[i * 4] / 255;
		land[i] = mask[i] >= 0.5 ? 1 : 0;
		sea[i] = 1 - land[i];
	}
	const inland = chamfer(land, w, h);
	const offshore = chamfer(sea, w, h);
	const cell = MAP_W / w;
	const sd = new Float32Array(n);
	for (let i = 0; i < n; i++) {
		const coarse = land[i] ? inland[i] - 0.5 : 0.5 - offshore[i];
		// Within a cell of the coast, the antialiased mask places the shore more precisely.
		const fine = mask[i] - 0.5;
		const t = Math.min(1, Math.max(0, Math.abs(coarse) - 0.5));
		sd[i] = fine + (coarse - fine) * t;
	}
	const smooth = soften(sd, w, h);
	const town = new Float32Array(n);
	for (let i = 0; i < n; i++) town[i] = px[i * 4 + 1] / 255;
	const halo = haloBlur(town, w, h, Math.max(2, Math.round(w / 400)));

	const data = new Uint16Array(n * 4);
	for (let i = 0; i < n; i++) {
		// The image's first row is the north edge; textures start at the south.
		const y = Math.floor(i / w);
		const x = i - y * w;
		const o = ((h - 1 - y) * w + x) * 4;
		data[o] = THREE.DataUtils.toHalfFloat(smooth[i] * cell);
		data[o + 1] = THREE.DataUtils.toHalfFloat(town[i]);
		data[o + 2] = THREE.DataUtils.toHalfFloat(Math.min(1, halo[i] * 2.2));
		data[o + 3] = THREE.DataUtils.toHalfFloat(1);
	}
	const texture = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.HalfFloatType);
	texture.minFilter = THREE.LinearFilter;
	texture.magFilter = THREE.LinearFilter;
	texture.generateMipmaps = false;
	texture.needsUpdate = true;
	return texture;
}

const vertex = /* glsl */ `
varying vec3 vWorld;
varying vec2 vUv;
void main() {
	vUv = uv;
	vec4 world = modelMatrix * vec4(position, 1.0);
	vWorld = world.xyz;
	gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const fragment = /* glsl */ `
uniform sampler2D uField;
uniform vec3 uLand;
uniform vec3 uSea;
uniform vec3 uInk;
uniform vec3 uWater;
uniform vec3 uTown;
uniform vec3 uContour;
uniform vec3 uGrid;
uniform vec3 uLights;
uniform float uNight;
uniform vec3 uCamera;
uniform float uFogNear;
uniform float uFogFar;
uniform float uReveal;
varying vec3 vWorld;
varying vec2 vUv;

// 2D simplex noise (Ashima Arts, MIT)
vec3 permute(vec3 x) { return mod(((x * 34.0) + 1.0) * x, 289.0); }
float snoise(vec2 v) {
	const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
	vec2 i = floor(v + dot(v, C.yy));
	vec2 x0 = v - i + dot(i, C.xx);
	vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
	vec4 x12 = x0.xyxy + C.xxzz;
	x12.xy -= i1;
	i = mod(i, 289.0);
	vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
	vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
	m = m * m;
	m = m * m;
	vec3 x = 2.0 * fract(p * C.www) - 1.0;
	vec3 h = abs(x) - 0.5;
	vec3 ox = floor(x + 0.5);
	vec3 a0 = x - ox;
	m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
	vec3 g;
	g.x = a0.x * x0.x + h.x * x0.y;
	g.yz = a0.yz * x12.xz + h.yz * x12.yw;
	return 130.0 * dot(m, g);
}

float fbm(vec2 p) {
	float s = 0.0;
	float a = 0.5;
	for (int i = 0; i < 4; i++) {
		s += a * snoise(p);
		p *= 2.03;
		a *= 0.5;
	}
	return s * 0.5 + 0.5;
}

float hash(vec2 p) {
	return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

// Points of light on a jittered grid. Each size of grid shows only while its points read as
// points: smaller ones would shimmer, larger ones would look like discs.
float cityLights(vec2 cell) {
	vec2 id = floor(cell);
	float lit = step(0.45, hash(id));
	float r = length(fract(cell) - 0.5 - (vec2(hash(id + 3.1), hash(id + 7.7)) - 0.5) * 0.4);
	float cw = max(fwidth(cell.x), 1e-4);
	float dot = 1.0 - smoothstep(0.15 - cw, 0.15 + cw, r);
	// Only while the points are between about a pixel and a few pixels across.
	float visible = (1.0 - smoothstep(0.2, 0.5, cw)) * smoothstep(0.03, 0.08, cw);
	return dot * lit * (0.55 + 0.45 * hash(id + 1.3)) * visible;
}

float isoline(float v, float width) {
	float f = abs(fract(v - 0.5) - 0.5);
	float w = max(fwidth(v) * width, 1e-4);
	return 1.0 - smoothstep(0.0, w, f);
}

void main() {
	vec3 field = texture2D(uField, vUv).rgb;
	float sd = field.r;
	float aa = max(fwidth(sd), 1e-4);
	float land = smoothstep(-aa, aa, sd);
	float off = max(-sd, 0.0);

	// Land: gentle relief as a few faint contours, rising away from the coast.
	float relief = fbm(vWorld.xz * 0.42) * smoothstep(0.0, 1.4, sd);
	float contour = isoline(relief / 0.11 + 0.5, 0.8) * 0.4;

	// Towns. By day: fine diagonal hatching, as on an engraved sheet; where its lines get too
	// close to read it becomes a tint.
	float town = smoothstep(0.35, 0.65, field.g);
	float hv = (vWorld.x - vWorld.z) / 0.028;
	float fine = smoothstep(0.25, 0.6, fwidth(hv));
	float hatch = mix(isoline(hv, 0.8), 0.1, fine) * town;

	// By night: scattered points of light over each town, inside a faint warm glow. Two sizes
	// of grid, so the lights stay points both close up and from far away.
	float lights = (cityLights(vWorld.xz * 20.0) + cityLights(vWorld.xz * 4.0) * 0.8) * town;

	// Sea: water-lines following the coast, closer together near the shore and fading out.
	float ripple = isoline(sqrt(off) / 0.09, 0.9) * exp(-off / 0.9) * step(0.015, off);
	float coast = 1.0 - smoothstep(0.0, aa * 1.4, abs(sd));

	// Graticule: a line every degree of latitude and longitude.
	float lon = vWorld.x / (LON_SCALE) + LON_C;
	float lat = -vWorld.z / 4.0 + LAT_C;
	float grid = max(isoline(lon, 0.7), isoline(lat, 0.7));

	vec3 sea = mix(uSea, uSea * (1.0 - 0.45 * uNight), smoothstep(0.0, 1.6, off));
	vec3 col = mix(sea, uLand * (1.0 - relief * 0.05), land);
	col = mix(col, uGrid, grid * mix(0.16, 0.22, uNight));
	col = mix(col, uContour, contour * land);
	col = mix(col, uTown, hatch * 0.32 * land * (1.0 - uNight));
	col = mix(col, uTown, town * 0.35 * land * uNight);
	col = mix(col, uWater, ripple * mix(0.5, 0.35, uNight) * (1.0 - land));
	col = mix(col, uInk, coast * mix(0.85, 0.9, uNight));

	// Night light: the coast glows a little into the sea, and the towns shine.
	col += uInk * exp(-off / 0.035) * (1.0 - land) * 0.22 * uNight;
	col += uLights * (field.b * field.b * 0.06 + lights) * land * uNight;

	// Only what is near the camera is drawn; the rest of the journey waits in the haze.
	float dist = length(vWorld - uCamera);
	float haze = 1.0 - smoothstep(uFogNear, uFogFar, dist);
	vec2 e = smoothstep(vec2(0.0), vec2(0.06), vUv) * smoothstep(vec2(0.0), vec2(0.06), 1.0 - vUv);
	gl_FragColor = vec4(col, haze * e.x * e.y * uReveal);
	#include <colorspace_fragment>
}
`;

export interface ChartMap {
	mesh: THREE.Mesh;
	uniforms: {
		uCamera: { value: THREE.Vector3 };
		uFogNear: { value: number };
		uFogFar: { value: number };
		uReveal: { value: number };
	};
	setPalette(p: MapPalette): void;
	dispose(): void;
}

export async function buildMap(url: string, detail: 'high' | 'low'): Promise<ChartMap> {
	const field = await loadField(url, detail === 'high' ? 2048 : 1280);
	const c = (hex: string) => new THREE.Color(hex);
	const uniforms = {
		uField: { value: field },
		uLand: { value: c(DAY_MAP.land) },
		uSea: { value: c(DAY_MAP.sea) },
		uInk: { value: c(DAY_MAP.ink) },
		uWater: { value: c(DAY_MAP.water) },
		uTown: { value: c(DAY_MAP.town) },
		uContour: { value: c(DAY_MAP.contour) },
		uGrid: { value: c(DAY_MAP.grid) },
		uLights: { value: c(DAY_MAP.lights) },
		uNight: { value: 0 },
		uCamera: { value: new THREE.Vector3() },
		uFogNear: { value: 4 },
		uFogFar: { value: 12 },
		uReveal: { value: 0 },
	};
	const geometry = new THREE.PlaneGeometry(MAP_W, MAP_D);
	geometry.rotateX(-Math.PI / 2);
	const material = new THREE.ShaderMaterial({
		vertexShader: vertex,
		fragmentShader: fragment,
		defines: {
			LON_SCALE: (Math.cos((LAT_REF * Math.PI) / 180) * 4).toFixed(6),
			LON_C: ((BOUNDS.lon0 + BOUNDS.lon1) / 2).toFixed(6),
			LAT_C: ((BOUNDS.lat0 + BOUNDS.lat1) / 2).toFixed(6),
		},
		uniforms,
		transparent: true,
		depthWrite: false,
	});
	const mesh = new THREE.Mesh(geometry, material);
	mesh.renderOrder = -1;
	return {
		mesh,
		uniforms,
		setPalette: (p) => {
			uniforms.uLand.value.set(p.land);
			uniforms.uSea.value.set(p.sea);
			uniforms.uInk.value.set(p.ink);
			uniforms.uWater.value.set(p.water);
			uniforms.uTown.value.set(p.town);
			uniforms.uContour.value.set(p.contour);
			uniforms.uGrid.value.set(p.grid);
			uniforms.uLights.value.set(p.lights);
			uniforms.uNight.value = p.night ? 1 : 0;
		},
		dispose: () => {
			field.dispose();
			geometry.dispose();
			material.dispose();
		},
	};
}
