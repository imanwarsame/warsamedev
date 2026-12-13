import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import maskUrl from '../../assets/north-sea-mask.png';
import { buildNorthSea, DAY, NIGHT, type NorthSea } from './northSea';
import { hasFinePointer } from '../../lib/capabilities';

export interface StructureSceneProps {
	/** Night palette: luminous contours on a dark ground */
	dark: boolean;
	/** Play the reveal and the idle motion; when false the finished relief is drawn still */
	animate?: boolean;
	/** Returns hero scroll progress, 0 (top) to 1 (scrolled past) */
	getProgress?: () => number;
	/** Called once the first frame has rendered */
	onReady?: () => void;
	/** Called if WebGL cannot start, so the still image can stay */
	onError?: () => void;
	className?: string;
}

const FOV = 32;

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

/**
 * The hero: a survey relief of the North Sea, from the Thames estuary to the Øresund,
 * drawn in contour lines. The survey spreads out from London, a thread of light crosses
 * to Copenhagen, and the camera drifts towards it as you scroll. A slow light sweeps the
 * ground and the cursor lights what it passes over.
 */
export default function StructureScene({
	dark,
	animate = true,
	getProgress,
	onReady,
	onError,
	className,
}: StructureSceneProps) {
	const containerRef = useRef<HTMLDivElement>(null);
	const progressRef = useRef(getProgress);
	progressRef.current = getProgress;
	const darkRef = useRef(dark);
	darkRef.current = dark;
	const themeRef = useRef<(dark: boolean) => void>();

	useEffect(() => {
		themeRef.current?.(dark);
	}, [dark]);

	useEffect(() => {
		const container = containerRef.current;
		if (!container) return;
		let disposed = false;
		let cleanup = () => {};

		let renderer: THREE.WebGLRenderer;
		try {
			renderer = new THREE.WebGLRenderer({
				antialias: true,
				alpha: true,
				powerPreference: 'high-performance',
			});
		} catch {
			onError?.();
			return;
		}
		const fine = hasFinePointer();
		renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, fine ? 2 : 1.75));
		renderer.setClearColor(0x000000, 0);
		renderer.outputColorSpace = THREE.SRGBColorSpace;
		container.appendChild(renderer.domElement);

		const scene = new THREE.Scene();
		const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);

		const labelLayer = document.createElement('div');
		labelLayer.className = 'structure__labels';
		container.appendChild(labelLayer);

		buildNorthSea(maskUrl, fine && window.innerWidth > 900 ? 'high' : 'low')
			.then((sea) => {
				if (disposed) {
					sea.dispose();
					return;
				}
				cleanup = run(sea);
			})
			.catch(() => onError?.());

		const run = (sea: NorthSea) => {
			scene.add(sea.root);

			const labels = sea.markers.map((m) => {
				const el = document.createElement('div');
				el.className = 'structure__label';
				el.innerHTML =
					'<span class="structure__label-title"></span><span class="structure__label-sub"></span>';
				(el.children[0] as HTMLElement).textContent = m.name;
				(el.children[1] as HTMLElement).textContent = m.sub;
				labelLayer.appendChild(el);
				return el;
			});

			const applyTheme = (isDark: boolean) => {
				sea.setPalette(isDark ? NIGHT : DAY, isDark);
				invalidate();
			};

			// Frame the basin: on wide screens it opens to the right of the text, on tall ones below it.
			const mid = new THREE.Vector3().addVectors(sea.london, sea.copenhagen).multiplyScalar(0.5);
			let distance = 16;
			let wide = true;
			let size = { width: 1, height: 1 };
			const resize = () => {
				const { width, height } = container.getBoundingClientRect();
				if (!width || !height) return;
				size = { width, height };
				renderer.setSize(width, height, false);
				const aspect = width / height;
				camera.aspect = aspect;
				wide = aspect > 1.05;
				const span = 13.5;
				const halfTan = Math.tan((FOV * Math.PI) / 360);
				distance = Math.min(80, Math.max(12, span / (2 * halfTan * aspect * (wide ? 0.6 : 0.72))));
				if (wide) camera.setViewOffset(width, height, -width * 0.2, -height * 0.05, width, height);
				else camera.setViewOffset(width, height, 0, -height * 0.12, width, height);
				camera.updateProjectionMatrix();
				invalidate();
			};

			// Pointer: eased parallax for the camera, and a light that follows it across the ground.
			const pointer = { x: 0, y: 0, tx: 0, ty: 0, on: 0, ton: 0 };
			const ndc = new THREE.Vector2();
			const ray = new THREE.Raycaster();
			const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
			const hit = new THREE.Vector3();
			let lastEvent: PointerEvent | null = null;
			const onPointerMove = (e: PointerEvent) => {
				if (e.pointerType !== 'mouse') return;
				pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
				pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
				pointer.ton = 1;
				lastEvent = e;
				if (!animate) invalidate();
			};
			const onPointerLeave = () => {
				pointer.ton = 0;
			};
			window.addEventListener('pointermove', onPointerMove, { passive: true });
			document.documentElement.addEventListener('pointerleave', onPointerLeave);

			let visible = true;
			const io = new IntersectionObserver(([entry]) => {
				visible = entry.isIntersecting;
				if (visible) invalidate();
			});
			io.observe(container);
			const onVisibility = () => {
				if (!document.hidden) invalidate();
			};
			document.addEventListener('visibilitychange', onVisibility);

			let raf = 0;
			let start = -1;
			let ready = false;
			let scroll = 0;
			const target = new THREE.Vector3();
			const projected = new THREE.Vector3();

			const render = (now: number) => {
				if (start < 0) start = now;
				const t = animate ? (now - start) / 1000 : 1e4;

				// The survey spreads out from London; then the thread crosses to Copenhagen.
				const reveal = animate ? easeInOut(clamp01(t / 4.2)) : 1;
				sea.uniforms.uReveal.value = reveal * 24;
				const draw = animate ? easeInOut(clamp01((t - 2.4) / 2.2)) : 1;
				sea.arc.uniforms.uDraw.value = draw;
				sea.arc.uniforms.uPulse.value = animate && t > 4.6 ? ((t - 4.6) % 5) / 3.5 : -1;
				const scanPeriod = 11;
				sea.uniforms.uScan.value =
					animate && t > 4 ? (((t - 4) % scanPeriod) / scanPeriod) * 30 - 15 : -40;
				sea.markers.forEach((m, i) => {
					const on = clamp01((i === 0 ? t - 0.2 : t - 4.2) / 0.8);
					m.beamOpacity.value = easeOutCubic(on) * (darkRef.current ? 0.9 : 0.75);
					m.ringOpacity.value = easeOutCubic(on);
					m.time.value = animate ? t + i * 1.3 : 0.3;
				});

				pointer.x = lerp(pointer.x, pointer.tx, 0.05);
				pointer.y = lerp(pointer.y, pointer.ty, 0.05);
				pointer.on = lerp(pointer.on, pointer.ton, 0.06);
				scroll = lerp(scroll, progressRef.current?.() ?? 0, 0.1);

				// Camera: a low oblique view from the south-west, easing in, drifting, and travelling
				// towards Copenhagen as the page scrolls.
				const intro = animate ? easeOutCubic(clamp01(t / 5)) : 1;
				const drift = animate ? Math.sin(t * 0.08) * 0.05 : 0;
				const az = -0.18 + drift + pointer.x * 0.07 + scroll * 0.35 - (1 - intro) * 0.25;
				const el = 0.5 - pointer.y * 0.035 - scroll * 0.2 + (1 - intro) * 0.35;
				const d = distance * (1 + (1 - intro) * 0.25 - scroll * 0.3);
				target.copy(mid).lerp(sea.copenhagen, scroll * 0.55);
				target.y = 0;
				camera.position.set(
					target.x + d * Math.sin(az) * Math.cos(el),
					target.y + d * Math.sin(el),
					target.z + d * Math.cos(az) * Math.cos(el),
				);
				camera.lookAt(target);
				camera.updateMatrixWorld();

				if (lastEvent) {
					const rect = renderer.domElement.getBoundingClientRect();
					ndc.set(
						((lastEvent.clientX - rect.left) / rect.width) * 2 - 1,
						-((lastEvent.clientY - rect.top) / rect.height) * 2 + 1,
					);
					ray.setFromCamera(ndc, camera);
					if (ray.ray.intersectPlane(ground, hit)) sea.uniforms.uPointer.value.set(hit.x, hit.z);
				}
				sea.uniforms.uPointerOn.value = pointer.on;

				renderer.render(scene, camera);

				sea.markers.forEach((m, i) => {
					projected.copy(m.anchor).project(camera);
					const x = (projected.x * 0.5 + 0.5) * size.width;
					const y = (0.5 - projected.y * 0.5) * size.height;
					labels[i].style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
					labels[i].style.opacity = m.ringOpacity.value.toFixed(3);
				});

				if (!ready) {
					ready = true;
					onReady?.();
				}
			};

			const frame = (now: number) => {
				raf = 0;
				if (!visible || document.hidden) return;
				render(now);
				const settling =
					Math.abs(pointer.tx - pointer.x) +
						Math.abs(pointer.ty - pointer.y) +
						Math.abs(pointer.ton - pointer.on) >
					0.002;
				if (animate || settling) raf = requestAnimationFrame(frame);
			};

			function invalidate() {
				if (!raf) raf = requestAnimationFrame(frame);
			}

			themeRef.current = applyTheme;
			applyTheme(darkRef.current);
			const resizeObserver = new ResizeObserver(resize);
			resizeObserver.observe(container);
			resize();

			if (import.meta.env.DEV) {
				// Used to refresh the still images in public/hero for browsers without WebGL.
				(window as unknown as { __captureHero?: () => string }).__captureHero = () => {
					render(performance.now());
					return renderer.domElement.toDataURL('image/webp', 0.9);
				};
			}

			return () => {
				cancelAnimationFrame(raf);
				raf = 0;
				themeRef.current = undefined;
				resizeObserver.disconnect();
				io.disconnect();
				window.removeEventListener('pointermove', onPointerMove);
				document.documentElement.removeEventListener('pointerleave', onPointerLeave);
				document.removeEventListener('visibilitychange', onVisibility);
				sea.dispose();
			};
		};

		return () => {
			disposed = true;
			cleanup();
			labelLayer.remove();
			renderer.dispose();
			renderer.domElement.remove();
			renderer.forceContextLoss();
		};
		// Mount once: theme and scroll are read through refs, so the GL context is never rebuilt.
	}, []);

	return <div ref={containerRef} className={className} />;
}
