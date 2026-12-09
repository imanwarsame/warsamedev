import { Box } from '@mantine/core';
import { TypeAnimation } from 'react-type-animation';
import { usePrefersReducedMotion } from '../../lib/capabilities';

/**
 * Typewriter cycling through `items`. Not used on the home page at the moment.
 * With reduced motion it shows the first item as plain text. Screen readers always
 * get the full list rather than half-typed fragments.
 */
export default function AnimatedText({ items }: { items: string[] }) {
	const reduced = usePrefersReducedMotion();

	const sequenceWithDelays = [
		1000, // Initial delay
		...items.flatMap((str) => [str, 2000]), // Pause on each complete string
	];

	return (
		<Box
			style={{
				display: 'flex',
				alignItems: 'center',
				fontSize: 'clamp(0.875rem, 1rem, 1rem)',
			}}
		>
			<span className='visually-hidden'>{items.join(', ')}</span>
			{reduced ? (
				<span aria-hidden='true' style={{ fontSize: '2em' }}>
					{items[0]}
				</span>
			) : (
				<span aria-hidden='true'>
					<TypeAnimation
						preRenderFirstString={true}
						sequence={sequenceWithDelays}
						speed={50}
						style={{ fontSize: '2em' }}
						repeat={Infinity}
					/>
				</span>
			)}
		</Box>
	);
}
