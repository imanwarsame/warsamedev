import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildCityModel } from './cityModel';
import { hasFinePointer } from '../../lib/capabilities';

export interface StructureSceneProps {
	/** Dusk lighting, with windows and lamps lit */
	dark: boolean;
	/** Play the build-up and the idle motion; when false the finished model is drawn still */
	animate?: boolean;
	/** Returns hero scroll progress, 0 (top) to 1 (scrolled past) */
	getProgress?: () => number;
	/** Called once the first frame has rendered */
	onReady?: () => void;
	/** Called if WebGL cannot start, so the still image can stay */
	onError?: () => void;
	className?: string;
}

const FOV = 28;
const TARGET = new THREE.Vector3(0, 1.45, 0);
const AZIMUTH = 0.2;
const ELEVATION = 0.34;

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const easeOutBack = (t: number) => {
	const c = 1.4;
	return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
};
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

type Lighting = {
	hemiSky: string;
	hemiGround: string;
	hemi: number;
	sun: string;
	sunI: number;
	sunPos: [number, number, number];
	fill: string;
	fillI: number;
	env: number;
	exposure: number;
};

const DAY: Lighting = {
	hemiSky: '#e4e9ff',
	hemiGround: '#bcae97',
	hemi: 0.7,
	sun: '#fff0dc',
	sunI: 3.8,
	sunPos: [-9, 7.5, 6],
	fill: '#c9d6ff',
	fillI: 0.45,
	env: 0.42,
	exposure: 1.0,
};

const DUSK: Lighting = {
	hemiSky: '#3b4e86',
	hemiGround: '#0a0f1f',
	hemi: 0.55,
	sun: '#ff9e66',
	sunI: 1.6,
	sunPos: [9, 4.5, 5],
	fill: '#6f8cff',
	fillI: 0.5,
	env: 0.22,
	exposure: 1.05,
};

/**
 * The hero's signature moment: London and Copenhagen as a lit museum model that builds
 * itself, then drifts gently with the cursor and with scroll. Loaded lazily; see
 * Structure.tsx for the gatekeeping.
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
	const themeRef = useRef<(dark: boolean) => void>();
	const darkRef = useRef(dark);
	darkRef.current = dark;

	useEffect(() => {
		themeRef.current?.(dark);
	}, [dark]);

	useEffect(() => {
		const container = containerRef.current;
		if (!container) return;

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
		renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, fine ? 1.75 : 1.5));
		renderer.setClearColor(0x000000, 0);
		renderer.outputColorSpace = THREE.SRGBColorSpace;
		renderer.toneMapping = THREE.NeutralToneMapping;
		renderer.shadowMap.enabled = true;
		renderer.shadowMap.type = THREE.PCFSoftShadowMap;
		container.appendChild(renderer.domElement);

		const scene = new THREE.Scene();
		const pmrem = new THREE.PMREMGenerator(renderer);
		const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
		scene.environment = envTex;

		const camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 200);

		const hemi = new THREE.HemisphereLight();
		scene.add(hemi);
		const sun = new THREE.DirectionalLight();
		sun.castShadow = true;
		sun.shadow.mapSize.set(fine ? 2048 : 1024, fine ? 2048 : 1024);
		Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 8, bottom: -8, near: 1, far: 50 });
		sun.shadow.bias = -0.0004;
		sun.shadow.normalBias = 0.02;
		sun.shadow.radius = 4;
		scene.add(sun, sun.target);
		const fill = new THREE.DirectionalLight();
		fill.position.set(6, 5, -8);
		scene.add(fill);

		// A soft contact shadow under the plinth, on an invisible floor.
		const floor = new THREE.Mesh(
			new THREE.PlaneGeometry(60, 60),
			new THREE.ShadowMaterial({ opacity: 0.2 }),
		);
		floor.rotation.x = -Math.PI / 2;
		floor.position.y = -0.84;
		floor.receiveShadow = true;
		scene.add(floor);

		const city = buildCityModel();
		scene.add(city.root);

		const applyTheme = (isDark: boolean) => {
			const L = isDark ? DUSK : DAY;
			hemi.color.set(L.hemiSky);
			hemi.groundColor.set(L.hemiGround);
			hemi.intensity = L.hemi;
			sun.color.set(L.sun);
			sun.intensity = L.sunI;
			sun.position.set(...L.sunPos);
			fill.color.set(L.fill);
			fill.intensity = L.fillI;
			scene.environmentIntensity = L.env;
			renderer.toneMappingExposure = L.exposure;
			(floor.material as THREE.ShadowMaterial).opacity = isDark ? 0.35 : 0.2;
			city.setTheme(isDark);
			invalidate();
		};

		// Frame the model: on wide screens it sits to the right of the text, on tall ones below it.
		let distance = 30;
		let wide = true;
		const resize = () => {
			const { width, height } = container.getBoundingClientRect();
			if (!width || !height) return;
			renderer.setSize(width, height, false);
			const aspect = width / height;
			camera.aspect = aspect;
			wide = aspect > 1.05;
			const share = wide ? 0.5 : 0.94;
			const halfTan = Math.tan((FOV * Math.PI) / 360);
			const modelWidth = 15.4;
			distance = Math.min(80, Math.max(20, modelWidth / (2 * halfTan * aspect * share)));
			if (wide) camera.setViewOffset(width, height, -width * 0.22, -height * 0.02, width, height);
			else camera.setViewOffset(width, height, 0, -height * 0.13, width, height);
			camera.updateProjectionMatrix();
			invalidate();
		};

		// Pointer, eased. Listen on window: the canvas sits behind the hero text.
		const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
		const onPointerMove = (e: PointerEvent) => {
			if (e.pointerType !== 'mouse') return;
			pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
			pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
			if (!animate) invalidate();
		};
		window.addEventListener('pointermove', onPointerMove, { passive: true });

		// Only animate while visible on screen and while the tab is in the foreground.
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
		const tubeCount = city.arc.tube.geometry.index?.count ?? 0;
		const travellerPos = new THREE.Vector3();

		const render = (now: number) => {
			if (start < 0) start = now;
			const t = animate ? (now - start) / 1000 : 1e4;

			// Build-up: each group rises out of the plinth on its own delay.
			for (const { obj, delay } of city.risers) {
				const k = clamp01((t - delay) / 0.9);
				obj.scale.y = Math.max(0.001, k < 1 ? easeOutBack(k) : 1);
				obj.visible = k > 0;
			}
			// Then the arc draws across the sea and a point of light travels it.
			const arcT = clamp01((t - 2.6) / 1.4);
			city.arc.tube.geometry.setDrawRange(0, Math.floor((easeOutCubic(arcT) * tubeCount) / 6) * 6);
			const trip = t > 4 ? ((t - 4) % 6) / 6 : -1;
			city.arc.traveller.visible = animate && trip >= 0 && trip < 0.8;
			if (city.arc.traveller.visible) {
				const k = trip / 0.8;
				city.arc.curve.getPoint(k * k * (3 - 2 * k), travellerPos);
				city.arc.traveller.position.copy(travellerPos);
				city.arc.traveller.scale.setScalar(Math.sin(Math.PI * k) * 0.8 + 0.2);
			}

			city.waterNormal.offset.set(t * 0.006, t * 0.003);
			city.boats.forEach((b, i) => {
				b.position.y = -0.065 + Math.sin(t * 1.2 + i * 1.7) * 0.006;
				b.rotation.z = Math.sin(t * 0.9 + i) * 0.04;
			});

			pointer.x = lerp(pointer.x, pointer.tx, 0.05);
			pointer.y = lerp(pointer.y, pointer.ty, 0.05);
			scroll = lerp(scroll, progressRef.current?.() ?? 0, 0.12);
			const intro = animate ? easeOutCubic(clamp01(t / 3.2)) : 1;
			const drift = animate ? Math.sin(t * 0.12) * 0.06 : 0;
			const az = AZIMUTH + drift + pointer.x * 0.12 - (1 - intro) * 0.35 + scroll * 0.3;
			const el = ELEVATION + pointer.y * 0.04 + scroll * 0.18 + (1 - intro) * 0.12;
			const d = distance * (1 + (1 - intro) * 0.18 - scroll * 0.08);
			camera.position.set(
				TARGET.x + d * Math.sin(az) * Math.cos(el),
				TARGET.y + d * Math.sin(el),
				TARGET.z + d * Math.cos(az) * Math.cos(el),
			);
			camera.lookAt(TARGET);

			renderer.render(scene, camera);
			if (!ready) {
				ready = true;
				onReady?.();
			}
		};

		const frame = (now: number) => {
			raf = 0;
			if (!visible || document.hidden) return;
			render(now);
			const settling = Math.abs(pointer.tx - pointer.x) + Math.abs(pointer.ty - pointer.y) > 0.002;
			if (animate || settling) raf = requestAnimationFrame(frame);
		};

		function invalidate() {
			if (!raf) raf = requestAnimationFrame(frame);
		}

		applyTheme(darkRef.current);
		themeRef.current = applyTheme;
		const resizeObserver = new ResizeObserver(resize);
		resizeObserver.observe(container);
		resize();

		if (import.meta.env.DEV) {
			// Used to refresh the still images in public/hero for browsers without WebGL.
			(window as unknown as { __captureCity?: () => string }).__captureCity = () => {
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
			document.removeEventListener('visibilitychange', onVisibility);
			city.dispose();
			floor.geometry.dispose();
			(floor.material as THREE.Material).dispose();
			envTex.dispose();
			pmrem.dispose();
			renderer.dispose();
			renderer.domElement.remove();
			renderer.forceContextLoss();
		};
		// Mount once: theme and scroll are read through refs, so the GL context is never rebuilt.
	}, []);

	return <div ref={containerRef} className={className} />;
}
