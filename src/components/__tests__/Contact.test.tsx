import { describe, expect, test, vi } from 'vitest';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { render } from '../../test-utils';
import Contact from '../contact/Contact';

const sendForm = vi.fn().mockResolvedValue({ status: 200, text: 'OK' });
vi.mock('@emailjs/browser', () => ({ sendForm: (...args: unknown[]) => sendForm(...args) }));
vi.mock('@mantine/notifications', () => ({ notifications: { show: vi.fn() } }));

describe('Contact', () => {
	test('renders the heading', () => {
		render(<Contact />);
		expect(
			screen.getByRole('heading', { level: 2, name: 'Let’s talk about what you’re building.' }),
		).toBeDefined();
	});

	test('lists direct channels', () => {
		render(<Contact />);
		const hrefs = screen.getAllByRole('link').map((l) => l.getAttribute('href'));
		expect(hrefs).toContain('mailto:iwarsame38@gmail.com');
		expect(hrefs).toContain('https://linkedin.com/in/imanwarsame');
		expect(hrefs).toContain('https://github.com/imanwarsame');
		expect(hrefs).toContain('/CV_Iman_Warsame.pdf');
	});

	test('has a labelled form with the fields the email template expects', () => {
		render(<Contact />);
		const email = screen.getByLabelText(/Email/) as HTMLInputElement;
		expect(email.type).toBe('email');
		expect(email.name).toBe('user_email');
		expect((screen.getByLabelText(/Name/) as HTMLInputElement).name).toBe('user_name');
		expect((screen.getByLabelText(/Message/) as HTMLTextAreaElement).name).toBe('message');
	});

	test('sends the form through emailjs, loaded on demand', async () => {
		render(<Contact />);
		fireEvent.change(screen.getByLabelText(/Name/), { target: { value: 'Test User' } });
		fireEvent.change(screen.getByLabelText(/Email/), { target: { value: 'test@example.com' } });
		fireEvent.change(screen.getByLabelText(/Message/), { target: { value: 'Hello' } });
		fireEvent.submit(screen.getByRole('form', { name: 'Send a message' }));
		await waitFor(() => expect(sendForm).toHaveBeenCalledTimes(1));
	});

	test('renders the footer', () => {
		render(<Contact />);
		expect(screen.getByText(/Iman Warsame · Copenhagen/)).toBeDefined();
	});
});
