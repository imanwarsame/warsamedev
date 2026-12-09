import { describe, expect, test, vi } from 'vitest';
import { screen } from '@testing-library/react';
import { render } from '../../test-utils';
import Hero from '../hero/Hero';

vi.mock('../decryptedText/DecryptedText', () => ({
	default: ({ text }: { text: string }) => <span data-testid='decrypted-text-mock'>{text}</span>,
}));

vi.mock('../liquidChrome/LiquidChrome', () => ({
	default: () => <div data-testid='liquid-chrome-mock' />,
}));

vi.mock('../structure/Structure', () => ({
	default: () => <div data-testid='structure-mock' />,
}));

describe('Hero', () => {
	test('renders the name as the page heading', () => {
		render(<Hero />);
		expect(screen.getByRole('heading', { level: 1, name: 'Iman Warsame' })).toBeDefined();
	});

	test('states all three roles', () => {
		render(<Hero />);
		const roles = screen.getAllByTestId('decrypted-text-mock').map((el) => el.textContent);
		expect(roles).toEqual([
			'Technical Product Lead',
			'Full Stack Developer',
			'Chartered Civil Engineer',
		]);
	});

	test('shows the chartered status and award up front', () => {
		render(<Hero />);
		expect(screen.getByText(/CEng MICE · Digital Rising Star 2023/)).toBeDefined();
	});

	test('offers work and CV actions', () => {
		render(<Hero />);
		expect(screen.getByRole('link', { name: /See selected work/ }).getAttribute('href')).toBe(
			'#work',
		);
		expect(screen.getByRole('link', { name: /Download CV/ }).getAttribute('href')).toBe(
			'/CV_Iman_Warsame.pdf',
		);
	});

	test('renders the backdrop and the structure layers', () => {
		render(<Hero />);
		expect(screen.getByTestId('liquid-chrome-mock')).toBeDefined();
		expect(screen.getByTestId('structure-mock')).toBeDefined();
	});
});
