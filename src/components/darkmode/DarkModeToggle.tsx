import type { CSSProperties, MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import { useDevStore } from '../../store';
import { prefersReducedMotion } from '../../lib/capabilities';
import './DarkModeToggle.css';

type DocumentWithTransitions = Document & {
	startViewTransition?: (update: () => void) => { ready: Promise<void> };
};

/** Lit windows: x, y and a stagger so the city switches on building by building. */
const windows = [
	[9, 21, 0],
	[12, 21, 1],
	[9, 24.5, 3],
	[16.5, 18, 2],
	[19.5, 18, 4],
	[16.5, 21.5, 5],
	[19.5, 25, 1],
	[24, 22.5, 6],
	[27, 25.5, 3],
];

const stars = [
	[8, 7, 0.9],
	[15, 4, 0.6],
	[22, 9, 0.8],
	[31, 5, 0.7],
	[52, 7, 0.6],
	[47, 13, 0.5],
];

/**
 * Day and night over a small skyline with a cable-stayed bridge, echoing the hero.
 * Switching sets the sun behind the city, raises the moon, brings out the stars and
 * lights the windows one by one. Where supported, the new theme then spreads across
 * the page as a circle from the switch. With reduced motion it changes instantly.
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
					{ duration: 650, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', pseudoElement: '::view-transition-new(root)' },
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
			<svg className='daynight' viewBox='0 0 58 32' aria-hidden='true' focusable='false'>
				<defs>
					<clipPath id='daynight-clip'>
						<rect width='58' height='32' rx='16' />
					</clipPath>
					<linearGradient id='daynight-day' x1='0' y1='0' x2='0' y2='1'>
						<stop offset='0' stopColor='#a9c4ff' />
						<stop offset='1' stopColor='#eef0ff' />
					</linearGradient>
					<linearGradient id='daynight-night' x1='0' y1='0' x2='0' y2='1'>
						<stop offset='0' stopColor='#070c26' />
						<stop offset='1' stopColor='#2a2f73' />
					</linearGradient>
					<mask id='daynight-crescent'>
						<rect x='-10' y='-10' width='80' height='80' fill='#fff' />
						<circle cx='21.5' cy='54.5' r='5' fill='#000' />
					</mask>
				</defs>

				<g clipPath='url(#daynight-clip)'>
					<rect className='daynight__sky daynight__sky--day' width='58' height='32' fill='url(#daynight-day)' />
					<rect className='daynight__sky daynight__sky--night' width='58' height='32' fill='url(#daynight-night)' />

					<g className='daynight__stars'>
						{stars.map(([cx, cy, r], i) => (
							<circle key={i} cx={cx} cy={cy} r={r} style={{ animationDelay: `${i * 0.4}s` }} />
						))}
					</g>

					{/* Sun and moon share an orbit that turns half a revolution around the horizon. */}
					<g className='daynight__orbit'>
						<circle className='daynight__sun-glow' cx='40' cy='10' r='8' />
						<circle className='daynight__sun' cx='40' cy='10' r='5' />
						<circle className='daynight__moon' cx='18' cy='58' r='5' mask='url(#daynight-crescent)' />
					</g>

					{/* Skyline */}
					<g className='daynight__city'>
						<rect x='6' y='18' width='9' height='14' />
						<rect x='14' y='15' width='8.5' height='17' />
						<rect x='22' y='20' width='8' height='12' />
					</g>
					<g className='daynight__windows'>
						{windows.map(([wx, wy, d], i) => (
							<rect key={i} x={wx} y={wy} width='1.6' height='1.6' style={{ '--d': `${0.3 + d * 0.07}s` } as CSSProperties} />
						))}
					</g>

					{/* Cable-stayed bridge */}
					<g className='daynight__bridge'>
						<line x1='44' y1='14' x2='44' y2='30' />
						{[33, 36.5, 40].map((dx) => (
							<line key={`l${dx}`} x1='44' y1='15.5' x2={dx} y2='25' />
						))}
						{[48, 51.5, 55].map((dx) => (
							<line key={`r${dx}`} x1='44' y1='15.5' x2={dx} y2='25' />
						))}
						<line className='daynight__deck' x1='30' y1='25' x2='58' y2='25' />
					</g>

					<rect className='daynight__water' y='28' width='58' height='4' />
				</g>
				<rect className='daynight__rim' x='0.5' y='0.5' width='57' height='31' rx='15.5' />
			</svg>
		</button>
	);
}
