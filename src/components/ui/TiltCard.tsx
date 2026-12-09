import { useEffect, useRef } from 'react';
import type { ElementType, ReactNode, HTMLAttributes } from 'react';
import { hasFinePointer, prefersReducedMotion } from '../../lib/capabilities';

interface TiltCardProps extends HTMLAttributes<HTMLElement> {
	as?: ElementType;
	children: ReactNode;
	/** Maximum tilt in degrees */
	max?: number;
}

/**
 * A card that leans a few degrees towards the pointer and catches a soft highlight.
 * Writes CSS variables only (no React re-renders), and does nothing on touch devices
 * or with reduced motion. The visual rules live in styles.css under `.tilt`.
 */
export default function TiltCard({
	as: Tag = 'div',
	children,
	max = 4,
	className = '',
	...rest
}: TiltCardProps) {
	const ref = useRef<HTMLElement>(null);

	useEffect(() => {
		const el = ref.current;
		if (!el || !hasFinePointer() || prefersReducedMotion()) return;

		let raf = 0;
		let px = 0.5;
		let py = 0.5;
		const apply = () => {
			raf = 0;
			el.style.setProperty('--rx', `${(0.5 - py) * max}deg`);
			el.style.setProperty('--ry', `${(px - 0.5) * max}deg`);
			el.style.setProperty('--mx', `${px * 100}%`);
			el.style.setProperty('--my', `${py * 100}%`);
		};
		const onMove = (e: PointerEvent) => {
			const r = el.getBoundingClientRect();
			px = (e.clientX - r.left) / r.width;
			py = (e.clientY - r.top) / r.height;
			if (!raf) raf = requestAnimationFrame(apply);
		};
		const onLeave = () => {
			px = 0.5;
			py = 0.5;
			if (!raf) raf = requestAnimationFrame(apply);
		};
		el.addEventListener('pointermove', onMove);
		el.addEventListener('pointerleave', onLeave);
		return () => {
			cancelAnimationFrame(raf);
			el.removeEventListener('pointermove', onMove);
			el.removeEventListener('pointerleave', onLeave);
		};
	}, [max]);

	return (
		<Tag ref={ref} className={`tilt ${className}`} {...rest}>
			{children}
		</Tag>
	);
}
