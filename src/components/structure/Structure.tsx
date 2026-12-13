import { lazy, Suspense, useEffect, useState } from 'react';
import StructureFallback from './StructureFallback';
import { isLowPowerDevice, supportsWebGL, usePrefersReducedMotion } from '../../lib/capabilities';

const StructureScene = lazy(() => import('./StructureScene'));

interface StructureProps {
	dark: boolean;
	getProgress?: () => number;
	className?: string;
}

type IdleWindow = Window & {
	requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
	cancelIdleCallback?: (id: number) => void;
};

/**
 * Decides between the live 3D North Sea relief and a still image of it.
 *
 * The scene is code-split and requested once the browser is idle. It runs wherever WebGL
 * does, except on low-power devices; with reduced motion it is drawn still, without the
 * build-up or drift. Low-power devices, and anyone whose GPU refuses, get the image.
 */
export default function Structure({ dark, getProgress, className = '' }: StructureProps) {
	const reduced = usePrefersReducedMotion();
	const [capable] = useState(() => supportsWebGL() && !isLowPowerDevice());
	const [load, setLoad] = useState(false);
	const [ready, setReady] = useState(false);
	const [failed, setFailed] = useState(false);

	useEffect(() => {
		if (!capable) return;
		const w = window as IdleWindow;
		if (w.requestIdleCallback) {
			const id = w.requestIdleCallback(() => setLoad(true), { timeout: 800 });
			return () => w.cancelIdleCallback?.(id);
		}
		const id = window.setTimeout(() => setLoad(true), 200);
		return () => window.clearTimeout(id);
	}, [capable]);

	const live = capable && !failed;

	return (
		<div className={`structure ${className}`} data-mode={live ? 'live' : 'static'}>
			{(!live || (reduced && !ready)) && (
				<StructureFallback dark={dark} className='structure__still' />
			)}
			{live && load && (
				<Suspense fallback={null}>
					<StructureScene
						key={reduced ? 'still' : 'moving'}
						className={`structure__canvas ${ready ? 'is-ready' : ''}`}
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
