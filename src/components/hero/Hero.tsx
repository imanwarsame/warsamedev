import { useEffect, useRef } from 'react';
import { useMantineColorScheme } from '@mantine/core';
import { IconArrowDown, IconDownload } from '@tabler/icons-react';
import DecryptedText from '../decryptedText/DecryptedText';
import Journey from '../journey/Journey';
import { scrollToSection } from '../../lib/scroll';

const roles = [
	{ text: 'Technical Product Lead', speed: 50 },
	{ text: 'Full Stack Developer', speed: 70 },
	{ text: 'Chartered Civil Engineer', speed: 80 },
];

/**
 * The hero is a 3D scene: a pen draws the route from West London to Southampton to
 * Copenhagen while the camera travels with it. The text sits in front. Scroll progress is
 * written to the `--p` CSS variable and passed to the scene, which pulls back as you scroll.
 */
export default function Hero() {
	const { colorScheme } = useMantineColorScheme();
	const dark = colorScheme === 'dark';
	const heroRef = useRef<HTMLElement>(null);
	const progress = useRef(0);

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
			<div className='hero__layer hero__scene' aria-hidden='true'>
				<Journey dark={dark} getProgress={() => progress.current} />
			</div>
			<div className='hero__layer hero__veil' aria-hidden='true' />

			<div className='shell hero__content'>
				<p className='hero__eyebrow'>
					<span className='hero__dot' aria-hidden='true' />
					CEng MICE · Copenhagen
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
