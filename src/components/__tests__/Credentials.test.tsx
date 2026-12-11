import { describe, expect, test, vi } from 'vitest';
import { screen } from '@testing-library/react';
import { render } from '../../test-utils';
import Credentials from '../credentials/Credentials';

vi.mock('../countUp/CountUp', () => ({
	default: ({ to }: { to: number }) => <span data-testid='count-up'>{to}</span>,
}));

describe('Credentials', () => {
	test('leads with a positioning statement', () => {
		render(<Credentials />);
		expect(
			screen.getByRole('heading', { level: 2, name: /stood on site, written the roadmap/ }),
		).toBeDefined();
		expect(screen.getByText(/graduate engineer to Technical Product Lead/)).toBeDefined();
	});

	test('replaces the marquee with a single stack line', () => {
		render(<Credentials />);
		expect(screen.getByText(/TypeScript, React, C# and ASP.NET Core/)).toBeDefined();
	});

	test('shows chartered status, the award and speaking', () => {
		render(<Credentials />);
		expect(screen.getByText('Chartered Civil Engineer')).toBeDefined();
		expect(screen.getByText('Digital Rising Star Award')).toBeDefined();
		expect(
			screen.getByText('Institution of Civil Engineers · SpeckleCon · Shape to Fabrication'),
		).toBeDefined();
	});

	test('animates the stats and gives screen readers the final values', () => {
		render(<Credentials />);
		expect(screen.getAllByTestId('count-up').map((e) => e.textContent)).toEqual([
			'7',
			'5',
			'2',
			'3',
		]);
		expect(
			screen.getByText('products in the asset management portfolio I lead technically'),
		).toBeDefined();
		expect(screen.getByText('years delivering engineering and software')).toBeDefined();
		expect(screen.getByText('7+', { selector: '.visually-hidden' })).toBeDefined();
	});
});
