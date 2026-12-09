import { memo } from 'react';

export type VisualKind = 'runway' | 'timeline' | 'retaining-wall';

/**
 * Anonymised illustrations for confidential projects. They suggest what the product
 * does without showing any client data or screens. They use currentColor and CSS
 * variables, so they follow the theme.
 */
function AbstractVisual({ kind, label }: { kind: VisualKind; label: string }) {
	return (
		<div className={`abstract abstract--${kind}`} role='img' aria-label={label}>
			{kind === 'runway' && <Runway />}
			{kind === 'timeline' && <Timeline />}
			{kind === 'retaining-wall' && <RetainingWall />}
			<span className='abstract__tag'>Confidential · illustrative</span>
		</div>
	);
}

/** Airport pavement: slab grid in perspective, centreline, inspected defects. */
function Runway() {
	const slabsX = 7;
	const slabsY = 9;
	// Simple perspective: rows get narrower towards the horizon.
	const row = (j: number) => {
		const t = j / slabsY;
		const y = 300 - Math.pow(t, 0.75) * 230;
		const half = 230 - t * 165;
		return { y, half };
	};
	const lines: JSX.Element[] = [];
	for (let j = 0; j <= slabsY; j++) {
		const { y, half } = row(j);
		lines.push(<line key={`h${j}`} x1={250 - half} y1={y} x2={250 + half} y2={y} />);
	}
	for (let i = 0; i <= slabsX; i++) {
		const t = i / slabsX;
		const a = row(0);
		const b = row(slabsY);
		lines.push(
			<line
				key={`v${i}`}
				x1={250 - a.half + t * a.half * 2}
				y1={a.y}
				x2={250 - b.half + t * b.half * 2}
				y2={b.y}
			/>,
		);
	}
	const defects = [
		{ i: 1.5, j: 1.4, s: 1 },
		{ i: 4.6, j: 2.6, s: 0.8 },
		{ i: 2.4, j: 5.2, s: 0.6 },
		{ i: 5.5, j: 6.4, s: 0.5 },
	].map(({ i, j, s }, k) => {
		const r = row(j);
		const x = 250 - r.half + (i / slabsX) * r.half * 2;
		return (
			<g key={k} className='abstract__accent'>
				<circle cx={x} cy={r.y} r={9 * s} fill='none' strokeWidth={1.5} />
				<circle cx={x} cy={r.y} r={3 * s} stroke='none' />
			</g>
		);
	});
	return (
		<svg viewBox='0 0 500 320' preserveAspectRatio='xMidYMid slice' aria-hidden='true'>
			<g stroke='currentColor' strokeOpacity={0.35} strokeWidth={1}>
				{lines}
			</g>
			<g stroke='currentColor' strokeOpacity={0.55} strokeWidth={2} strokeDasharray='10 12'>
				<line x1={250} y1={300} x2={250} y2={70} />
			</g>
			{defects}
		</svg>
	);
}

/** Cost-benefit analysis: stacked snapshot cards and a sensitivity (tornado) chart. */
function Timeline() {
	const bars = [0.92, 0.7, 0.55, 0.38, 0.26, 0.15];
	return (
		<svg viewBox='0 0 500 320' preserveAspectRatio='xMidYMid slice' aria-hidden='true'>
			{[0, 1, 2].map((k) => (
				<rect
					key={k}
					x={60 + k * 14}
					y={70 - k * 14}
					width={190}
					height={170}
					rx={12}
					fill='var(--bg-elev)'
					stroke='currentColor'
					strokeOpacity={0.25 + k * 0.15}
				/>
			))}
			<g stroke='currentColor' strokeOpacity={0.35}>
				{[0, 1, 2, 3].map((k) => (
					<line key={k} x1={108} x2={268} y1={70 + k * 32} y2={70 + k * 32} />
				))}
			</g>
			<polyline
				className='abstract__accent'
				fill='none'
				strokeWidth={2}
				points='108,160 140,132 172,142 204,104 236,96 268,64'
			/>
			<line x1={380} y1={60} x2={380} y2={270} stroke='currentColor' strokeOpacity={0.4} />
			{bars.map((b, k) => (
				<g key={k}>
					<rect
						x={380 - b * 90}
						y={70 + k * 32}
						width={b * 90}
						height={18}
						rx={3}
						fill='currentColor'
						fillOpacity={0.22}
					/>
					<rect
						className='abstract__accent-fill'
						x={380}
						y={70 + k * 32}
						width={b * 70}
						height={18}
						rx={3}
					/>
				</g>
			))}
		</svg>
	);
}

/** Embedded retaining walls in section: soil strata, two walls, a prop, excavation. */
function RetainingWall() {
	const strata = [
		{ y: 110, h: 50, o: 0.1 },
		{ y: 160, h: 60, o: 0.16 },
		{ y: 220, h: 100, o: 0.22 },
	];
	return (
		<svg viewBox='0 0 500 320' preserveAspectRatio='xMidYMid slice' aria-hidden='true'>
			{strata.map((s, k) => (
				<g key={k}>
					<rect x={0} y={s.y} width={500} height={s.h} fill='currentColor' fillOpacity={s.o} />
					<line x1={0} x2={500} y1={s.y} y2={s.y} stroke='currentColor' strokeOpacity={0.35} />
				</g>
			))}
			{/* Excavation between the walls */}
			<rect x={190} y={110} width={120} height={95} fill='var(--bg-elev)' />
			<line x1={190} x2={310} y1={205} y2={205} stroke='currentColor' strokeOpacity={0.5} />
			{/* Walls */}
			<rect x={182} y={96} width={8} height={174} fill='currentColor' fillOpacity={0.8} />
			<rect x={310} y={96} width={8} height={174} fill='currentColor' fillOpacity={0.8} />
			{/* Prop */}
			<line className='abstract__accent' x1={190} x2={310} y1={124} y2={124} strokeWidth={3} />
			{/* Earth pressure arrows */}
			<g className='abstract__accent' strokeWidth={1.5}>
				{[140, 170, 200, 230].map((y, k) => (
					<g key={y}>
						<line x1={120 + k * 10} x2={176} y1={y} y2={y} />
						<polyline points={`170,${y - 4} 176,${y} 170,${y + 4}`} fill='none' />
						<line x1={380 - k * 10} x2={324} y1={y} y2={y} />
						<polyline points={`330,${y - 4} 324,${y} 330,${y + 4}`} fill='none' />
					</g>
				))}
			</g>
		</svg>
	);
}

export default memo(AbstractVisual);
