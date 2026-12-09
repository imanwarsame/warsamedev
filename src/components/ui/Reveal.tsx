import { useEffect, useRef, useState } from 'react';
import type { ElementType, ReactNode, CSSProperties } from 'react';

interface RevealProps {
	as?: ElementType;
	children: ReactNode;
	className?: string;
	/** Stagger delay in ms */
	delay?: number;
	id?: string;
}

/**
 * Fades content up as it scrolls into view. Pure CSS transition, no animation library.
 * Content is visible by default and only hidden once JS confirms it can reveal it,
 * so nothing is ever stuck invisible. Reduced motion drops the movement (styles.css).
 */
export default function Reveal({
	as: Tag = 'div',
	children,
	className = '',
	delay = 0,
	id,
}: RevealProps) {
	const ref = useRef<HTMLElement>(null);
	const [state, setState] = useState<'idle' | 'waiting' | 'in'>('idle');

	useEffect(() => {
		const el = ref.current;
		if (!el || typeof IntersectionObserver === 'undefined') return;
		// Already on screen at mount: show at once, no flash.
		const r = el.getBoundingClientRect();
		if (r.top < window.innerHeight * 0.92) {
			setState('in');
			return;
		}
		setState('waiting');
		const io = new IntersectionObserver(
			([entry]) => {
				if (entry.isIntersecting) {
					setState('in');
					io.disconnect();
				}
			},
			{ rootMargin: '0px 0px -8% 0px' },
		);
		io.observe(el);
		return () => io.disconnect();
	}, []);

	const style = delay ? ({ '--reveal-delay': `${delay}ms` } as CSSProperties) : undefined;

	return (
		<Tag
			ref={ref}
			id={id}
			className={`reveal ${state === 'waiting' ? 'reveal--waiting' : ''} ${state === 'in' ? 'reveal--in' : ''} ${className}`}
			style={style}
		>
			{children}
		</Tag>
	);
}
