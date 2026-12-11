import type { MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import { useDevStore } from '../../store';
import { prefersReducedMotion } from '../../lib/capabilities';
import './DarkModeToggle.css';

type DocumentWithTransitions = Document & {
	startViewTransition?: (update: () => void) => { ready: Promise<void> };
};

const rays = Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4);

/**
 * A hairline pill with one disc. By day it is a small sun; switching slides it across,
 * folds the rays away and turns it into a crescent while two stars appear. Where
 * supported, the new theme spreads across the page as a circle from the switch.
 * With reduced motion it changes instantly.
 */
export default function DarkModeToggle() {
	const { darkMode, setDarkMode } = useDevStore();

	const toggle = (e: MouseEvent<HTMLButtonElement>) => {
		const next = !darkMode;
		const apply = () => {
			setDarkMode(next);
			// Set the attribute directly too, so the transition snapshot sees the new theme at once.
			document.documentElement.setAttribute('data-mantine-color-scheme', next ? 'dark' : 'light');
		};

		const doc = document as DocumentWithTransitions;
		if (!doc.startViewTransition || prefersReducedMotion()) {
			apply();
			return;
		}

		const rect = e.currentTarget.getBoundingClientRect();
		const x = rect.left + rect.width / 2;
		const y = rect.top + rect.height / 2;
		const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

		const transition = doc.startViewTransition(() => flushSync(apply));
		transition.ready
			.then(() => {
				document.documentElement.animate(
					{ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
					{ duration: 1200, easing: 'cubic-bezier(0.45, 0, 0.2, 1)', pseudoElement: '::view-transition-new(root)' },
				);
			})
			.catch(() => undefined);
	};

	return (
		<button
			type='button'
			className={`theme-toggle ${darkMode ? 'theme-toggle--dark' : ''}`}
			onClick={toggle}
			aria-label='Toggle dark mode'
			aria-pressed={darkMode}
			title={darkMode ? 'Switch to day' : 'Switch to night'}
		>
			<svg className='theme-switch' viewBox='0 0 52 28' aria-hidden='true' focusable='false'>
				<defs>
					<mask id='theme-switch-crescent' maskUnits='userSpaceOnUse' x='-12' y='-12' width='24' height='24'>
						<rect x='-12' y='-12' width='24' height='24' fill='#fff' />
						<circle className='theme-switch__bite' cx='0' cy='0' r='4.6' fill='#000' />
					</mask>
				</defs>
				<rect className='theme-switch__track' x='0.5' y='0.5' width='51' height='27' rx='13.5' />
				<g className='theme-switch__stars'>
					<circle cx='11' cy='10' r='0.9' />
					<circle cx='16.5' cy='17' r='0.65' />
				</g>
				<g className='theme-switch__knob'>
					<g className='theme-switch__rays'>
						{rays.map((a) => (
							<line
								key={a}
								x1={Math.cos(a) * 7.2}
								y1={Math.sin(a) * 7.2}
								x2={Math.cos(a) * 9}
								y2={Math.sin(a) * 9}
							/>
						))}
					</g>
					<circle className='theme-switch__disc' r='5' mask='url(#theme-switch-crescent)' />
				</g>
			</svg>
		</button>
	);
}
