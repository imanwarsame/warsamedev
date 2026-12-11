import { describe, expect, test } from 'vitest';
import { fireEvent, screen } from '@testing-library/react';
import { render } from '../../test-utils';
import Photography from '../photography/Photography';
import { featuredPhotos, photos } from '../photography/PhotographyData';

describe('PhotographyData', () => {
	test('every photo has a thumbnail, a full image and real dimensions', () => {
		expect(photos.length).toBeGreaterThan(40);
		photos.forEach((p) => {
			expect(p.src).toBeTruthy();
			expect(p.thumb).toBeTruthy();
			expect(p.width).toBeGreaterThan(0);
			expect(p.height).toBeGreaterThan(0);
		});
	});

	test('features five photos for the home page', () => {
		expect(featuredPhotos).toHaveLength(5);
	});
});

describe('Photography', () => {
	test('shows a heading and one tile per photo', () => {
		render(<Photography />);
		expect(screen.getByRole('heading', { level: 1 })).toBeDefined();
		expect(screen.getAllByRole('button', { name: /^Open / })).toHaveLength(photos.length);
	});

	test('opens the lightbox and steps through photos', async () => {
		render(<Photography />);
		fireEvent.click(screen.getAllByRole('button', { name: /^Open / })[0]);
		expect(await screen.findByText(`1 / ${photos.length}`)).toBeDefined();
		fireEvent.click(screen.getByRole('button', { name: 'Next photo' }));
		expect(await screen.findByText(`2 / ${photos.length}`)).toBeDefined();
		fireEvent.click(screen.getByRole('button', { name: 'Previous photo' }));
		expect(await screen.findByText(`1 / ${photos.length}`)).toBeDefined();
	});
});
