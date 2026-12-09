import { memo, useMemo } from 'react';
import { buildBridge, projectPoint } from './bridgeGeometry';

const WIDTH = 1000;
const HEIGHT = 640;

/**
 * Static drawing of the bridge, used when reduced motion is on, on low-power devices,
 * without WebGL, and while the 3D scene loads. Same geometry as the scene, projected once.
 */
function StructureFallback({ className }: { className?: string }) {
	const { lines, dots } = useMemo(() => {
		const { segments, nodes } = buildBridge();
		const lines = segments.map((s) => {
			const a = projectPoint(s.a, undefined, WIDTH, HEIGHT);
			const b = projectPoint(s.b, undefined, WIDTH, HEIGHT);
			// Fade members further from the viewer, like the scene's depth fog.
			const depth = (a.depth + b.depth) / 2;
			const fog = Math.min(1, Math.max(0.3, 1 - (depth - 14) / 9));
			return { a, b, opacity: s.weight * fog };
		});
		const dots = nodes.map((n) => projectPoint(n.p, undefined, WIDTH, HEIGHT));
		return { lines, dots };
	}, []);

	return (
		<svg
			className={className}
			viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
			preserveAspectRatio='xMidYMid meet'
			aria-hidden='true'
			focusable='false'
		>
			<g stroke='currentColor' strokeWidth={1.1} strokeLinecap='round' fill='none'>
				{lines.map((l, i) => (
					<line
						key={i}
						x1={l.a.x.toFixed(1)}
						y1={l.a.y.toFixed(1)}
						x2={l.b.x.toFixed(1)}
						y2={l.b.y.toFixed(1)}
						strokeOpacity={(l.opacity * 0.75).toFixed(2)}
					/>
				))}
			</g>
			<g fill='currentColor'>
				{dots.map((d, i) => (
					<circle key={i} cx={d.x.toFixed(1)} cy={d.y.toFixed(1)} r={2.4} fillOpacity={0.8} />
				))}
			</g>
		</svg>
	);
}

export default memo(StructureFallback);
