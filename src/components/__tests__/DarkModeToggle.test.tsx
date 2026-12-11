import { describe, expect, test, vi, beforeEach } from 'vitest';
import { screen, fireEvent } from '@testing-library/react';
import { render } from '../../test-utils';
import DarkModeToggle from '../darkmode/DarkModeToggle';

const mockSetDarkMode = vi.fn();
let darkMode = false;
vi.mock('../../store', () => ({
	useDevStore: () => ({ darkMode, setDarkMode: mockSetDarkMode }),
}));

describe('DarkModeToggle', () => {
	beforeEach(() => {
		mockSetDarkMode.mockClear();
		darkMode = false;
	});

	test('is a labelled toggle button that reports its state', () => {
		render(<DarkModeToggle />);
		const button = screen.getByRole('button', { name: 'Toggle dark mode' });
		expect(button.getAttribute('aria-pressed')).toBe('false');
		expect(button.className).toContain('theme-toggle');
		expect(button.className).not.toContain('theme-toggle--dark');
	});

	test('switches to dark mode on click (instant path without View Transitions)', () => {
		render(<DarkModeToggle />);
		fireEvent.click(screen.getByRole('button', { name: 'Toggle dark mode' }));
		expect(mockSetDarkMode).toHaveBeenCalledWith(true);
		expect(document.documentElement.getAttribute('data-mantine-color-scheme')).toBe('dark');
	});

	test('reflects dark mode and switches back to light', () => {
		darkMode = true;
		render(<DarkModeToggle />);
		const button = screen.getByRole('button', { name: 'Toggle dark mode' });
		expect(button.getAttribute('aria-pressed')).toBe('true');
		expect(button.className).toContain('theme-toggle--dark');
		fireEvent.click(button);
		expect(mockSetDarkMode).toHaveBeenCalledWith(false);
	});

	test('draws the day/night skyline with a sun and moon', () => {
		const { container } = render(<DarkModeToggle />);
		const svg = container.querySelector('svg');
		expect(svg?.getAttribute('aria-hidden')).toBe('true');
		expect(container.querySelector('.daynight__orbit')).not.toBeNull();
		expect(container.querySelectorAll('.daynight__windows rect').length).toBeGreaterThan(0);
	});
});
