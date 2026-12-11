import { Link } from 'react-router-dom';
import { IconArrowUpRight } from '@tabler/icons-react';
import { featuredPhotos } from '../photography/PhotographyData';
import { books } from '../books/BooksData';
import SectionHeader from '../ui/SectionHeader';
import Reveal from '../ui/Reveal';

/**
 * The personal side: architectural photography and the bookshelf.
 * Kept on the home page for flavour, after the professional proof.
 */
export default function OffTheClock() {
	return (
		<section id='off-the-clock' className='section' aria-labelledby='otc-title'>
			<div className='shell'>
				<SectionHeader
					id='otc-title'
					index='03'
					label='Off the clock'
					title='Buildings through a lens, and books I love.'
					intro='I photograph architecture wherever I travel. These are some of my favourite books.'
				/>

				<Reveal className='otc-block'>
					<div className='otc-block__head'>
						<h3 className='otc-block__title'>Photography</h3>
						<Link className='text-link' to='/photography'>
							See the gallery
							<IconArrowUpRight size={16} aria-hidden='true' />
						</Link>
					</div>
					<ul className='mosaic' aria-label='Selected photographs'>
						{featuredPhotos.map((p, i) => (
							<li key={p.id} className={`mosaic__tile mosaic__tile--${i + 1}`}>
								<Link to='/photography' aria-label={`Photograph ${p.id}, open the gallery`}>
									<img
										src={p.thumb}
										alt=''
										loading='lazy'
										decoding='async'
										width={p.width}
										height={p.height}
									/>
								</Link>
							</li>
						))}
					</ul>
				</Reveal>

				<Reveal className='otc-block' delay={80}>
					<div className='otc-block__head'>
						<h3 className='otc-block__title'>Favourite books</h3>
						<p className='otc-block__note'>From engineering and leadership to novels I keep coming back to</p>
					</div>
					<ul className='shelf' aria-label='Favourite books'>
						{books.map((b) => (
							<li key={b.title} className='shelf__book'>
								<span className='shelf__cover'>
									<img src={b.coverImage} alt='' loading='lazy' decoding='async' width={160} height={240} />
								</span>
								<span className='shelf__title'>{b.title}</span>
								<span className='shelf__author'>{b.author}</span>
							</li>
						))}
					</ul>
				</Reveal>
			</div>
		</section>
	);
}
