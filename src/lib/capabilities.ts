import { useEffect, useState } from 'react';

/**
 * Device and preference checks that decide how much motion and GPU work the site does.
 * Everything here is read-only and safe to call during render on the client.
 */

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

export function prefersReducedMotion(): boolean {
	if (typeof window === 'undefined' || !window.matchMedia) return false;
	return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

export function usePrefersReducedMotion(): boolean {
	const [reduced, setReduced] = useState(prefersReducedMotion);

	useEffect(() => {
		if (!window.matchMedia) return;
		const query = window.matchMedia(REDUCED_MOTION_QUERY);
		const onChange = () => setReduced(query.matches);
		query.addEventListener?.('change', onChange);
		return () => query.removeEventListener?.('change', onChange);
	}, []);

	return reduced;
}

type NavigatorWithHints = Navigator & {
	deviceMemory?: number;
	connection?: { saveData?: boolean };
};

/** True on devices that asked to save data or report very limited CPU or memory. */
export function isLowPowerDevice(): boolean {
	if (typeof navigator === 'undefined') return false;
	const nav = navigator as NavigatorWithHints;
	if (nav.connection?.saveData) return true;
	if (typeof nav.deviceMemory === 'number' && nav.deviceMemory < 4) return true;
	if (typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency < 4) return true;
	return false;
}

let webglSupport: boolean | null = null;

export function supportsWebGL(): boolean {
	if (webglSupport !== null) return webglSupport;
	try {
		const canvas = document.createElement('canvas');
		const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
		webglSupport = !!gl;
	} catch {
		webglSupport = false;
	}
	return webglSupport;
}

/** Fine pointer with hover: a mouse or trackpad, where tilt and cursor effects make sense. */
export function hasFinePointer(): boolean {
	if (typeof window === 'undefined' || !window.matchMedia) return false;
	return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
}

/**
 * Whether to run the rich, GPU-driven effects (3D scene, animated shader).
 * Off when reduced motion is requested, on low-power devices and without WebGL.
 */
export function useRichMotion(): boolean {
	const reduced = usePrefersReducedMotion();
	const [capable] = useState(() => !isLowPowerDevice() && supportsWebGL());
	return capable && !reduced;
}
