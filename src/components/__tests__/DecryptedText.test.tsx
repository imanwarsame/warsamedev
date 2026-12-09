import { afterEach, describe, expect, test, vi } from 'vitest';
import { act, fireEvent, screen } from '@testing-library/react';
import { render } from '../../test-utils';
import DecryptedText from '../decryptedText/DecryptedText';

const visible = () => screen.getByTestId('decrypted-visible').textContent;

describe('DecryptedText', () => {
	afterEach(() => {
		vi.useRealTimers();
	});

	test('renders the real text before any animation', () => {
		render(<DecryptedText text='Hello World' />);
		expect(visible()).toBe('Hello World');
	});

	test('handles empty text', () => {
		const { container } = render(<DecryptedText text='' />);
		expect(container.firstChild).toBeDefined();
	});

	test('screen readers always get the real text, even mid-scramble', () => {
		vi.useFakeTimers();
		render(<DecryptedText text='Chartered Civil Engineer' speed={50} />);
		const root = screen.getByTestId('decrypted-visible').parentElement as HTMLElement;
		fireEvent.mouseEnter(root);
		act(() => {
			vi.advanceTimersByTime(120);
		});
		const srText = root.querySelector('span:first-child')?.textContent;
		expect(srText).toBe('Chartered Civil Engineer');
	});

	test('always settles on the real text when the animation completes', () => {
		vi.useFakeTimers();
		render(
			<DecryptedText text='Technical Product Lead' speed={50} sequential useOriginalCharsOnly />,
		);
		const root = screen.getByTestId('decrypted-visible').parentElement as HTMLElement;
		fireEvent.mouseEnter(root);
		act(() => {
			vi.advanceTimersByTime(5000);
		});
		expect(visible()).toBe('Technical Product Lead');
	});

	test('restores the real text if interrupted', () => {
		vi.useFakeTimers();
		render(<DecryptedText text='Full Stack Developer' speed={50} maxIterations={40} />);
		const root = screen.getByTestId('decrypted-visible').parentElement as HTMLElement;
		fireEvent.mouseEnter(root);
		act(() => {
			vi.advanceTimersByTime(150);
		});
		fireEvent.mouseLeave(root);
		expect(visible()).toBe('Full Stack Developer');
	});
});
