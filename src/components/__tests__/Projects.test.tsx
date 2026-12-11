import { describe, expect, test, vi } from 'vitest';
import { screen, fireEvent } from '@testing-library/react';
import { render } from '../../test-utils';
import Projects from '../projects/Projects';

vi.mock('../projects/ProjectsData', () => {
	const featuredProjects = [
		{
			title: 'GPI Designer',
			featured: true,
			category: '3D configurator',
			imageUrl: '/gpi.png',
			outcome: 'Reps design a deck in 3D.',
			role: 'Delivery lead',
			metric: { value: 'Live', label: 'in production' },
			description: 'Decking configurator.',
			technologies: ['React', 'Three.js'],
			webLink: 'https://example.com/gpi',
			githubLink: null,
			videoUrl: null,
		},
		{
			title: 'Track the Tube',
			featured: true,
			imageUrl: '/tube.png',
			liveEmbed: 'https://example.com/tube',
			metric: { value: '11 lines', label: 'live' },
			webLink: 'https://example.com/tube',
			githubLink: 'https://github.com/test/tube',
			videoUrl: null,
		},
		{
			title: 'AirPave',
			featured: true,
			imageUrl: null,
			visual: 'runway',
			confidential: true,
			metric: { value: 'In operation', label: 'at airports across Europe and Asia' },
			role: 'Technical product lead and architect',
			highlightShort: 'Shares one component library.',
			highlight: 'Built on a shared component library.',
			videoUrl: null,
		},
		{
			title: 'HS2',
			featured: true,
			imageUrl: '/hs2.png',
			webLink: 'https://example.com/hs2',
			linkLabel: 'BBC News feature',
			metric: { value: '£3m+', label: 'of engineering work' },
			videoUrl: null,
		},
	];
	return { featuredProjects, projects: featuredProjects, moreProjects: [] };
});

describe('Projects (Selected work)', () => {
	test('renders the section heading', () => {
		render(<Projects />);
		expect(screen.getByRole('heading', { level: 2, name: /Products I’ve led/ })).toBeDefined();
	});

	test('shows every flagship with its metric', () => {
		render(<Projects />);
		for (const title of ['GPI Designer', 'Track the Tube', 'AirPave', 'HS2']) {
			expect(screen.getByRole('heading', { name: title })).toBeDefined();
		}
		for (const metric of ['Live', '11 lines', 'In operation', '£3m+']) {
			expect(screen.getByText(metric)).toBeDefined();
		}
	});

	test('uses an anonymised illustration for confidential work', () => {
		render(<Projects />);
		expect(screen.getByRole('img', { name: 'Illustration for AirPave' })).toBeDefined();
		expect(screen.queryByAltText('AirPave screenshot')).toBeNull();
	});

	test('explains the engineering under the hood where there is a story to tell', () => {
		const { container } = render(<Projects />);
		const notes = container.querySelectorAll('.card__highlight');
		expect(notes).toHaveLength(1);
		expect(notes[0].textContent).toContain('Under the hood');
		expect(notes[0].textContent).toContain('Shares one component library.');
		expect(notes[0].textContent).not.toContain('Built on');
	});

	test('loads the live demo only on request', () => {
		render(<Projects />);
		expect(document.querySelector('iframe')).toBeNull();
		fireEvent.click(screen.getByRole('button', { name: /Try it live/ }));
		expect(screen.getByTitle('Track the Tube, live demo')).toBeDefined();
	});

	test('labels non-product links honestly', () => {
		render(<Projects />);
		expect(screen.getByRole('link', { name: /BBC News feature/ }).getAttribute('href')).toBe(
			'https://example.com/hs2',
		);
	});

	test('links to code and live sites', () => {
		render(<Projects />);
		const hrefs = screen.getAllByRole('link').map((l) => l.getAttribute('href'));
		expect(hrefs).toContain('https://github.com/test/tube');
		expect(hrefs).toContain('https://example.com/gpi');
		expect(hrefs).toContain('/more');
	});

	test('opens project details', () => {
		render(<Projects />);
		fireEvent.click(screen.getByRole('button', { name: 'Open details for GPI Designer' }));
		expect(screen.getByText('Decking configurator.')).toBeDefined();
	});

	test('shows the full engineering note in the detail view', () => {
		render(<Projects />);
		fireEvent.click(screen.getByRole('button', { name: 'AirPave' }));
		expect(screen.getByText('Built on a shared component library.')).toBeDefined();
	});
});
