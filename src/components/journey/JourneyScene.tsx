import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import mapUrl from '../../assets/journey-map.webp';
import { STOPS } from './geo';
import { buildMap, DAY_MAP, NIGHT_MAP, type ChartMap } from './map';
import {
	buildCreatures,
	DAY_CREATURES,
	NIGHT_CREATURES,
	SERPENT_AT,
	type Creatures,
} from './creatures';
import { buildJourney, DAY_JOURNEY, NIGHT_JOURNEY, type Journey } from './route';
import { hasFinePointer } from '../../lib/capabilities';

export interface JourneySceneProps {
	dark: boolean;
	/** Play the journey; when false the finished route is shown still, at Copenhagen */
	animate?: boolean;
	/** Hero scroll progress, 0 (top) to 1 (scrolled past) */
	getProgress?: () => number;
	onReady?: () => void;
	onError?: () => void;
	className?: string;
}

const FOV = 34;
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const smooth = (t: number) => t * t * (3 - 2 * t);

/** Timeline, in seconds. */
const LEG1 = [1.4, 4.9];
const LEG2 = [5.5, 11.5];

/**
 * The hero: a pen draws the route from West London down to Southampton, then lifts over the
 * sea to Copenhagen, and the camera travels with it, so the journey unfolds rather than
 * being shown all at once. The hero holds still while you scroll through it, and the camera
 * pulls back to reveal the whole route; scrolling early also hurries the pen along.
 */
export default function JourneyScene({
	dark,
	animate = true,
	getProgress,
	onReady,
	onError,
	className,
}: JourneySceneProps) {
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
		let stop = () => {};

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
		renderer.localClippingEnabled = true;
		container.appendChild(renderer.domElement);

		const labelLayer = document.createElement('div');
		labelLayer.className = 'journey__labels';
		container.appendChild(labelLayer);

		const detail = fine && window.innerWidth > 900 ? 'high' : 'low';
		buildMap(mapUrl, detail)
			.then((map) => {
				if (disposed) return map.dispose();
				stop = run(map, buildJourney(), buildCreatures());
			})
			.catch(() => onError?.());

		const run = (map: ChartMap, journey: Journey, creatures: Creatures) => {
			const scene = new THREE.Scene();
			scene.fog = new THREE.Fog(0xffffff, 4, 12);
			scene.add(map.mesh, journey.group, creatures.group);
			const camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 200);

			const labels = STOPS.map((s, i) => {
				const el = document.createElement('div');
				el.className = 'journey__label';
				const num = document.createElement('span');
				num.className = 'journey__label-num';
				num.textContent = String(i + 1).padStart(2, '0');
				const name = document.createElement('span');
				name.className = 'journey__label-name';
				name.textContent = s.name;
				const note = document.createElement('span');
				note.className = 'journey__label-note';
				note.textContent = s.note;
				const coords = document.createElement('span');
				coords.className = 'journey__label-coords';
				coords.textContent = s.coords;
				el.append(num, name, note, coords);
				labelLayer.appendChild(el);
				return el;
			});

			// The old chartmakers' warning, set in the sea beside the serpent.
			const legend = document.createElement('div');
			legend.className = 'journey__legend';
			legend.textContent = 'Hic sunt dracones';
			labelLayer.appendChild(legend);
			const legendAt = SERPENT_AT.clone().add(new THREE.Vector3(-0.3, 0, 0.7));

			const applyTheme = (isDark: boolean) => {
				map.setPalette(isDark ? NIGHT_MAP : DAY_MAP);
				journey.setPalette(isDark ? NIGHT_JOURNEY : DAY_JOURNEY, isDark);
				creatures.setPalette(isDark ? NIGHT_CREATURES : DAY_CREATURES);
				const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
				(scene.fog as THREE.Fog).color.set(bg || (isDark ? '#070d1f' : '#f4f3fb'));
				invalidate();
			};

			let size = { width: 1, height: 1 };
			let wide = true;
			const resize = () => {
				const { width, height } = container.getBoundingClientRect();
				if (!width || !height) return;
				size = { width, height };
				renderer.setSize(width, height, false);
				journey.setResolution(width, height);
				camera.aspect = width / height;
				wide = camera.aspect > 1.05;
				framed = -1;
				frame_(scroll);
				invalidate();
			};
			// Wide screens: the journey plays to the right of the text, tall ones below it. As the
			// text scrolls away (s towards 1) the composition moves back to the centre.
			let framed = -1;
			function frame_(s: number) {
				if (Math.abs(s - framed) < 1e-4) return;
				framed = s;
				const { width, height } = size;
				const k = 1 - s;
				if (wide) camera.setViewOffset(width, height, -width * 0.17 * k, 0, width, height);
				else camera.setViewOffset(width, height, 0, -height * 0.14 * k, width, height);
				camera.updateProjectionMatrix();
			}

			const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
			const onPointerMove = (e: PointerEvent) => {
				if (e.pointerType !== 'mouse') return;
				pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
				pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
				if (!animate) invalidate();
			};
			window.addEventListener('pointermove', onPointerMove, { passive: true });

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

			const lf = journey.landFraction;
			const [wl, , cph] = journey.stops.map((s) => s.at);
			const rest = cph.clone().add(new THREE.Vector3(-0.4, 0, 0.25));
			// The pulled-back view centres on the whole route, nudged north so Copenhagen clears the nav.
			const overview = wl
				.clone()
				.lerp(cph, 0.5)
				.add(new THREE.Vector3(0, 0, -1.2));

			// Camera state, eased towards where the story wants it each frame.
			const target = wl.clone();
			const want = new THREE.Vector3();
			let az = 0.35;
			let el = 0.92;
			let dist = 5.2;
			let scroll = 0;
			let first = true;
			let lastNow = -1;
			let clock = 0;
			// Real time, for the creatures: unlike the story's clock it never hurries.
			let life = 0;
			let raf = 0;
			let ready = false;
			const projected = new THREE.Vector3();
			const toCam = new THREE.Vector3();

			const render = (now: number) => {
				// The story's clock. Scrolling while the pen is still drawing hurries it along, so the
				// pulled-back view shows the whole route.
				const dt = Math.min(0.25, lastNow < 0 ? 0 : (now - lastNow) / 1000);
				lastNow = now;
				const wantScroll = progressRef.current?.() ?? 0;
				clock += dt * (1 + wantScroll * 10);
				life += dt;
				const t = animate ? clock : 1e4;

				// Where is the pen?
				const p =
					t < LEG2[0]
						? lf * ease(clamp01((t - LEG1[0]) / (LEG1[1] - LEG1[0])))
						: lerp(lf, 1, ease(clamp01((t - LEG2[0]) / (LEG2[1] - LEG2[0]))));
				const head = journey.setProgress(p);
				map.uniforms.uReveal.value = smooth(clamp01(t / 1.4));

				// The camera's brief for this moment: close over England, then up and across.
				let wAz: number;
				let wEl: number;
				let wDist: number;
				if (p <= lf) {
					const s = p / lf;
					wAz = lerp(0.35, 0.1, s);
					wEl = 0.92;
					wDist = lerp(5.2, 6.2, s);
					want.copy(head).setY(0);
				} else {
					const s = (p - lf) / (1 - lf);
					wAz = lerp(0.1, -0.45, smooth(s));
					wEl = lerp(0.92, 0.7, s);
					wDist = lerp(6.2, 7.5, s) + Math.sin(Math.PI * s) * 7;
					want.copy(head).setY(head.y * 0.45);
					if (s > 0.85) want.lerp(rest, smooth((s - 0.85) / 0.15));
				}
				if (p >= 0.999) want.copy(rest);

				// Scrolling through the held hero pulls back to show the whole route.
				scroll = animate ? lerp(scroll, wantScroll, 1 - Math.exp(-dt * 6)) : wantScroll;
				const pull = smooth(clamp01(scroll * 1.15));
				want.lerp(overview, pull);
				// North stays up. Wide screens use a fixed overview; on tall ones the camera backs off
				// until the route (about 34 units east to west, plus room for labels) fits the width.
				const fit = 20.5 / (Math.tan(((FOV / 2) * Math.PI) / 180) * camera.aspect) / 1.55;
				wDist = lerp(wDist, wide ? 46 : fit, pull);
				wAz = lerp(wAz, 0, pull);
				wEl = lerp(wEl, wide ? 1.12 : 1.3, pull);
				frame_(pull);
				if (!wide) wDist *= 1.55;

				pointer.x = lerp(pointer.x, pointer.tx, 0.05);
				pointer.y = lerp(pointer.y, pointer.ty, 0.05);
				// The camera only turns with the pointer; it never drifts on its own.
				wAz += pointer.x * 0.06;
				wEl -= pointer.y * 0.03;

				// Frame-rate independent easing, so slow devices keep the pen in view.
				const k = first || !animate ? 1 : 1 - Math.exp(-dt * 3.2);
				first = false;
				target.lerp(want, k);
				az = lerp(az, wAz, k);
				el = lerp(el, wEl, k);
				dist = lerp(dist, wDist, k);
				camera.position.set(
					target.x + dist * Math.sin(az) * Math.cos(el),
					target.y + dist * Math.sin(el),
					target.z + dist * Math.cos(az) * Math.cos(el),
				);
				camera.lookAt(target);
				camera.updateMatrixWorld();

				// Only what is near the camera is drawn; the rest waits in the haze.
				const near = dist * 0.8;
				const far = dist * 2.4;
				map.uniforms.uCamera.value.copy(camera.position);
				map.uniforms.uFogNear.value = near;
				map.uniforms.uFogFar.value = far;
				(scene.fog as THREE.Fog).near = near;
				(scene.fog as THREE.Fog).far = far;

				// A pin rises at each stop as the pen arrives; West London's is there from the start.
				const reached = journey.stops.map((s, i) =>
					i === 0 ? smooth(clamp01((t - 0.5) / 0.6)) : smooth(clamp01((p - s.reach) / 0.012 + 1)),
				);
				journey.stops.forEach((s, i) => s.show(reached[i], animate ? t + i : 0.4));
				creatures.update(animate ? life : 2);
				for (const c of journey.clouds) {
					const d = toCam.copy(c.position).sub(camera.position).length();
					const m = c.material as THREE.SpriteMaterial;
					m.opacity =
						c.userData.base *
						smooth(clamp01((d - 0.6) / 1.6)) *
						(1 - smooth(clamp01((d - near) / (far - near))));
				}

				renderer.render(scene, camera);

				journey.stops.forEach((s, i) => {
					projected.copy(s.top).project(camera);
					const x = (projected.x * 0.5 + 0.5) * size.width;
					const y = (0.5 - projected.y * 0.5) * size.height;
					const d = toCam.copy(s.top).sub(camera.position).length();
					const haze = 1 - smooth(clamp01((d - near) / (far - near)));
					labels[i].style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
					// Near the right edge, hang the label on the pin's left instead.
					labels[i].classList.toggle('is-left', x > size.width - 190);
					// Pulled right back, just the names, so neighbouring stops don't collide.
					labels[i].classList.toggle('is-compact', pull > 0.6);
					labels[i].style.opacity = (projected.z < 1 ? reached[i] * haze : 0).toFixed(3);
				});

				projected.copy(legendAt).project(camera);
				{
					const x = (projected.x * 0.5 + 0.5) * size.width;
					const y = (0.5 - projected.y * 0.5) * size.height;
					const d = toCam.copy(legendAt).sub(camera.position).length();
					const haze = 1 - smooth(clamp01((d - near) / (far - near)));
					legend.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
					legend.style.opacity = (projected.z < 1 ? haze * 0.85 : 0).toFixed(3);
				}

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
					Math.abs(pointer.tx - pointer.x) + Math.abs(pointer.ty - pointer.y) > 0.002;
				if (animate || settling) raf = requestAnimationFrame(frame);
			};
			function invalidate() {
				if (!raf) raf = requestAnimationFrame(frame);
			}

			themeRef.current = applyTheme;
			applyTheme(darkRef.current);
			const ro = new ResizeObserver(resize);
			ro.observe(container);
			resize();

			if (import.meta.env.DEV) {
				// Used to refresh the still images in public/hero for browsers without WebGL.
				// It jumps to the end of the journey and snaps the camera there.
				(window as unknown as { __captureHero?: () => string }).__captureHero = () => {
					clock = Math.max(clock, 60);
					first = true;
					render(performance.now());
					return renderer.domElement.toDataURL('image/webp', 0.9);
				};
			}

			return () => {
				cancelAnimationFrame(raf);
				themeRef.current = undefined;
				ro.disconnect();
				io.disconnect();
				window.removeEventListener('pointermove', onPointerMove);
				document.removeEventListener('visibilitychange', onVisibility);
				map.dispose();
				journey.dispose();
				creatures.dispose();
			};
		};

		return () => {
			disposed = true;
			stop();
			labelLayer.remove();
			renderer.dispose();
			renderer.domElement.remove();
			renderer.forceContextLoss();
		};
		// Mount once: theme and scroll are read through refs, so the GL context is never rebuilt.
	}, []);

	return <div ref={containerRef} className={className} />;
}
