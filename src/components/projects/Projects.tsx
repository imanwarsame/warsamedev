import { Modal, Badge, Group } from '@mantine/core';
import {
	IconArrowUpRight,
	IconBrandGithub,
	IconX,
	IconPlayerPlay,
	IconArrowsMaximize,
} from '@tabler/icons-react';
import { useEffect, useRef, useState } from 'react';
import { hasFinePointer, prefersReducedMotion } from '../../lib/capabilities';
import { Link } from 'react-router-dom';
import { featuredProjects } from './ProjectsData';
import AbstractVisual from './AbstractVisual';
import type { VisualKind } from './AbstractVisual';
import TiltCard from '../ui/TiltCard';
import Reveal from '../ui/Reveal';
import SectionHeader from '../ui/SectionHeader';

export interface Project {
	title: string;
	imageUrl: string | null;
	webLink?: string | null;
	/** Text for the web link when it is not a live product, e.g. "Read on BBC News" */
	linkLabel?: string;
	githubLink?: string | null;
	description?: string;
	technologies?: string[];
	/** Video URL: a local mp4 or a YouTube link, shown in the details dialog */
	videoUrl?: string | null;
	/** Shown in Selected Work on the home page */
	featured?: boolean;
	/** Short kicker, e.g. "3D configurator · Client product" */
	category?: string;
	/** One or two short lines: what changed because this exists */
	outcome?: string;
	/** My role, in a few words */
	role?: string;
	/** Optional "under the hood" note: the engineering detail worth bragging about */
	/** One concrete figure */
	metric?: { value: string; label: string };
	/** Abstract illustration in place of a screenshot, for confidential work */
	visual?: VisualKind;
	confidential?: boolean;
	/** Short muted loop played in place of the still image */
	loopVideo?: string | null;
	/** URL that can be loaded inline as a live demo */
	liveEmbed?: string | null;
}

const isYouTubeUrl = (url: string) => url.includes('youtube.com') || url.includes('youtu.be');

const getYouTubeEmbedUrl = (url: string): string => {
	try {
		if (url.includes('youtube.com/watch?v=')) {
			const id = url.split('v=')[1]?.split('&')[0];
			if (id) return `https://www.youtube-nocookie.com/embed/${id}`;
		} else if (url.includes('youtu.be/')) {
			const id = url.split('youtu.be/')[1]?.split('?')[0];
			if (id) return `https://www.youtube-nocookie.com/embed/${id}`;
		}
	} catch {
		// fall through
	}
	return url;
};

const isInternal = (href: string) => href.startsWith('/');

/** `play()` as a promise that rejects when playback is refused, in every browser. */
const play = (video: HTMLVideoElement) => Promise.resolve().then(() => video.play());

/** A video the site hosts itself, which can play as a hover preview. */
const localVideo = (project: Project) =>
	project.videoUrl && !isYouTubeUrl(project.videoUrl) ? project.videoUrl : null;

/**
 * Plays the project's own video, muted, over its still while the pointer is on the card.
 * Mouse and trackpad only, and not with reduced motion. Nothing downloads until the first hover.
 */
function HoverPreview({ src, title }: { src: string; title: string }) {
	const ref = useRef<HTMLVideoElement>(null);
	const [enabled] = useState(() => hasFinePointer() && !prefersReducedMotion());
	const [playing, setPlaying] = useState(false);

	useEffect(() => {
		const video = ref.current;
		const target = video?.closest<HTMLElement>('.card, .feature__media');
		if (!enabled || !video || !target) return;

		const onEnter = () => {
			video.currentTime = 0;
			play(video).then(
				() => setPlaying(true),
				() => setPlaying(false),
			);
		};
		const onLeave = () => {
			video.pause();
			setPlaying(false);
		};
		target.addEventListener('pointerenter', onEnter);
		target.addEventListener('pointerleave', onLeave);
		return () => {
			target.removeEventListener('pointerenter', onEnter);
			target.removeEventListener('pointerleave', onLeave);
		};
	}, [enabled]);

	if (!enabled) return null;
	return (
		<video
			ref={ref}
			className={`media__fill media__preview ${playing ? 'is-playing' : ''}`}
			src={src}
			muted
			loop
			playsInline
			preload='none'
			aria-hidden='true'
			tabIndex={-1}
			title={`${title} preview`}
		/>
	);
}

/** Still, loop or abstract illustration, in a fixed aspect ratio. */
export function ProjectMedia({
	project,
	priority = false,
	hoverPreview = false,
}: {
	project: Project;
	priority?: boolean;
	/** Play the project's own video while the card is hovered (desktop only) */
	hoverPreview?: boolean;
}) {
	if (project.visual) {
		return <AbstractVisual kind={project.visual} label={`Illustration for ${project.title}`} />;
	}
	if (project.loopVideo) {
		return (
			<video
				className='media__fill'
				src={project.loopVideo}
				poster={project.imageUrl ?? undefined}
				muted
				loop
				playsInline
				autoPlay
				preload='none'
				aria-label={`${project.title} in use`}
			/>
		);
	}
	if (project.imageUrl) {
		const preview = localVideo(project);
		return (
			<>
				<img
					className='media__fill'
					src={project.imageUrl}
					alt={`${project.title} screenshot`}
					loading={priority ? 'eager' : 'lazy'}
					decoding='async'
					width={1200}
					height={750}
				/>
				{preview && hoverPreview && <HoverPreview src={preview} title={project.title} />}
			</>
		);
	}
	return <div className='media__fill media__empty'>{project.title}</div>;
}

export function ProjectLinks({
	project,
	compact = false,
}: {
	project: Project;
	compact?: boolean;
}) {
	return (
		<>
			{project.webLink && (
				<a
					className={`link-pill ${compact ? 'link-pill--compact' : ''}`}
					href={project.webLink}
					{...(isInternal(project.webLink)
						? {}
						: { target: '_blank', rel: 'noopener noreferrer' })}
					onClick={(e) => e.stopPropagation()}
				>
					{project.linkLabel ?? (isInternal(project.webLink) ? 'Open' : 'Visit live')}
					<IconArrowUpRight size={16} aria-hidden='true' />
					{!isInternal(project.webLink) && (
						<span className='visually-hidden'> (opens in a new tab)</span>
					)}
				</a>
			)}
			{project.githubLink && (
				<a
					className={`link-pill link-pill--quiet ${compact ? 'link-pill--compact' : ''}`}
					href={project.githubLink}
					target='_blank'
					rel='noopener noreferrer'
					onClick={(e) => e.stopPropagation()}
				>
					<IconBrandGithub size={16} aria-hidden='true' />
					Code
					<span className='visually-hidden'> (opens in a new tab)</span>
				</a>
			)}
		</>
	);
}

/**
 * Starts as soon as the dialog opens. Opening it was a click, so sound is usually allowed;
 * if the browser still refuses, it plays muted and the viewer can turn the sound on.
 */
function AutoplayVideo({ src, poster }: { src: string; poster: string | null }) {
	const ref = useRef<HTMLVideoElement>(null);

	useEffect(() => {
		const video = ref.current;
		if (!video) return;
		play(video).catch(() => {
			video.muted = true;
			play(video).catch(() => {});
		});
	}, [src]);

	return (
		<video ref={ref} controls playsInline preload='auto' poster={poster ?? undefined}>
			<source src={src} type='video/mp4' />
		</video>
	);
}

interface ProjectDetailModalProps {
	project: Project | null;
	opened: boolean;
	onClose: () => void;
}

export function ProjectDetailModal({ project, opened, onClose }: ProjectDetailModalProps) {
	if (!project) return null;

	return (
		<Modal
			opened={opened}
			onClose={onClose}
			size='xl'
			padding={0}
			radius='lg'
			centered
			withCloseButton={false}
			zIndex={1200}
			overlayProps={{ backgroundOpacity: 0.55, blur: 6 }}
			classNames={{ content: 'detail' }}
			aria-labelledby='project-detail-title'
		>
			<div className='detail__media'>
				{project.videoUrl ? (
					isYouTubeUrl(project.videoUrl) ? (
						<iframe
							src={`${getYouTubeEmbedUrl(project.videoUrl)}?autoplay=1&playsinline=1`}
							title={`${project.title} video`}
							allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture'
							allowFullScreen
							loading='lazy'
						/>
					) : (
						<AutoplayVideo src={project.videoUrl} poster={project.imageUrl} />
					)
				) : (
					<ProjectMedia project={project} priority />
				)}
			</div>
			<div className='detail__body'>
				<div className='detail__head'>
					<div>
						{project.category && <p className='kicker'>{project.category}</p>}
						<h2 className='detail__title' id='project-detail-title'>
							{project.title}
						</h2>
					</div>
					<button className='icon-button' onClick={onClose} aria-label='Close project details'>
						<IconX size={20} />
					</button>
				</div>

				{(project.role || project.metric) && (
					<dl className='facts'>
						{project.role && (
							<div>
								<dt>Role</dt>
								<dd>{project.role}</dd>
							</div>
						)}
						{project.metric && (
							<div>
								<dt>Scale</dt>
								<dd>
									<strong>{project.metric.value}</strong> {project.metric.label}
								</dd>
							</div>
						)}
					</dl>
				)}

				{project.description && <p className='detail__text'>{project.description}</p>}


				{project.technologies && (
					<Group gap={6} mt='md'>
						{project.technologies.map((tech) => (
							<Badge key={tech} variant='outline' radius='sm' size='md' className='tech-badge'>
								{tech}
							</Badge>
						))}
					</Group>
				)}

				<div className='detail__actions'>
					<ProjectLinks project={project} />
				</div>
			</div>
		</Modal>
	);
}

/** Large feature row: big media with an optional live demo, then outcome, role and metric. */
function FeatureRow({
	project,
	index,
	onOpen,
}: {
	project: Project;
	index: number;
	onOpen: (p: Project) => void;
}) {
	const [live, setLive] = useState(false);

	return (
		<Reveal as='article' className={`feature ${index % 2 ? 'feature--flip' : ''}`}>
			<TiltCard className='feature__media media' max={3}>
				{live && project.liveEmbed ? (
					<>
						<iframe
							className='media__fill'
							src={project.liveEmbed}
							title={`${project.title}, live demo`}
							loading='lazy'
							sandbox='allow-scripts allow-same-origin allow-popups'
						/>
						<button className='media__chip' onClick={() => setLive(false)}>
							<IconX size={14} aria-hidden='true' /> Close demo
						</button>
					</>
				) : (
					<>
						<button
							className='media__hit'
							onClick={() => onOpen(project)}
							aria-label={`Open details for ${project.title}`}
						>
							<ProjectMedia project={project} priority={index === 0} hoverPreview />
						</button>
						{project.liveEmbed && (
							<button className='media__chip media__chip--live' onClick={() => setLive(true)}>
								<IconPlayerPlay size={14} aria-hidden='true' /> Try it live
							</button>
						)}
					</>
				)}
			</TiltCard>

			<div className='feature__body'>
				<p className='kicker'>
					<span className='kicker__index'>{String(index + 1).padStart(2, '0')}</span>
					{project.category}
				</p>
				<h3 className='feature__title'>{project.title}</h3>
				{project.outcome && <p className='feature__outcome'>{project.outcome}</p>}

				<dl className='facts'>
					{project.metric && (
						<div className='facts__metric'>
							<dt className='visually-hidden'>Scale</dt>
							<dd>
								<strong>{project.metric.value}</strong>
								<span>{project.metric.label}</span>
							</dd>
						</div>
					)}
					{project.role && (
						<div>
							<dt>Role</dt>
							<dd>{project.role}</dd>
						</div>
					)}
				</dl>

				<div className='feature__actions'>
					<ProjectLinks project={project} />
					<button className='link-pill link-pill--quiet' onClick={() => onOpen(project)}>
						<IconArrowsMaximize size={16} aria-hidden='true' />
						Details
					</button>
				</div>
			</div>
		</Reveal>
	);
}

/** Compact card: used for the rest of the flagships and on the More page. */
export function ProjectCard({
	project,
	onOpen,
	showMetric = true,
	delay = 0,
}: {
	project: Project;
	onOpen: (p: Project) => void;
	showMetric?: boolean;
	delay?: number;
}) {
	return (
		<Reveal className='card-wrap' delay={delay}>
			<TiltCard as='article' className='card'>
				<div className='card__media media'>
					<ProjectMedia project={project} hoverPreview />
				</div>
				<div className='card__body'>
					{project.category && <p className='kicker'>{project.category}</p>}
					<h3 className='card__title'>
						<button className='card__hit' onClick={() => onOpen(project)}>
							{project.title}
						</button>
					</h3>
					{showMetric && project.metric ? (
						<p className='card__metric'>
							<strong>{project.metric.value}</strong> {project.metric.label}
						</p>
					) : (
						project.description && <p className='card__text'>{project.description}</p>
					)}
					{showMetric && project.role && <p className='card__role'>{project.role}</p>}
					<div className='card__actions'>
						<ProjectLinks project={project} compact />
					</div>
				</div>
			</TiltCard>
		</Reveal>
	);
}

export default function Projects() {
	const [selected, setSelected] = useState<Project | null>(null);
	const open = (p: Project) => setSelected(p);
	// The first two lead as large rows; the rest sit in a grid beneath.
	const lead = featuredProjects.slice(0, 2);
	const rest = featuredProjects.slice(2);

	return (
		<section id='work' className='section' aria-labelledby='work-title'>
			<div className='shell'>
				<SectionHeader
					id='work-title'
					index='01'
					label='Selected work'
					title='Products I’ve led, engineered and shipped.'
					intro='Five projects from seven years of delivery. Live, in use or under construction.'
				/>

				<div className='features'>
					{lead.map((p, i) => (
						<FeatureRow key={p.title} project={p} index={i} onOpen={open} />
					))}
				</div>

				<div className='card-grid card-grid--3'>
					{rest.map((p, i) => (
						<ProjectCard key={p.title} project={p} onOpen={open} delay={i * 80} />
					))}
				</div>

				<p className='section-more'>
					<Link className='text-link' to='/more'>
						Side projects, writing and more
						<IconArrowUpRight size={16} aria-hidden='true' />
					</Link>
				</p>
			</div>

			<ProjectDetailModal
				project={selected}
				opened={!!selected}
				onClose={() => setSelected(null)}
			/>
		</section>
	);
}
