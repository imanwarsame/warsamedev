import { useState } from 'react';
import { Link } from 'react-router-dom';
import { IconArrowUpRight } from '@tabler/icons-react';
import { moreProjects } from '../projects/ProjectsData';
import { ProjectCard, ProjectDetailModal } from '../projects/Projects';
import type { Project } from '../projects/Projects';
import { books } from '../books/BooksData';
import { useArticles } from '../../hooks/useArticles';
import SectionHeader from '../ui/SectionHeader';
import Reveal from '../ui/Reveal';
import PhotographyPicture from '../../assets/Projects/Photography.webp';

const dateFormat = new Intl.DateTimeFormat('en-GB', { month: 'short', year: 'numeric' });

/**
 * The secondary "More" area: everything that is part of the story but should not
 * compete with the flagship work on the home page.
 */
export default function More() {
	const [selected, setSelected] = useState<Project | null>(null);
	const { articles } = useArticles();
	const latest = [...articles]
		.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
		.slice(0, 4);

	return (
		<main className='page'>
			<div className='shell'>
				<header className='page__header'>
					<p className='eyebrow'>More</p>
					<h1 className='page__title'>The rest of the story.</h1>
					<p className='section-intro'>Side projects, writing, reading and photography.</p>
				</header>

				<section className='more-block' aria-labelledby='more-projects'>
					<SectionHeader id='more-projects' label='Projects' title='More projects' />
					<div className='card-grid card-grid--3'>
						{moreProjects.map((p, i) => (
							<ProjectCard
								key={p.title}
								project={p}
								onOpen={setSelected}
								showMetric={false}
								delay={(i % 3) * 80}
							/>
						))}
					</div>
				</section>

				<section className='more-block more-split' aria-labelledby='more-writing'>
					<SectionHeader
						id='more-writing'
						label='Writing'
						title='Notes on product and engineering'
					/>
					<div>
						<ul className='article-list'>
							{latest.map((a) => (
								<li key={a.id}>
									<Link to={a.url} className='article-row'>
										<span className='article-row__title'>{a.title}</span>
										<span className='article-row__date'>
											{dateFormat.format(new Date(a.date))}
										</span>
									</Link>
								</li>
							))}
						</ul>
						<p className='section-more'>
							<Link className='text-link' to='/articles'>
								All articles
								<IconArrowUpRight size={16} aria-hidden='true' />
							</Link>
						</p>
					</div>
				</section>

				<section className='more-block' aria-labelledby='more-reading'>
					<SectionHeader
						id='more-reading'
						label='Reading'
						title='Books that shaped how I work'
						intro='On engineering, leadership and building things, plus a few favourite novels.'
					/>
					<ul className='books'>
						{books.map((b) => (
							<li key={b.title} className='book'>
								<img
									src={b.coverImage}
									alt=''
									loading='lazy'
									decoding='async'
									width={160}
									height={240}
								/>
								<p className='book__title'>{b.title}</p>
								<p className='book__author'>{b.author}</p>
							</li>
						))}
					</ul>
				</section>

				<Reveal as='section' className='more-block'>
					<Link to='/photography' className='photo-teaser'>
						<img src={PhotographyPicture} alt='' loading='lazy' decoding='async' />
						<span className='photo-teaser__body'>
							<span className='eyebrow'>Photography</span>
							<span className='photo-teaser__title'>Architecture and places, through my lens</span>
							<span className='text-link'>
								View the collection
								<IconArrowUpRight size={16} aria-hidden='true' />
							</span>
						</span>
					</Link>
				</Reveal>
			</div>

			<ProjectDetailModal
				project={selected}
				opened={!!selected}
				onClose={() => setSelected(null)}
			/>
		</main>
	);
}
