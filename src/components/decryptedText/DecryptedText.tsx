import React, { useEffect, useRef, useState } from 'react';
import { usePrefersReducedMotion } from '../../lib/capabilities';

const srOnly: React.CSSProperties = {
	position: 'absolute',
	width: '1px',
	height: '1px',
	padding: 0,
	margin: '-1px',
	overflow: 'hidden',
	clip: 'rect(0,0,0,0)',
	whiteSpace: 'nowrap',
	border: 0,
};

interface DecryptedTextProps extends React.HTMLAttributes<HTMLSpanElement> {
	text: string;
	speed?: number;
	maxIterations?: number;
	sequential?: boolean;
	revealDirection?: 'start' | 'end' | 'center';
	useOriginalCharsOnly?: boolean;
	characters?: string;
	className?: string;
	parentClassName?: string;
	encryptedClassName?: string;
	animateOn?: 'view' | 'hover';
}

/** Index order in which characters lock into place. */
function revealOrder(length: number, direction: 'start' | 'end' | 'center'): number[] {
	const indices = Array.from({ length }, (_, i) => i);
	if (direction === 'end') return indices.reverse();
	if (direction === 'center') {
		const mid = (length - 1) / 2;
		return indices.sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid));
	}
	return indices;
}

function scramble(text: string, revealed: Set<number>, pool: string[]): string {
	if (pool.length === 0) return text;
	return text
		.split('')
		.map((char, i) =>
			char === ' ' || revealed.has(i) ? char : pool[Math.floor(Math.random() * pool.length)],
		)
		.join('');
}

/**
 * Text that briefly scrambles, then resolves.
 *
 * Guarantees that only the real text is ever left on screen:
 * - Screen readers always get the real text, never the scramble.
 * - Every exit path (completion, unmount, hover end, hidden tab, a safety timeout) restores it.
 * - With reduced motion, it never scrambles at all.
 * - The real text reserves the layout, so the line never jumps while scrambling.
 */
const DecryptedText = ({
	text,
	speed = 50,
	maxIterations = 10,
	sequential = false,
	revealDirection = 'start',
	useOriginalCharsOnly = false,
	characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz',
	className = '',
	parentClassName = '',
	encryptedClassName = '',
	animateOn = 'hover',
	style,
	...props
}: DecryptedTextProps) => {
	const reduced = usePrefersReducedMotion();
	const [display, setDisplay] = useState(text);
	const [active, setActive] = useState(false);
	const containerRef = useRef<HTMLSpanElement>(null);

	// Trigger once when scrolled into view.
	useEffect(() => {
		if (animateOn !== 'view' || reduced) return;
		const el = containerRef.current;
		if (!el || typeof IntersectionObserver === 'undefined') return;
		const observer = new IntersectionObserver(
			(entries) => {
				if (entries.some((e) => e.isIntersecting)) {
					setActive(true);
					observer.disconnect();
				}
			},
			{ threshold: 0.1 },
		);
		observer.observe(el);
		return () => observer.disconnect();
	}, [animateOn, reduced]);

	// Run the scramble.
	useEffect(() => {
		if (!active || reduced || text.length === 0) {
			setDisplay(text);
			return;
		}

		const pool = useOriginalCharsOnly
			? Array.from(new Set(text.replace(/\s/g, '').split('')))
			: characters.split('');
		const order = revealOrder(text.length, revealDirection);
		const totalSteps = sequential ? text.length : maxIterations;
		let step = 0;

		const finish = () => {
			window.clearInterval(interval);
			window.clearTimeout(safety);
			setDisplay(text);
		};

		const interval = window.setInterval(() => {
			step += 1;
			if (step >= totalSteps) {
				finish();
				return;
			}
			const revealed = new Set(sequential ? order.slice(0, step) : []);
			setDisplay(scramble(text, revealed, pool));
		}, speed);

		// Timers are throttled in background tabs: never let the scramble outlive its budget.
		const safety = window.setTimeout(finish, totalSteps * speed + 400);
		const onVisibility = () => document.hidden && finish();
		document.addEventListener('visibilitychange', onVisibility);

		return () => {
			document.removeEventListener('visibilitychange', onVisibility);
			finish();
		};
	}, [
		active,
		reduced,
		text,
		speed,
		maxIterations,
		sequential,
		revealDirection,
		useOriginalCharsOnly,
		characters,
	]);

	const hoverProps =
		animateOn === 'hover'
			? {
					onMouseEnter: () => setActive(true),
					onMouseLeave: () => setActive(false),
				}
			: {};

	const settled = display === text;

	return (
		<span
			ref={containerRef}
			className={parentClassName}
			style={{ display: 'inline-grid', position: 'relative', ...style }}
			{...hoverProps}
			{...props}
		>
			<span style={srOnly}>{text}</span>
			{/* Reserves the final layout so nothing shifts while scrambling. */}
			<span aria-hidden='true' style={{ gridArea: '1 / 1', visibility: 'hidden' }}>
				{text}
			</span>
			<span
				aria-hidden='true'
				data-testid='decrypted-visible'
				className={settled ? className : encryptedClassName}
				style={{ gridArea: '1 / 1', whiteSpace: 'pre-wrap' }}
			>
				{display}
			</span>
		</span>
	);
};

export default React.memo(DecryptedText);
