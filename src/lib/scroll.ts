import { prefersReducedMotion } from './capabilities';

/** Smoothly scroll to a section by id (instantly with reduced motion) and update the hash. */
export function scrollToSection(id: string): boolean {
	const el = document.getElementById(id);
	if (!el) return false;
	el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
	if (window.location.hash !== `#${id}`) {
		window.history.replaceState(window.history.state, '', `#${id}`);
	}
	return true;
}
