import { describe, expect, test } from 'vitest';
import { screen, within } from '@testing-library/react';
import { render } from '../../test-utils';
import OffTheClock from '../offTheClock/OffTheClock';
import { books } from '../books/BooksData';
import { featuredPhotos } from '../photography/PhotographyData';

describe('OffTheClock', () => {
	test('is a labelled section the nav can scroll to', () => {
		const { container } = render(<OffTheClock />);
		expect(container.querySelector('section#off-the-clock')).not.toBeNull();
		expect(
			screen.getByRole('heading', {
				level: 2,
				name: 'Buildings through a lens, and the books that shaped me.',
			}),
		).toBeDefined();
	});

	test('shows the featured photographs, each linking to the gallery', () => {
		render(<OffTheClock />);
		const mosaic = screen.getByRole('list', { name: 'Selected photographs' });
		const links = within(mosaic).getAllByRole('link');
		expect(links).toHaveLength(featuredPhotos.length);
		links.forEach((l) => expect(l.getAttribute('href')).toBe('/photography'));
		expect(screen.getByRole('link', { name: 'See the gallery' })).toBeDefined();
		// No hard-coded photo count, so adding or removing photos never dates the copy.
		expect(screen.queryByText(/\d+ photos/)).toBeNull();
	});

	test('shows every book on the shelf with its author', () => {
		render(<OffTheClock />);
		const shelf = screen.getByRole('list', { name: 'A few of my favourite books' });
		expect(within(shelf).getAllByRole('listitem')).toHaveLength(books.length);
		expect(within(shelf).getByText(books[0].title)).toBeDefined();
		expect(within(shelf).getAllByText(books[0].author).length).toBeGreaterThan(0);
	});
});
