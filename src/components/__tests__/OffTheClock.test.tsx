import { describe, expect, test } from 'vitest';
import { screen, within } from '@testing-library/react';
import { render } from '../../test-utils';
import OffTheClock from '../offTheClock/OffTheClock';
import { books } from '../books/BooksData';
import { featuredPhotos, photos } from '../photography/PhotographyData';

describe('OffTheClock', () => {
	test('is a labelled section the nav can scroll to', () => {
		const { container } = render(<OffTheClock />);
		expect(container.querySelector('section#off-the-clock')).not.toBeNull();
		expect(
			screen.getByRole('heading', {
				level: 2,
				name: 'Buildings through a lens, and a stack of books.',
			}),
		).toBeDefined();
	});

	test('shows the featured photographs, each linking to the gallery', () => {
		render(<OffTheClock />);
		const mosaic = screen.getByRole('list', { name: 'Selected photographs' });
		const links = within(mosaic).getAllByRole('link');
		expect(links).toHaveLength(featuredPhotos.length);
		links.forEach((l) => expect(l.getAttribute('href')).toBe('/photography'));
		expect(screen.getByRole('link', { name: `All ${photos.length} photos` })).toBeDefined();
	});

	test('puts every book on the shelf with its author', () => {
		render(<OffTheClock />);
		const shelf = screen.getByRole('list', { name: 'Books I recommend' });
		expect(within(shelf).getAllByRole('listitem')).toHaveLength(books.length);
		expect(within(shelf).getByText(books[0].title)).toBeDefined();
		expect(within(shelf).getAllByText(books[0].author).length).toBeGreaterThan(0);
	});
});
