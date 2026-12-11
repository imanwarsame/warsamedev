import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Modal } from '@mantine/core';
import { IconChevronLeft, IconChevronRight, IconX } from '@tabler/icons-react';
import { photos } from './PhotographyData';
import type { Photo } from './PhotographyData';
import SiteFooter from '../ui/SiteFooter';

function useColumnCount() {
	const get = () => (window.innerWidth < 640 ? 1 : window.innerWidth < 1100 ? 2 : 3);
	const [count, setCount] = useState(get);
	useEffect(() => {
		const onResize = () => setCount(get());
		window.addEventListener('resize', onResize);
		return () => window.removeEventListener('resize', onResize);
	}, []);
	return count;
}

/** One thumbnail: fades in once loaded, opens the lightbox. */
function PhotoTile({ photo, index, onOpen }: { photo: Photo; index: number; onOpen: (i: number) => void }) {
	const [loaded, setLoaded] = useState(false);
	return (
		<button
			type='button'
			className={`gallery__tile ${loaded ? 'is-loaded' : ''}`}
			onClick={() => onOpen(index)}
			aria-label={photo.title ? `Open ${photo.title}` : `Open photo ${photo.id} of ${photos.length}`}
			style={{ aspectRatio: `${photo.width} / ${photo.height}` }}
		>
			<img
				src={photo.thumb}
				alt=''
				width={photo.width}
				height={photo.height}
				loading={index < 3 ? 'eager' : 'lazy'}
				decoding='async'
				onLoad={() => setLoaded(true)}
			/>
			{photo.title && <span className='gallery__caption'>{photo.title}</span>}
		</button>
	);
}

export default function Photography() {
	const columnCount = useColumnCount();
	const [open, setOpen] = useState<number | null>(null);
	const touchStart = useRef<number | null>(null);

	// Masonry: place each photo in the currently shortest column, preserving reading order.
	const columns = useMemo(() => {
		const cols: { photo: Photo; index: number }[][] = Array.from({ length: columnCount }, () => []);
		const heights = new Array(columnCount).fill(0);
		photos.forEach((photo, index) => {
			const shortest = heights.indexOf(Math.min(...heights));
			cols[shortest].push({ photo, index });
			heights[shortest] += photo.height / photo.width;
		});
		return cols;
	}, [columnCount]);

	const close = () => setOpen(null);
	const step = useCallback(
		(delta: number) => setOpen((i) => (i === null ? i : (i + delta + photos.length) % photos.length)),
		[],
	);

	useEffect(() => {
		if (open === null) return;
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'ArrowRight') step(1);
			else if (e.key === 'ArrowLeft') step(-1);
		};
		window.addEventListener('keydown', onKey);
		// Warm the neighbours so stepping feels instant.
		[1, -1].forEach((d) => {
			const img = new Image();
			img.src = photos[(open + d + photos.length) % photos.length].src;
		});
		return () => window.removeEventListener('keydown', onKey);
	}, [open, step]);

	const current = open !== null ? photos[open] : null;

	return (
		<main className='page'>
			<div className='shell shell--wide'>
				<header className='page__header'>
					<p className='eyebrow'>Photography</p>
					<h1 className='page__title'>Architecture and places, through my lens.</h1>
					<p className='section-intro'>
						Buildings, structures and streets from London to Tokyo. {photos.length} photographs.
					</p>
				</header>

				<div className='gallery'>
					{columns.map((col, c) => (
						<div className='gallery__column' key={c}>
							{col.map(({ photo, index }) => (
								<PhotoTile key={photo.id} photo={photo} index={index} onOpen={setOpen} />
							))}
						</div>
					))}
				</div>

				<SiteFooter />
			</div>

			<Modal
				opened={current !== null}
				onClose={close}
				fullScreen
				withCloseButton={false}
				padding={0}
				zIndex={1200}
				transitionProps={{ transition: 'fade', duration: 200 }}
				classNames={{ content: 'lightbox', body: 'lightbox__body' }}
				aria-label='Photo viewer'
			>
				{current && (
					<div
						className='lightbox__stage'
						onTouchStart={(e) => (touchStart.current = e.touches[0].clientX)}
						onTouchEnd={(e) => {
							if (touchStart.current === null) return;
							const dx = e.changedTouches[0].clientX - touchStart.current;
							if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
							touchStart.current = null;
						}}
					>
						<img
							key={current.id}
							className='lightbox__image'
							src={current.src}
							alt={current.title || `Photo ${current.id}`}
							width={current.width}
							height={current.height}
						/>
						<div className='lightbox__bar'>
							<span className='lightbox__count'>
								{current.title && `${current.title} · `}
								{(open ?? 0) + 1} / {photos.length}
							</span>
							<div className='lightbox__controls'>
								<button type='button' className='lightbox__button' onClick={() => step(-1)} aria-label='Previous photo'>
									<IconChevronLeft size={22} />
								</button>
								<button type='button' className='lightbox__button' onClick={() => step(1)} aria-label='Next photo'>
									<IconChevronRight size={22} />
								</button>
								<button type='button' className='lightbox__button' onClick={close} aria-label='Close photo viewer'>
									<IconX size={22} />
								</button>
							</div>
						</div>
					</div>
				)}
			</Modal>
		</main>
	);
}
