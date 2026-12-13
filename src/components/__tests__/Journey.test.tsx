import { describe, expect, test, vi } from 'vitest';
import { render } from '../../test-utils';
import { MAP_D, MAP_W, STOPS, toWorld } from '../journey/geo';

vi.mock('../journey/JourneyScene', () => ({
	default: () => <div data-testid='journey-scene' />,
}));

describe('Journey geography', () => {
	test('runs from West London to Southampton to Copenhagen', () => {
		expect(STOPS.map((s) => s.name)).toEqual(['West London', 'Southampton', 'København']);
	});

	test('places every stop on the map, with north away from the viewer', () => {
		for (const s of STOPS) {
			const p = toWorld(s.lon, s.lat);
			expect(Math.abs(p.x)).toBeLessThan(MAP_W / 2);
			expect(Math.abs(p.z)).toBeLessThan(MAP_D / 2);
		}
		const [london, southampton, copenhagen] = STOPS.map((s) => toWorld(s.lon, s.lat));
		expect(southampton.z).toBeGreaterThan(london.z);
		expect(copenhagen.z).toBeLessThan(london.z);
		expect(copenhagen.x).toBeGreaterThan(london.x);
	});
});

describe('Journey', () => {
	test('shows the still when WebGL is unavailable', async () => {
		const { default: Journey } = await import('../journey/Journey');
		const { container, queryByTestId } = render(<Journey dark={false} />);
		expect(container.querySelector('[data-mode="still"] img')?.getAttribute('src')).toBe(
			'/hero/journey-day.webp',
		);
		expect(queryByTestId('journey-scene')).toBeNull();
	});

	test('uses the night still in dark mode', async () => {
		const { default: Journey } = await import('../journey/Journey');
		const { container } = render(<Journey dark />);
		expect(container.querySelector('img')?.getAttribute('src')).toBe('/hero/journey-night.webp');
	});
});
