import { createTheme } from '@mantine/core';
// Load the real weights in use; the defaults only ship 400, which made headings faux-bold.
import '@fontsource/poppins/500.css';
import '@fontsource/poppins/600.css';
import '@fontsource/poppins/700.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';

const lightTheme = createTheme({
	primaryColor: 'indigo',
	primaryShade: 6,
	fontFamily: 'Inter, system-ui, sans-serif',
	headings: {
		fontFamily: 'Poppins, system-ui, sans-serif',
		fontWeight: '700',
		sizes: {
			h1: { fontSize: '6rem', lineHeight: '1.05' },
			h2: { fontSize: '4rem', lineHeight: '1.1' },
			h3: { fontSize: '2.5rem', lineHeight: '1.2' },
		},
	},
	colors: {
		indigo: [
			'#f0f0ff',
			'#e0dfff',
			'#c1bfff',
			'#9d99ff',
			'#7b76ff',
			'#6461fd',
			'#4f46e5',
			'#3d34d4',
			'#3029bf',
			'#2621a8',
		],
		blue: [
			'#f0f4ff',
			'#d9e2ff',
			'#adc2ff',
			'#7c9eff',
			'#5373fd',
			'#3b58fc',
			'#2c47fd',
			'#1d39e2',
			'#1530ca',
			'#0026b3',
		],
		gray: [
			'#f8faff',
			'#f1f4fb',
			'#e2e8f5',
			'#cbd5e1',
			'#94a3b8',
			'#64748b',
			'#475569',
			'#334155',
			'#1e293b',
			'#0f172a',
		],
		purple: [
			'#faf5ff',
			'#f3e8ff',
			'#e9d5ff',
			'#d8b4fe',
			'#c084fc',
			'#a855f7',
			'#9333ea',
			'#7c3aed',
			'#6d28d9',
			'#5b21b6',
		],
	},
	defaultRadius: 'md',
	shadows: {
		xs: '0 1px 2px rgba(79, 70, 229, 0.04)',
		sm: '0 1px 3px rgba(79, 70, 229, 0.06), 0 1px 2px rgba(79, 70, 229, 0.04)',
		md: '0 4px 16px rgba(79, 70, 229, 0.08)',
		lg: '0 8px 32px rgba(79, 70, 229, 0.1)',
		xl: '0 16px 48px rgba(79, 70, 229, 0.12)',
	},
	spacing: {
		xs: '0.5rem',
		sm: '0.75rem',
		md: '1rem',
		lg: '1.5rem',
		xl: '2rem',
	},
	breakpoints: {
		xs: '30em',
		sm: '48em',
		md: '64em',
		lg: '74em',
		xl: '90em',
	},
	other: {
		background: {
			default: '#f4f3fb',
			paper: '#ffffff',
			subtle: '#e8edf8',
		},
		text: {
			primary: '#0f172a',
			secondary: '#475569',
			subtle: '#94a3b8',
		},
		border: {
			light: 'rgba(79, 70, 229, 0.12)',
			default: 'rgba(79, 70, 229, 0.22)',
		},
		gradient: {
			primary: 'linear-gradient(135deg, #4f46e5 0%, #06b6d4 100%)',
			secondary: 'linear-gradient(135deg, #f59e0b 0%, #ef4444 100%)',
			hero: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)',
		},
	},
});

const darkTheme = createTheme({
	primaryColor: 'indigo',
	primaryShade: 6,
	fontFamily: 'Inter, system-ui, sans-serif',
	headings: {
		fontFamily: 'Poppins, system-ui, sans-serif',
		fontWeight: '700',
	},
	colors: {
		indigo: [
			'#1e1b4b',
			'#27265e',
			'#312e81',
			'#3730a3',
			'#4338ca',
			'#5448e0',
			'#6366f1',
			'#818cf8',
			'#a5b4fc',
			'#c7d2fe',
		],
		blue: [
			'#0c1629',
			'#111827',
			'#1e293b',
			'#334155',
			'#3b82f6',
			'#60a5fa',
			'#93c5fd',
			'#bfdbfe',
			'#dbeafe',
			'#eff6ff',
		],
		gray: [
			'#0f172a',
			'#1e293b',
			'#334155',
			'#475569',
			'#64748b',
			'#94a3b8',
			'#cbd5e1',
			'#e2e8f0',
			'#f1f5f9',
			'#f8faff',
		],
		purple: [
			'#1e1b4b',
			'#312e81',
			'#3730a3',
			'#4338ca',
			'#5b21b6',
			'#7c3aed',
			'#8b5cf6',
			'#a78bfa',
			'#c4b5fd',
			'#ddd6fe',
		],
	},
	defaultRadius: 'md',
	shadows: {
		xs: '0 1px 2px rgba(0, 0, 0, 0.4)',
		sm: '0 1px 3px rgba(0, 0, 0, 0.5), 0 1px 2px rgba(0, 0, 0, 0.4)',
		md: '0 4px 16px rgba(0, 0, 0, 0.4)',
		lg: '0 8px 32px rgba(0, 0, 0, 0.5)',
		xl: '0 16px 48px rgba(0, 0, 0, 0.5)',
	},
	spacing: {
		xs: '0.5rem',
		sm: '0.75rem',
		md: '1rem',
		lg: '1.5rem',
		xl: '2rem',
	},
	breakpoints: {
		xs: '30em',
		sm: '48em',
		md: '64em',
		lg: '74em',
		xl: '90em',
	},
	other: {
		background: {
			default: '#070d1f',
			paper: '#0e1628',
			subtle: '#1a2442',
		},
		text: {
			primary: '#f8faff',
			secondary: '#94a3b8',
			subtle: '#64748b',
		},
		border: {
			light: 'rgba(99, 102, 241, 0.15)',
			default: 'rgba(99, 102, 241, 0.3)',
		},
		gradient: {
			primary: 'linear-gradient(135deg, #6366f1 0%, #22d3ee 100%)',
			secondary: 'linear-gradient(135deg, #fbbf24 0%, #ef4444 100%)',
			hero: 'linear-gradient(135deg, #6366f1 0%, #7c3aed 100%)',
		},
	},
});

export { lightTheme, darkTheme };
