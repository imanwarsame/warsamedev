import { useEffect, useRef } from 'react';
import { Renderer, Camera, Transform, Geometry, Program, Mesh, Vec3 } from 'ogl';
import { buildCityscape, HALF_SPAN, RESTING_VIEW } from './cityscapeGeometry';
import { hasFinePointer } from '../../lib/capabilities';

export interface StructureSceneProps {
	/** Line colour as linear RGB, 0 to 1 */
	color: [number, number, number];
	/** Line brightness multiplier, higher on dark backgrounds */
	gain?: number;
	/** Returns hero scroll progress, 0 (top) to 1 (scrolled past) */
	getProgress?: () => number;
	/** Called once the first frame has rendered */
	onReady?: () => void;
	/** Called if WebGL cannot start, so the static drawing can stay */
	onError?: () => void;
	className?: string;
}

const vertex = /* glsl */ `
attribute vec3 position;
attribute float aOrder;
attribute float aWeight;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
uniform float uPointSize;
varying float vOrder;
varying float vWeight;
varying float vDepth;
void main() {
	vec4 mv = modelViewMatrix * vec4(position, 1.0);
	vDepth = -mv.z;
	vOrder = aOrder;
	vWeight = aWeight;
	gl_Position = projectionMatrix * mv;
	gl_PointSize = uPointSize * (16.0 / vDepth);
}
`;

const fragment = /* glsl */ `
precision highp float;
uniform vec3 uColor;
uniform float uReveal;
uniform float uOpacity;
uniform float uIsPoint;
uniform float uFogNear;
uniform float uFogFar;
varying float vOrder;
varying float vWeight;
varying float vDepth;
void main() {
	if (vOrder > uReveal) discard;
	if (uIsPoint > 0.5) {
		vec2 c = gl_PointCoord - 0.5;
		if (dot(c, c) > 0.25) discard;
	}
	float fog = clamp(1.0 - (vDepth - uFogNear) / (uFogFar - uFogNear), 0.5, 1.0);
	// A brief glow at the construction front, like a weld being made.
	float front = smoothstep(0.05, 0.0, uReveal - vOrder) * step(uReveal, 0.999);
	float alpha = min(1.0, uOpacity * vWeight * fog + front * 0.55);
	gl_FragColor = vec4(mix(uColor, vec3(1.0), front * 0.35), alpha);
}
`;

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * The hero's signature moment: London and Copenhagen as one wireframe site model that
 * constructs itself, then turns gently towards the cursor and with scroll. Loaded lazily and only
 * on capable devices; see Structure.tsx for the gatekeeping.
 */
export default function StructureScene({
	color,
	gain = 1,
	getProgress,
	onReady,
	onError,
	className,
}: StructureSceneProps) {
	const containerRef = useRef<HTMLDivElement>(null);
	const colorRef = useRef(color);
	colorRef.current = color;
	const gainRef = useRef(gain);
	gainRef.current = gain;
	const progressRef = useRef(getProgress);
	progressRef.current = getProgress;

	useEffect(() => {
		const container = containerRef.current;
		if (!container) return;

		let renderer: Renderer;
		try {
			renderer = new Renderer({
				alpha: true,
				antialias: true,
				// GL lines are one device pixel wide: a modest ratio keeps them visible on retina screens.
				dpr: Math.min(window.devicePixelRatio || 1, hasFinePointer() ? 1.25 : 1),
			});
		} catch {
			onError?.();
			return;
		}
		const gl = renderer.gl;
		// ogl does not throw when the context is refused; it returns no context.
		if (!gl) {
			onError?.();
			return;
		}
		gl.clearColor(0, 0, 0, 0);
		container.appendChild(gl.canvas);

		const camera = new Camera(gl, { fov: RESTING_VIEW.fovDeg, near: 0.1, far: 100 });
		const scene = new Transform();
		const model = new Transform();
		model.setParent(scene);

		const { segments, nodes, labels } = buildCityscape();
		const linePos = new Float32Array(segments.length * 6);
		const lineOrder = new Float32Array(segments.length * 2);
		const lineWeight = new Float32Array(segments.length * 2);
		segments.forEach((s, i) => {
			linePos.set([...s.a, ...s.b], i * 6);
			lineOrder.set([s.orderA, s.orderB], i * 2);
			lineWeight.set([s.weight, s.weight], i * 2);
		});
		const pointPos = new Float32Array(nodes.length * 3);
		const pointOrder = new Float32Array(nodes.length);
		const pointWeight = new Float32Array(nodes.length).fill(1);
		nodes.forEach((n, i) => {
			pointPos.set(n.p, i * 3);
			pointOrder[i] = n.order;
		});

		const uniforms = {
			uColor: { value: new Float32Array(colorRef.current) },
			uReveal: { value: 0 },
			uOpacity: { value: 1.0 },
			uIsPoint: { value: 0 },
			uPointSize: { value: 4 * renderer.dpr },
			uFogNear: { value: 12 },
			uFogFar: { value: 24 },
		};

		const makeProgram = (isPoint: boolean) =>
			new Program(gl, {
				vertex,
				fragment,
				uniforms: { ...uniforms, uIsPoint: { value: isPoint ? 1 : 0 } },
				transparent: true,
				depthTest: false,
				depthWrite: false,
			});

		const lineProgram = makeProgram(false);
		const pointProgram = makeProgram(true);

		new Mesh(gl, {
			mode: gl.LINES,
			geometry: new Geometry(gl, {
				position: { size: 3, data: linePos },
				aOrder: { size: 1, data: lineOrder },
				aWeight: { size: 1, data: lineWeight },
			}),
			program: lineProgram,
		}).setParent(model);

		new Mesh(gl, {
			mode: gl.POINTS,
			geometry: new Geometry(gl, {
				position: { size: 3, data: pointPos },
				aOrder: { size: 1, data: pointOrder },
				aWeight: { size: 1, data: pointWeight },
			}),
			program: pointProgram,
		}).setParent(model);

		let distance = RESTING_VIEW.distance;
		const resize = () => {
			const { width, height } = container.getBoundingClientRect();
			if (!width || !height) return;
			renderer.setSize(width, height);
			const aspect = width / height;
			camera.perspective({ aspect });
			// Keep the whole model in frame on narrow (portrait) screens.
			const fit = HALF_SPAN / (Math.tan((RESTING_VIEW.fovDeg * Math.PI) / 180 / 2) * aspect);
			distance = Math.min(34, Math.max(RESTING_VIEW.distance, fit));
			for (const p of [lineProgram, pointProgram]) {
				p.uniforms.uFogNear.value = distance - 4;
				p.uniforms.uFogFar.value = distance + 6;
			}
		};
		const resizeObserver = new ResizeObserver(resize);
		resizeObserver.observe(container);
		resize();

		// HTML labels, pinned to points in the model and moved with it each frame.
		const labelLayer = document.createElement('div');
		labelLayer.className = 'structure__labels';
		const labelEls = labels.map((l) => {
			const el = document.createElement('div');
			el.className = `structure__label${l.above ? ' structure__label--above' : ''}`;
			const title = document.createElement('span');
			title.className = 'structure__label-title';
			title.textContent = l.title;
			el.appendChild(title);
			if (l.sub) {
				const sub = document.createElement('span');
				sub.className = 'structure__label-sub';
				sub.textContent = l.sub;
				el.appendChild(sub);
			}
			labelLayer.appendChild(el);
			return el;
		});
		container.appendChild(labelLayer);
		const v = new Vec3();
		const placeLabels = (reveal: number) => {
			const { width, height } = gl.canvas.getBoundingClientRect();
			const fade = Math.min(1, Math.max(0, (reveal - 0.86) / 0.12));
			labels.forEach((l, i) => {
				v.set(l.p[0], l.p[1], l.p[2]).applyMatrix4(model.worldMatrix);
				camera.project(v);
				const x = (v.x * 0.5 + 0.5) * width;
				const y = (0.5 - v.y * 0.5) * height;
				const el = labelEls[i];
				el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
				el.style.opacity = fade.toFixed(3);
			});
		};

		// Pointer, eased. Listen on window: the canvas sits behind the hero text.
		const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
		const onPointerMove = (e: PointerEvent) => {
			if (e.pointerType !== 'mouse') return;
			pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
			pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
		};
		window.addEventListener('pointermove', onPointerMove, { passive: true });

		// Only animate while visible on screen and while the tab is in the foreground.
		let visible = true;
		const io = new IntersectionObserver(([entry]) => {
			visible = entry.isIntersecting;
			if (visible) start();
		});
		io.observe(container);
		const onVisibility = () => {
			if (!document.hidden) start();
		};
		document.addEventListener('visibilitychange', onVisibility);

		let raf = 0;
		let revealStart = -1;
		let ready = false;
		let scroll = 0;

		const frame = (now: number) => {
			raf = 0;
			if (!visible || document.hidden) return;
			if (revealStart < 0) revealStart = now + 250;

			const reveal = easeOutCubic(Math.min(1, Math.max(0, (now - revealStart) / 3800)));
			pointer.x = lerp(pointer.x, pointer.tx, 0.05);
			pointer.y = lerp(pointer.y, pointer.ty, 0.05);
			scroll = lerp(scroll, progressRef.current?.() ?? 0, 0.12);
			const sway = Math.sin(now * 0.00025) * 0.04;

			model.rotation.y = RESTING_VIEW.rotY + pointer.x * 0.28 + scroll * 0.55 + sway;
			model.rotation.x = RESTING_VIEW.rotX + pointer.y * 0.08 - scroll * 0.06;

			const [tx, ty, tz] = RESTING_VIEW.target;
			camera.position.set(tx, ty + 0.4 + scroll * 0.6, tz + distance - scroll * 2);
			camera.lookAt([tx, ty + scroll * 0.4, tz]);

			const c = colorRef.current;
			for (const p of [lineProgram, pointProgram]) {
				p.uniforms.uReveal.value = reveal;
				p.uniforms.uOpacity.value = gainRef.current;
				const col = p.uniforms.uColor.value as Float32Array;
				col[0] = c[0];
				col[1] = c[1];
				col[2] = c[2];
			}

			renderer.render({ scene, camera });
			placeLabels(reveal);
			if (!ready) {
				ready = true;
				onReady?.();
			}
			raf = requestAnimationFrame(frame);
		};

		function start() {
			if (!raf) raf = requestAnimationFrame(frame);
		}
		start();

		return () => {
			cancelAnimationFrame(raf);
			raf = 0;
			resizeObserver.disconnect();
			io.disconnect();
			window.removeEventListener('pointermove', onPointerMove);
			document.removeEventListener('visibilitychange', onVisibility);
			gl.canvas.remove();
			labelLayer.remove();
			gl.getExtension('WEBGL_lose_context')?.loseContext();
		};
		// Mount once: colour and scroll are read through refs, so the GL context is never rebuilt.
	}, []);

	return <div ref={containerRef} className={className} />;
}
