import { describe, expect, test, vi } from 'vitest';
import { render } from '../../test-utils';
import { buildBridge, projectPoint } from '../structure/bridgeGeometry';

vi.mock('../structure/StructureScene', () => ({
	default: () => <div data-testid='structure-scene' />,
}));

describe('Bridge geometry', () => {
	test('builds a complete structure with reveal orders in range', () => {
		const { segments, nodes } = buildBridge();
		expect(segments.length).toBeGreaterThan(200);
		expect(nodes.length).toBeGreaterThan(5);
		for (const s of segments) {
			expect(s.orderA).toBeGreaterThanOrEqual(-0.05);
			expect(s.orderB).toBeLessThanOrEqual(1);
		}
	});

	test('projects points into the drawing frame', () => {
		const p = projectPoint([0, 0.55, 0]);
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
