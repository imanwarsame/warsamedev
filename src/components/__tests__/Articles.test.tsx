import { describe, expect, test, vi } from 'vitest';
import { screen } from '@testing-library/react';
import { render } from '../../test-utils';
import Articles from '../articles/Articles';

// Mock useArticles hook
vi.mock('../../hooks/useArticles', () => ({
	useArticles: () => ({
		articles: [
			{
				id: '1',
				title: 'Test Article 1',
				date: '2024-01-01',
				url: '/articles/test-article-1',
				mdFile: 'test-article-1',
			},
			{
				id: '2',
				title: 'Test Article 2',
				date: '2023-06-15',
				url: '/articles/test-article-2',
				mdFile: 'test-article-2',
			},
		],
		loading: false,
	}),
}));

describe('Articles', () => {
	test('has a page heading', () => {
		render(<Articles />);
		expect(
			screen.getByRole('heading', { level: 1, name: 'Notes on product and engineering.' }),
		).toBeDefined();
	});

	test('lists every article, newest first, linking to its page', () => {
		render(<Articles />);
		const links = screen.getAllByRole('link').filter((l) => l.classList.contains('article-row'));
		expect(links.map((l) => l.getAttribute('href'))).toEqual([
			'/articles/test-article-1',
			'/articles/test-article-2',
		]);
		expect(screen.getByText('Test Article 1')).toBeDefined();
	});

	test('shows dates in British format', () => {
		render(<Articles />);
		expect(screen.getByText('1 Jan 2024')).toBeDefined();
		expect(screen.getByText('15 Jun 2023')).toBeDefined();
	});
});
