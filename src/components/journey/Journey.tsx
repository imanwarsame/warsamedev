import { lazy, Suspense, useEffect, useState } from 'react';
import { isLowPowerDevice, supportsWebGL, usePrefersReducedMotion } from '../../lib/capabilities';

const JourneyScene = lazy(() => import('./JourneyScene'));

interface JourneyProps {
	dark: boolean;
	getProgress?: () => number;
	className?: string;
}

type IdleWindow = Window & {
	requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
	cancelIdleCallback?: (id: number) => void;
};

/**
 * Decides between the live journey and a still of its final frame.
 *
 * The scene is code-split and requested once the browser is idle. It runs wherever WebGL
 * does, except on low-power devices; with reduced motion it shows the finished route
 * without the camera's travel. Low-power devices and failed GPUs get the still.
 */
export default function Journey({ dark, getProgress, className = '' }: JourneyProps) {
	const reduced = usePrefersReducedMotion();
	const [capable] = useState(() => supportsWebGL() && !isLowPowerDevice());
	const [load, setLoad] = useState(false);
	const [ready, setReady] = useState(false);
	const [failed, setFailed] = useState(false);

	useEffect(() => {
		if (!capable) return;
		const w = window as IdleWindow;
		if (w.requestIdleCallback) {
			const id = w.requestIdleCallback(() => setLoad(true), { timeout: 600 });
			return () => w.cancelIdleCallback?.(id);
		}
		const id = window.setTimeout(() => setLoad(true), 150);
		return () => window.clearTimeout(id);
	}, [capable]);

	const live = capable && !failed;

	return (
		<div className={`journey ${className}`} data-mode={live ? 'live' : 'still'}>
			{(!live || (reduced && !ready)) && (
				<img
					className='journey__still'
					src={dark ? '/hero/journey-night.webp' : '/hero/journey-day.webp'}
					alt=''
					aria-hidden='true'
					decoding='async'
					draggable={false}
				/>
			)}
			{live && load && (
				<Suspense fallback={null}>
					<JourneyScene
						key={reduced ? 'still' : 'moving'}
						className={`journey__canvas ${ready ? 'is-ready' : ''}`}
						dark={dark}
						animate={!reduced}
						getProgress={getProgress}
						onReady={() => setReady(true)}
						onError={() => setFailed(true)}
					/>
				</Suspense>
			)}
		</div>
	);
}
