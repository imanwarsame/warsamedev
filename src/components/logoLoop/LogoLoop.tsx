/* eslint-disable react/prop-types */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import './LogoLoop.css';

export type LogoItem =
	| {
			node: React.ReactNode;
			href?: string;
			title?: string;
			ariaLabel?: string;
			// eslint-disable-next-line no-mixed-spaces-and-tabs
	  }
	| {
			src: string;
			alt?: string;
			href?: string;
			title?: string;
			srcSet?: string;
			sizes?: string;
			width?: number;
			height?: number;
			// eslint-disable-next-line no-mixed-spaces-and-tabs
	  };

export interface LogoLoopProps {
	logos: LogoItem[];
	speed?: number;
	direction?: 'left' | 'right';
	width?: number | string;
	logoHeight?: number;
	gap?: number;
	pauseOnHover?: boolean;
	fadeOut?: boolean;
	fadeOutColor?: string;
	scaleOnHover?: boolean;
	ariaLabel?: string;
	className?: string;
	style?: React.CSSProperties;
}

const ANIMATION_CONFIG = {
	SMOOTH_TAU: 0.25,
	MIN_COPIES: 2,
	COPY_HEADROOM: 2,
} as const;

const toCssLength = (value?: number | string): string | undefined =>
	typeof value === 'number' ? `${value}px` : value ?? undefined;

const useResizeObserver = (
	callback: () => void,
	elements: Array<React.RefObject<Element | null>>,
	dependencies: React.DependencyList,
) => {
	useEffect(() => {
		if (!window.ResizeObserver) {
			const handleResize = () => callback();
			window.addEventListener('resize', handleResize);
			callback();
			return () => window.removeEventListener('resize', handleResize);
		}

		const observers = elements.map((ref) => {
			if (!ref.current) return null;
			const observer = new ResizeObserver(callback);
			observer.observe(ref.current);
			return observer;
		});

		callback();

		return () => {
			observers.forEach((observer) => observer?.disconnect());
		};
	}, dependencies);
};

const useImageLoader = (
	seqRef: React.RefObject<HTMLUListElement | null>,
	onLoad: () => void,
	dependencies: React.DependencyList,
) => {
	useEffect(() => {
		const images = seqRef.current?.querySelectorAll('img') ?? [];

		if (images.length === 0) {
			onLoad();
			return;
		}

		let remainingImages = images.length;
		const handleImageLoad = () => {
			remainingImages -= 1;
			if (remainingImages === 0) {
				onLoad();
			}
		};

		images.forEach((img) => {
			const htmlImg = img as HTMLImageElement;
			if (htmlImg.complete) {
				handleImageLoad();
			} else {
				htmlImg.addEventListener('load', handleImageLoad, { once: true });
				htmlImg.addEventListener('error', handleImageLoad, { once: true });
			}
		});

		return () => {
			images.forEach((img) => {
				img.removeEventListener('load', handleImageLoad);
				img.removeEventListener('error', handleImageLoad);
			});
		};
	}, dependencies);
};

const useAnimationLoop = (
	containerRef: React.RefObject<HTMLDivElement | null>,
	trackRef: React.RefObject<HTMLDivElement | null>,
	targetVelocity: number,
	seqWidth: number,
	isHovered: boolean,
	pauseOnHover: boolean,
) => {
	const offsetRef = useRef(0);
	const velocityRef = useRef(0);

	// Keep the latest values in refs so the rAF loop never has to be torn down and
	// restarted (restarting caused a visible hitch on hover and on resize).
	const targetRef = useRef(targetVelocity);
	const seqWidthRef = useRef(seqWidth);
	targetRef.current = pauseOnHover && isHovered ? 0 : targetVelocity;
	seqWidthRef.current = seqWidth;

	useEffect(() => {
		const track = trackRef.current;
		const container = containerRef.current;
		if (!track || !container) return;

		const reducedMotion =
			typeof window.matchMedia === 'function' &&
			window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (reducedMotion) return;

		let rafId: number | null = null;
		let lastTimestamp: number | null = null;

		const animate = (timestamp: number) => {
			if (lastTimestamp === null) lastTimestamp = timestamp;
			const deltaTime = Math.min(Math.max(timestamp - lastTimestamp, 0), 50) / 1000;
			lastTimestamp = timestamp;

			const easingFactor = 1 - Math.exp(-deltaTime / ANIMATION_CONFIG.SMOOTH_TAU);
			velocityRef.current += (targetRef.current - velocityRef.current) * easingFactor;

			const width = seqWidthRef.current;
			if (width > 0) {
				let nextOffset = (offsetRef.current + velocityRef.current * deltaTime) % width;
				if (nextOffset < 0) nextOffset += width;
				offsetRef.current = nextOffset;
				track.style.transform = `translate3d(${-nextOffset}px, 0, 0)`;
			}

			rafId = requestAnimationFrame(animate);
		};

		const start = () => {
			if (rafId !== null) return;
			lastTimestamp = null;
			rafId = requestAnimationFrame(animate);
		};

		const stop = () => {
			if (rafId !== null) cancelAnimationFrame(rafId);
			rafId = null;
		};

		// Only animate while the loop is on screen.
		let observer: IntersectionObserver | null = null;
		if (typeof IntersectionObserver !== 'undefined') {
			observer = new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop()), {
				rootMargin: '100px',
			});
			observer.observe(container);
		} else {
			start();
		}

		return () => {
			observer?.disconnect();
			stop();
		};
	}, []);
};

export const LogoLoop = React.memo<LogoLoopProps>(
	({
		logos,
		speed = 120,
		direction = 'left',
		width = '100%',
		logoHeight = 28,
		gap = 32,
		pauseOnHover = true,
		fadeOut = false,
		fadeOutColor,
		scaleOnHover = false,
		ariaLabel = 'Partner logos',
		className,
		style,
	}) => {
		const containerRef = useRef<HTMLDivElement>(null);
		const trackRef = useRef<HTMLDivElement>(null);
		const seqRef = useRef<HTMLUListElement>(null);

		const [seqWidth, setSeqWidth] = useState<number>(0);
		const [copyCount, setCopyCount] = useState<number>(ANIMATION_CONFIG.MIN_COPIES);
		const [isHovered, setIsHovered] = useState<boolean>(false);

		const targetVelocity = useMemo(() => {
			const magnitude = Math.abs(speed);
			const directionMultiplier = direction === 'left' ? 1 : -1;
			const speedMultiplier = speed < 0 ? -1 : 1;
			return magnitude * directionMultiplier * speedMultiplier;
		}, [speed, direction]);

		const updateDimensions = useCallback(() => {
			const containerWidth = containerRef.current?.clientWidth ?? 0;
			const sequenceEl = seqRef.current;
			if (!sequenceEl) return;

			const sequenceWidth = sequenceEl.getBoundingClientRect().width;
			if (sequenceWidth <= 0) return;

			// The distance one copy travels before the loop repeats is its own width plus the
			// gap separating it from the next copy. Measuring the real spacing between the first
			// two copies keeps sub-pixel precision; rounding or ignoring the gap made the loop
			// jump every time it wrapped around.
			const nextEl = sequenceEl.nextElementSibling as HTMLElement | null;
			const loopWidth = nextEl
				? nextEl.getBoundingClientRect().left - sequenceEl.getBoundingClientRect().left
				: sequenceWidth + gap;

			const copiesNeeded =
				Math.ceil(containerWidth / sequenceWidth) + ANIMATION_CONFIG.COPY_HEADROOM;

			setSeqWidth((prev) => (Math.abs(prev - loopWidth) > 0.01 ? loopWidth : prev));
			setCopyCount(Math.max(ANIMATION_CONFIG.MIN_COPIES, copiesNeeded));
		}, [gap]);

		useResizeObserver(
			updateDimensions,
			[containerRef, seqRef],
			[logos, gap, logoHeight, copyCount],
		);

		useImageLoader(seqRef, updateDimensions, [logos, gap, logoHeight]);

		useAnimationLoop(containerRef, trackRef, targetVelocity, seqWidth, isHovered, pauseOnHover);

		const cssVariables = useMemo(
			() =>
				({
					'--logoloop-gap': `${gap}px`,
					'--logoloop-logoHeight': `${logoHeight}px`,
					...(fadeOutColor && { '--logoloop-fadeColor': fadeOutColor }),
				}) as React.CSSProperties,
			[gap, logoHeight, fadeOutColor],
		);

		const rootClassName = useMemo(
			() =>
				[
					'logoloop',
					fadeOut && 'logoloop--fade',
					scaleOnHover && 'logoloop--scale-hover',
					className,
				]
					.filter(Boolean)
					.join(' '),
			[fadeOut, scaleOnHover, className],
		);

		const handleMouseEnter = useCallback(() => {
			if (pauseOnHover) setIsHovered(true);
		}, [pauseOnHover]);

		const handleMouseLeave = useCallback(() => {
			if (pauseOnHover) setIsHovered(false);
		}, [pauseOnHover]);

		const renderLogoItem = useCallback((item: LogoItem, key: React.Key) => {
			const isNodeItem = 'node' in item;

			const content = isNodeItem ? (
				<span className='logoloop__node' aria-hidden={!!item.href && !item.ariaLabel}>
					{item.node}
				</span>
			) : (
				<img
					src={item.src}
					srcSet={item.srcSet}
					sizes={item.sizes}
					width={item.width}
					height={item.height}
					alt={item.alt ?? ''}
					title={item.title}
					loading='lazy'
					decoding='async'
					draggable={false}
				/>
			);

			const itemAriaLabel = isNodeItem ? item.ariaLabel ?? item.title : item.alt ?? item.title;

			const itemContent = item.href ? (
				<a
					className='logoloop__link'
					href={item.href}
					aria-label={itemAriaLabel || 'logo link'}
					target='_blank'
					rel='noreferrer noopener'
				>
					{content}
				</a>
			) : (
				content
			);

			return (
				<li className='logoloop__item' key={key} role='listitem'>
					{itemContent}
				</li>
			);
		}, []);

		const logoLists = useMemo(
			() =>
				Array.from({ length: copyCount }, (_, copyIndex) => (
					<ul
						className='logoloop__list'
						key={`copy-${copyIndex}`}
						role='list'
						aria-hidden={copyIndex > 0}
						ref={copyIndex === 0 ? seqRef : undefined}
					>
						{logos.map((item, itemIndex) => renderLogoItem(item, `${copyIndex}-${itemIndex}`))}
					</ul>
				)),
			[copyCount, logos, renderLogoItem],
		);

		const containerStyle = useMemo(
			(): React.CSSProperties => ({
				width: toCssLength(width) ?? '100%',
				...cssVariables,
				...style,
			}),
			[width, cssVariables, style],
		);

		return (
			<div
				ref={containerRef}
				className={rootClassName}
				style={containerStyle}
				role='region'
				aria-label={ariaLabel}
				onMouseEnter={handleMouseEnter}
				onMouseLeave={handleMouseLeave}
			>
				<div className='logoloop__track' ref={trackRef}>
					{logoLists}
				</div>
			</div>
		);
	},
);

LogoLoop.displayName = 'LogoLoop';

export default LogoLoop;
