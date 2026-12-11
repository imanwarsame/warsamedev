import { useState } from 'react';
import { Link } from 'react-router-dom';
import { IconArrowUpRight } from '@tabler/icons-react';
import { moreProjects } from '../projects/ProjectsData';
import { ProjectCard, ProjectDetailModal } from '../projects/Projects';
import type { Project } from '../projects/Projects';
import ArticleList from '../articles/ArticleList';
import SectionHeader from '../ui/SectionHeader';
import SiteFooter from '../ui/SiteFooter';

/** Side projects and other work that should not compete with the flagships on the home page. */
export default function More() {
	const [selected, setSelected] = useState<Project | null>(null);

	return (
		<main className='page'>
			<div className='shell'>
				<header className='page__header'>
					<p className='eyebrow'>More</p>
					<h1 className='page__title'>More projects.</h1>
					<p className='section-intro'>Side projects, confidential tools and experiments.</p>
				</header>

				<section className='more-block' aria-label='Projects'>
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
					<SectionHeader id='more-writing' label='Writing' title='Notes on product and engineering' />
					<div>
						<ArticleList limit={4} />
						<p className='section-more'>
							<Link className='text-link' to='/articles'>
								All articles
								<IconArrowUpRight size={16} aria-hidden='true' />
							</Link>
						</p>
					</div>
				</section>

				<SiteFooter />
			</div>

			<ProjectDetailModal project={selected} opened={!!selected} onClose={() => setSelected(null)} />
		</main>
	);
}
