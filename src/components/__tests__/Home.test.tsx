import { describe, expect, test, vi } from 'vitest';
import { screen } from '@testing-library/react';
import { render } from '../../test-utils';
import Home from '../home/Home';

vi.mock('../hero/Hero', () => ({ default: () => <div data-testid='hero' /> }));
vi.mock('../projects/Projects', () => ({ default: () => <div data-testid='projects' /> }));
vi.mock('../credentials/Credentials', () => ({
	default: () => <div data-testid='credentials' />,
}));
vi.mock('../offTheClock/OffTheClock', () => ({
	default: () => <div data-testid='off-the-clock' />,
}));
vi.mock('../contact/Contact', () => ({ default: () => <div data-testid='contact' /> }));

describe('Home', () => {
	test('tells the story in order: hero, work, credentials, off the clock, contact', () => {
		render(<Home />);
		const order = ['hero', 'projects', 'credentials', 'off-the-clock', 'contact'].map((id) =>
			screen.getByTestId(id),
		);
		for (let i = 1; i < order.length; i++) {
			// DOCUMENT_POSITION_FOLLOWING = 4
			expect(order[i - 1].compareDocumentPosition(order[i]) & 4).toBe(4);
		}
	});
});
