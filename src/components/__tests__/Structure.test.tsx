import { describe, expect, test, vi } from 'vitest';
import { render } from '../../test-utils';

vi.mock('../structure/StructureScene', () => ({
	default: () => <div data-testid='structure-scene' />,
}));

describe('Structure', () => {
	test('shows the still image when WebGL is unavailable', async () => {
		const { default: Structure } = await import('../structure/Structure');
		const { container, queryByTestId } = render(<Structure dark={false} />);
		const img = container.querySelector('[data-mode="static"] img');
		expect(img?.getAttribute('src')).toBe('/hero/north-sea-day.webp');
		expect(queryByTestId('structure-scene')).toBeNull();
	});

	test('switches the still image for dusk in dark mode', async () => {
		const { default: Structure } = await import('../structure/Structure');
		const { container } = render(<Structure dark />);
		expect(container.querySelector('img')?.getAttribute('src')).toBe('/hero/north-sea-night.webp');
	});
});
