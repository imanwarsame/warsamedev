import { Link } from 'react-router-dom';
import { IconArrowRight } from '@tabler/icons-react';
import { useArticles } from '../../hooks/useArticles';

export const formatArticleDate = (iso: string, month: 'short' | 'long' = 'short') =>
	new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month, year: 'numeric' });

/** Newest-first list of articles as calm, full-width rows. */
export default function ArticleList({ limit }: { limit?: number }) {
	const { articles, loading } = useArticles();
	const sorted = [...articles]
		.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
		.slice(0, limit);

	if (loading) {
		return (
			<ul className='article-list' aria-busy='true' aria-label='Loading articles'>
				{Array.from({ length: limit ?? 4 }, (_, i) => (
					<li key={i} className='article-row article-row--skeleton' />
				))}
			</ul>
		);
	}

	return (
		<ul className='article-list'>
			{sorted.map((a) => (
				<li key={a.id}>
					<Link to={a.url} className='article-row'>
						<time className='article-row__date' dateTime={a.date}>
							{formatArticleDate(a.date)}
						</time>
						<span className='article-row__title'>{a.title}</span>
						<IconArrowRight className='article-row__arrow' size={18} aria-hidden='true' />
					</Link>
				</li>
			))}
		</ul>
	);
}
