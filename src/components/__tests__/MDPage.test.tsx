import { describe, expect, test, vi, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import { render } from '../../test-utils';
import MDPage, { splitTitle } from '../articles/MDPage';

vi.mock('react-markdown', () => ({
	default: ({ children }: { children: string }) => (
		<div data-testid='markdown-content'>{children}</div>
	),
}));

vi.mock('../../hooks/useArticles', () => ({
	useArticles: () => ({
		articles: [
			{ id: '1', title: 'Older one', date: '2023-01-01', url: '/articles/older', mdFile: 'older' },
			{ id: '2', title: 'This one', date: '2024-03-23', url: '/articles/test', mdFile: 'test' },
			{ id: '3', title: 'Newer one', date: '2025-05-01', url: '/articles/newer', mdFile: 'newer' },
		],
		loading: false,
	}),
}));

const mockFetch = vi.fn();
global.fetch = mockFetch;

const ok = (text: string) => ({ ok: true, status: 200, text: () => Promise.resolve(text) });

describe('splitTitle', () => {
	test('pulls the first H1 out of the body', () => {
		expect(splitTitle('# Hello\n\nBody text')).toEqual({ title: 'Hello', body: 'Body text' });
	});

	test('leaves markdown without an H1 untouched', () => {
		expect(splitTitle('Just text')).toEqual({ title: '', body: 'Just text' });
	});
});

describe('MDPage', () => {
	beforeEach(() => {
		mockFetch.mockReset();
	});

	test('shows a loading skeleton while fetching', () => {
		mockFetch.mockReturnValueOnce(new Promise(() => {}));
		render(<MDPage fileName='test' />);
		expect(screen.getByLabelText('Loading article')).toBeDefined();
	});

	test('fetches the markdown file for the article', async () => {
		mockFetch.mockResolvedValueOnce(ok('# Title'));
		render(<MDPage fileName='test' />);
		await waitFor(() => expect(mockFetch).toHaveBeenCalledWith('/articles/test.md'));
	});

	test('renders the title as the page heading and the rest as prose', async () => {
		mockFetch.mockResolvedValueOnce(ok('# Test Title\n\nThis is test content.'));
		render(<MDPage fileName='test' />);
		expect(await screen.findByRole('heading', { level: 1, name: 'Test Title' })).toBeDefined();
		expect(screen.getByTestId('markdown-content').textContent).toBe('This is test content.');
		expect(screen.getByText(/23 March 2024/)).toBeDefined();
		expect(screen.getByText(/1 min read/)).toBeDefined();
	});

	test('links to the older and newer articles', async () => {
		mockFetch.mockResolvedValueOnce(ok('# Test Title\n\nBody'));
		render(<MDPage fileName='test' />);
		await screen.findByRole('heading', { level: 1 });
		expect(screen.getByRole('link', { name: /Older one/ }).getAttribute('href')).toBe(
			'/articles/older',
		);
		expect(screen.getByRole('link', { name: /Newer one/ }).getAttribute('href')).toBe(
			'/articles/newer',
		);
	});

	test('shows an error when the file is missing', async () => {
		mockFetch.mockResolvedValueOnce({ ok: false, status: 404, text: () => Promise.resolve('') });
		render(<MDPage fileName='missing' />);
		expect(await screen.findByRole('alert')).toBeDefined();
		expect(screen.getByText('This article didn’t load.')).toBeDefined();
	});

	test('shows an error when the network fails', async () => {
		mockFetch.mockRejectedValueOnce(new Error('offline'));
		render(<MDPage fileName='test' />);
		expect(await screen.findByRole('alert')).toBeDefined();
	});

	test('has a reading progress bar and a way back to all writing', async () => {
		mockFetch.mockResolvedValueOnce(ok('# T\n\nBody'));
		const { container } = render(<MDPage fileName='test' />);
		await screen.findByRole('heading', { level: 1 });
		expect(container.querySelector('.reading-progress')).not.toBeNull();
		expect(screen.getByRole('link', { name: /All writing/ }).getAttribute('href')).toBe('/articles');
	});
});
