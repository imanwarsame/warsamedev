import { memo } from 'react';

/**
 * Still renders of the North Sea relief, for low-power devices and browsers without WebGL.
 * Captured from the live scene; see __captureHero in StructureScene.tsx.
 */
function StructureFallback({ dark, className }: { dark: boolean; className?: string }) {
	return (
		<img
			className={className}
			src={dark ? '/hero/north-sea-night.webp' : '/hero/north-sea-day.webp'}
			alt=''
			aria-hidden='true'
			decoding='async'
			draggable={false}
		/>
	);
}

export default memo(StructureFallback);
