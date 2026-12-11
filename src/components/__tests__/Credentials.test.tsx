import { describe, expect, test } from 'vitest';
import { screen } from '@testing-library/react';
import { render } from '../../test-utils';
import Credentials from '../credentials/Credentials';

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

	test('has no stats row: the proof is the credentials and the work', () => {
		const { container } = render(<Credentials />);
		expect(container.querySelector('.stats')).toBeNull();
		expect(screen.getByText(/Seven years at Ramboll/)).toBeDefined();
	});
});
