import { describe, expect, test, vi } from 'vitest';
import { screen, fireEvent } from '@testing-library/react';
import { render } from '../../test-utils';
import GlassNavbar from '../navbar/GlassNavbar';

vi.mock('../darkmode/DarkModeToggle', () => ({
	default: () => <button data-testid='dark-mode-toggle'>Toggle dark mode</button>,
}));

describe('GlassNavbar', () => {
	test('links home from the logo', () => {
		render(<GlassNavbar />);
		expect(screen.getByRole('link', { name: 'Iman Warsame, home' }).getAttribute('href')).toBe(
			'/',
		);
	});

	test('has section and page links', () => {
		render(<GlassNavbar />);
		const nav = screen.getByRole('navigation', { name: 'Main' });
		const hrefs = Array.from(nav.querySelectorAll('.nav__links a')).map((a) =>
			a.getAttribute('href'),
		);
		expect(hrefs).toEqual(['/#work', '/#credentials', '/#off-the-clock', '/articles', '/more']);
	});

	test('always shows the Get in touch call to action', () => {
		render(<GlassNavbar />);
		expect(screen.getByRole('link', { name: 'Get in touch' }).getAttribute('href')).toBe(
			'/#contact',
		);
	});

	test('marks the current route as active', () => {
		window.history.pushState({}, '', '/articles');
		render(<GlassNavbar />);
		const writing = screen
			.getAllByRole('link', { name: 'Writing' })
			.find((a) => a.classList.contains('nav__link'));
		expect(writing?.getAttribute('aria-current')).toBe('page');
		window.history.pushState({}, '', '/');
	});

	test('opens and closes the mobile menu', () => {
		render(<GlassNavbar />);
		const toggle = screen.getByRole('button', { name: 'Open menu' });
		expect(toggle.getAttribute('aria-expanded')).toBe('false');
		fireEvent.click(toggle);
		expect(screen.getByRole('button', { name: 'Close menu' }).getAttribute('aria-expanded')).toBe(
			'true',
		);
		fireEvent.keyDown(document, { key: 'Escape' });
		expect(screen.getByRole('button', { name: 'Open menu' })).toBeDefined();
	});

	test('includes the theme toggle', () => {
		render(<GlassNavbar />);
		expect(screen.getByTestId('dark-mode-toggle')).toBeDefined();
	});
});
