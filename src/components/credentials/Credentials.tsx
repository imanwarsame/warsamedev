import { IconArrowUpRight, IconCertificate, IconAward, IconMicrophone } from '@tabler/icons-react';
import Reveal from '../ui/Reveal';
import SectionHeader from '../ui/SectionHeader';
import { speaking } from '../projects/ProjectsData';

/**
 * Positioning, then proof. Replaces the old About and Technologies sections:
 * the role cards and skill chips fold into one short statement and the
 * scrolling tech marquee becomes a single quiet line.
 */
export default function Credentials() {
	return (
		<section
			id='credentials'
			className='section section--tinted'
			aria-labelledby='credentials-title'
		>
			<div className='shell'>
				<SectionHeader
					id='credentials-title'
					index='02'
					label='Credentials'
					title='I’ve stood on site, written the roadmap and shipped the code.'
				/>

				<Reveal className='positioning'>
					<p>Seven years at Ramboll, from graduate engineer to Technical Product Lead.</p>
					<p>
						I lead the technical development of an asset management product portfolio and still
						write production code.
					</p>
					<p>I test what we build on site, with the people who will use it.</p>
					<p className='stack-line'>
						<span>Daily stack</span> TypeScript, React, C# and ASP.NET Core, Python, Three.js, SQL,
						Azure
					</p>
				</Reveal>

				<Reveal className='proof' delay={80}>
					<ul className='proof__strip' aria-label='Qualifications, awards and speaking'>
						<li className='proof__item proof__item--primary'>
							<IconCertificate size={22} stroke={1.6} aria-hidden='true' className='proof__icon' />
							<p className='proof__title'>Chartered Civil Engineer</p>
							<p className='proof__meta'>CEng MICE · Institution of Civil Engineers · 2023</p>
						</li>
						<li className='proof__item proof__item--primary'>
							<IconAward size={22} stroke={1.6} aria-hidden='true' className='proof__icon' />
							<p className='proof__title'>Digital Rising Star Award</p>
							<p className='proof__meta'>New Civil Engineer TechFest · 2023</p>
						</li>
						<li className='proof__item'>
							<IconMicrophone size={22} stroke={1.6} aria-hidden='true' className='proof__icon' />
							<p className='proof__label'>Speaker at</p>
							<p className='proof__venues'>{speaking.primary.join(' · ')}</p>
							<p className='proof__meta'>Also {speaking.secondary.join(' and ')}</p>
							<p className='proof__links'>
								<a
									className='text-link'
									href={speaking.talkUrl}
									target='_blank'
									rel='noopener noreferrer'
								>
									Watch a talk
									<IconArrowUpRight size={15} aria-hidden='true' />
									<span className='visually-hidden'> (opens YouTube in a new tab)</span>
								</a>
								<a
									className='text-link'
									href={speaking.storyUrl}
									target='_blank'
									rel='noopener noreferrer'
								>
									Speckle case study
									<IconArrowUpRight size={15} aria-hidden='true' />
									<span className='visually-hidden'> (opens in a new tab)</span>
								</a>
							</p>
						</li>
					</ul>
				</Reveal>

			</div>
		</section>
	);
}
