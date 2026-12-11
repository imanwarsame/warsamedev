import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import { IconArrowLeft, IconArrowRight } from '@tabler/icons-react';
import { useArticles } from '../../hooks/useArticles';
import { formatArticleDate } from './ArticleList';
import SiteFooter from '../ui/SiteFooter';

type Status = 'loading' | 'ready' | 'error';

/** Splits the first `# Heading` out of the markdown so it can be set as the page title. */
export function splitTitle(markdown: string): { title: string; body: string } {
	const lines = markdown.split('\n');
	const i = lines.findIndex((l) => l.startsWith('# '));
	if (i === -1) return { title: '', body: markdown.trim() };
	return {
		title: lines[i].replace(/^#\s+/, ''),
		body: lines
			.filter((_, n) => n !== i)
			.join('\n')
			.trim(),
	};
}

const readingMinutes = (text: string) =>
	Math.max(1, Math.round(text.split(/\s+/).filter(Boolean).length / 220));

export default function MDPage({ fileName }: { fileName: string }) {
	const [content, setContent] = useState('');
	const [status, setStatus] = useState<Status>('loading');
	const progressRef = useRef<HTMLDivElement>(null);
	const { articles } = useArticles();

	useEffect(() => {
		let cancelled = false;
		setStatus('loading');
		fetch(`/articles/${fileName}.md`)
			.then((res) => {
				if (!res.ok) throw new Error(`HTTP ${res.status}`);
				return res.text();
			})
			.then((text) => {
				if (cancelled) return;
				setContent(text);
				setStatus('ready');
			})
			.catch(() => !cancelled && setStatus('error'));
		return () => {
			cancelled = true;
		};
	}, [fileName]);

	// Reading progress: a hairline under the nav that fills as you read.
	useEffect(() => {
		const bar = progressRef.current;
		if (!bar) return;
		let raf = 0;
		const update = () => {
			raf = 0;
			const max = document.documentElement.scrollHeight - window.innerHeight;
			bar.style.transform = `scaleX(${max > 0 ? Math.min(1, window.scrollY / max) : 0})`;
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
	}, [status]);

	const sorted = [...articles].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
	const index = sorted.findIndex((a) => a.mdFile === fileName);
	const article = index >= 0 ? sorted[index] : undefined;
	const newer = index > 0 ? sorted[index - 1] : undefined;
	const older = index >= 0 && index < sorted.length - 1 ? sorted[index + 1] : undefined;

	const { title, body } = splitTitle(content);

	return (
		<main className='page article'>
			<div className='reading-progress' ref={progressRef} aria-hidden='true' />
			<div className='shell shell--narrow'>
				<Link to='/articles' className='text-link back-link'>
					<IconArrowLeft size={16} aria-hidden='true' />
					All writing
				</Link>

				{status === 'loading' && (
					<div className='article__skeleton' aria-busy='true' aria-label='Loading article'>
						<span />
						<span />
						<span />
					</div>
				)}

				{status === 'error' && (
					<div className='article__error' role='alert'>
						<h1 className='page__title'>This article didn’t load.</h1>
						<p className='section-intro'>Please refresh the page, or browse the other articles.</p>
					</div>
				)}

				{status === 'ready' && (
					<article>
						<header className='article__header'>
							<p className='eyebrow'>
								{article && <time dateTime={article.date}>{formatArticleDate(article.date, 'long')}</time>}
								{article && <span aria-hidden='true'>·</span>}
								{readingMinutes(body)} min read
							</p>
							{title && <h1 className='article__title'>{title}</h1>}
						</header>
						<div className='prose'>
							<ReactMarkdown>{body}</ReactMarkdown>
						</div>
					</article>
				)}

				{(newer || older) && (
					<nav className='article__pager' aria-label='More articles'>
						{older ? (
							<Link to={older.url} className='pager-link'>
								<span className='pager-link__label'>
									<IconArrowLeft size={14} aria-hidden='true' /> Older
								</span>
								<span className='pager-link__title'>{older.title}</span>
							</Link>
						) : (
							<span />
						)}
						{newer && (
							<Link to={newer.url} className='pager-link pager-link--next'>
								<span className='pager-link__label'>
									Newer <IconArrowRight size={14} aria-hidden='true' />
								</span>
								<span className='pager-link__title'>{newer.title}</span>
							</Link>
						)}
					</nav>
				)}

				<SiteFooter />
			</div>
		</main>
	);
}
