import { lazy, Suspense, useEffect, useState } from 'react';
import StructureFallback from './StructureFallback';
import { useRichMotion } from '../../lib/capabilities';

const StructureScene = lazy(() => import('./StructureScene'));

interface StructureProps {
	color: [number, number, number];
	gain?: number;
	getProgress?: () => number;
	className?: string;
}

type IdleWindow = Window & {
	requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
	cancelIdleCallback?: (id: number) => void;
};

/**
 * Decides between the live 3D skyline model and its static drawing.
 *
 * The 3D scene is code-split and only requested once the browser is idle, and only when
 * motion is welcome, the device is not low-power and WebGL is available. Everyone else,
 * and anyone whose GPU refuses, gets the static SVG with the same form.
 */
export default function Structure({ color, gain, getProgress, className = '' }: StructureProps) {
	const rich = useRichMotion();
	const [load, setLoad] = useState(false);
	const [ready, setReady] = useState(false);
	const [failed, setFailed] = useState(false);

	useEffect(() => {
		if (!rich) return;
		const w = window as IdleWindow;
		if (w.requestIdleCallback) {
			const id = w.requestIdleCallback(() => setLoad(true), { timeout: 1500 });
			return () => w.cancelIdleCallback?.(id);
		}
		const id = window.setTimeout(() => setLoad(true), 400);
		return () => window.clearTimeout(id);
	}, [rich]);

	const live = rich && !failed;

	return (
		<div className={`structure ${className}`} data-mode={live ? 'live' : 'static'}>
			{/* The live scene draws itself in from nothing, so it needs no placeholder. */}
			{!live && <StructureFallback className='structure__drawing' />}
			{live && load && (
				<Suspense fallback={null}>
					<StructureScene
						className={`structure__canvas ${ready ? 'is-ready' : ''}`}
						color={color}
						gain={gain}
						getProgress={getProgress}
						onReady={() => setReady(true)}
						onError={() => setFailed(true)}
					/>
				</Suspense>
			)}
		</div>
	);
}
