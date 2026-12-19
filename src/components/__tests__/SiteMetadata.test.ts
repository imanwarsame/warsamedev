import { describe, expect, test } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(__dirname, '../../..');
const read = (file: string) => readFileSync(resolve(root, file), 'utf8');

describe('Site metadata for search and AI tools', () => {
	test('index.html carries valid Person data for the site owner', () => {
		const html = read('index.html');
		const match = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
		expect(match).not.toBeNull();
		const person = JSON.parse(match![1]);
		expect(person['@type']).toBe('Person');
		expect(person.name).toBe('Iman Warsame');
		expect(person.url).toBe('https://warsame.dev/');
		expect(person.worksFor.name).toBe('Ramboll');
		expect(person.sameAs).toContain('https://github.com/imanwarsame');
	});

	test('keeps the phone number out of public metadata', () => {
		expect(read('index.html')).not.toMatch(/\+45|91 11 31 40/);
		expect(read('public/llms.txt')).not.toMatch(/\+45|91 11 31 40/);
	});

	test('llms.txt follows the format: H1, summary quote, then link sections', () => {
		const lines = read('public/llms.txt').split('\n');
		expect(lines[0]).toBe('# Iman Warsame');
		expect(lines.find((l) => l.trim() !== '' && l !== lines[0])).toMatch(/^> /);
		expect(lines.filter((l) => l.startsWith('## ')).length).toBeGreaterThan(3);
	});

	test('llms.txt lists every article on the site', () => {
		const txt = read('public/llms.txt');
		const articles: { title: string; url: string }[] = JSON.parse(
			read('public/articles/index.json'),
		);
		for (const a of articles) {
			expect(txt, a.title).toContain(`https://warsame.dev${a.url}`);
		}
	});
});
