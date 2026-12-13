import { describe, expect, test, vi } from 'vitest';
import { screen } from '@testing-library/react';
import { render } from '../../test-utils';
import Hero from '../hero/Hero';

vi.mock('../decryptedText/DecryptedText', () => ({
	default: ({ text }: { text: string }) => <span data-testid='decrypted-text-mock'>{text}</span>,
}));

vi.mock('../journey/Journey', () => ({
	default: () => <div data-testid='journey-mock' />,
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
		expect(screen.getByText('CEng MICE · Copenhagen')).toBeDefined();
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

	test('renders the journey scene layer', () => {
		render(<Hero />);
		expect(screen.getByTestId('journey-mock')).toBeDefined();
	});
});
