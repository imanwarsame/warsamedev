import { memo } from 'react';

/**
 * Still renders of the city model, for low-power devices and browsers without WebGL.
 * Captured from the live scene; see __captureCity in StructureScene.tsx.
 */
function StructureFallback({ dark, className }: { dark: boolean; className?: string }) {
	return (
		<img
			className={className}
			src={dark ? '/hero/city-dusk.webp' : '/hero/city-day.webp'}
			alt=''
			aria-hidden='true'
			decoding='async'
			draggable={false}
		/>
	);
}

export default memo(StructureFallback);
