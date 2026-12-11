import { describe, expect, test, vi } from 'vitest';
import { render } from '../../test-utils';
import { buildCityscape, projectPoint, RESTING_VIEW } from '../structure/cityscapeGeometry';

vi.mock('../structure/StructureScene', () => ({
	default: () => <div data-testid='structure-scene' />,
}));

describe('Cityscape geometry', () => {
	test('builds a complete structure with reveal orders in range', () => {
		const { segments, nodes, labels } = buildCityscape();
		expect(segments.length).toBeGreaterThan(500);
		expect(nodes.length).toBeGreaterThan(5);
		for (const s of segments) {
			for (const o of [s.orderA, s.orderB]) {
				expect(o).toBeGreaterThanOrEqual(0);
				expect(o).toBeLessThanOrEqual(1);
			}
		}
		expect(labels.map((l) => l.title)).toEqual(['London', 'København', '955 km']);
	});

	test('projects points into the drawing frame', () => {
		const p = projectPoint(RESTING_VIEW.target);
		expect(p.x).toBeCloseTo(500, 0);
		expect(p.y).toBeCloseTo(320, 0);
	});
});

describe('Structure', () => {
	test('shows the static drawing when reduced motion is requested', async () => {
		const original = window.matchMedia;
		window.matchMedia = ((query: string) => ({
			...original(query),
			matches: query.includes('reduced-motion'),
		})) as typeof window.matchMedia;
		const { default: Structure } = await import('../structure/Structure');
		const { container, queryByTestId } = render(<Structure color={[0, 0, 1]} />);
		expect(container.querySelector('[data-mode="static"] svg')).not.toBeNull();
		expect(queryByTestId('structure-scene')).toBeNull();
		window.matchMedia = original;
	});
});
