import { useEffect, useMemo, useRef } from 'react';
import { useMantineColorScheme } from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import { IconArrowDown, IconDownload } from '@tabler/icons-react';
import DecryptedText from '../decryptedText/DecryptedText';
import LiquidChrome from '../liquidChrome/LiquidChrome';
import Structure from '../structure/Structure';
import { useRichMotion } from '../../lib/capabilities';
import { scrollToSection } from '../../lib/scroll';

const roles = [
	{ text: 'Technical Product Lead', speed: 50 },
	{ text: 'Full Stack Developer', speed: 70 },
	{ text: 'Chartered Civil Engineer', speed: 80 },
];

/**
 * Three depth layers, each moving at its own rate as you scroll:
 * the liquid-chrome backdrop (slowest), the 3D bridge, then the text (fastest, fading).
 * Scroll progress is written to the `--p` CSS variable; styles.css does the rest.
 */
export default function Hero() {
	const { colorScheme } = useMantineColorScheme();
	const dark = colorScheme === 'dark';
	const rich = useRichMotion();
	const small = useMediaQuery('(max-width: 767px)', true, { getInitialValueInEffect: false });
	const heroRef = useRef<HTMLElement>(null);
	const progress = useRef(0);

	// Light: lavender chrome. Dark: the same chrome at night, graphite with a slight blue tint over navy.
	const chromeColour: [number, number, number] = useMemo(
		() => (dark ? [0.11, 0.14, 0.23] : [0.7, 0.7, 0.9]),
		[dark],
	);
	const lineColour: [number, number, number] = dark ? [0.74, 0.88, 1] : [0.24, 0.2, 0.72];

	useEffect(() => {
		const el = heroRef.current;
		if (!el) return;
		let raf = 0;
		const update = () => {
			raf = 0;
			const p = Math.min(1, Math.max(0, window.scrollY / (el.offsetHeight || 1)));
			progress.current = p;
			el.style.setProperty('--p', p.toFixed(4));
		};
		const onScroll = () => {
			if (!raf) raf = requestAnimationFrame(update);
		};
		update();
		window.addEventListener('scroll', onScroll, { passive: true });
		return () => {
			cancelAnimationFrame(raf);
			window.removeEventListener('scroll', onScroll);
		};
	}, []);

	return (
		<section ref={heroRef} className='hero' id='top' aria-labelledby='hero-title'>
			<div className='hero__layer hero__bg' aria-hidden='true'>
				<LiquidChrome
					baseColor={chromeColour}
					speed={0.2}
					amplitude={0.5}
					interactive={false}
					resolution={small ? 0.5 : 0.7}
					supersample={false}
					animate={rich}
				/>
			</div>
			<div className='hero__layer hero__veil' aria-hidden='true' />
			<div className='hero__layer hero__structure' aria-hidden='true'>
				<Structure color={lineColour} gain={dark ? 1.9 : 1} getProgress={() => progress.current} />
			</div>

			<div className='shell hero__content'>
				<p className='hero__eyebrow'>
					<span className='hero__dot' aria-hidden='true' />
					CEng MICE · Digital Rising Star 2023 · Copenhagen
				</p>

				<h1 className='hero__title' id='hero-title'>
					Iman Warsame
				</h1>

				<p className='hero__roles'>
					{roles.map((r) => (
						<span className='hero__role' key={r.text}>
							<DecryptedText
								text={r.text}
								animateOn='view'
								speed={r.speed}
								maxIterations={12}
								sequential={true}
								revealDirection='start'
								useOriginalCharsOnly={true}
							/>
						</span>
					))}
				</p>

				<p className='hero__lead'>
					I take software for the built environment from first idea to production, and test it on
					site.
				</p>

				<div className='hero__actions'>
					<a
						className='button button--primary'
						href='#work'
						onClick={(e) => {
							if (scrollToSection('work')) e.preventDefault();
						}}
					>
						See selected work
						<IconArrowDown size={18} aria-hidden='true' />
					</a>
					<a className='button button--ghost' href='/CV_Iman_Warsame.pdf' download>
						<IconDownload size={18} aria-hidden='true' />
						Download CV
					</a>
				</div>
			</div>

			<div className='hero__cue' aria-hidden='true'>
				<span className='hero__cue-line' />
				Scroll
			</div>
		</section>
	);
}
