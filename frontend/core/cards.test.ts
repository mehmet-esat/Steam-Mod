import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseCards } from './cards';

const raw = readFileSync(join(import.meta.dir, '__fixtures__', 'cards-1888930.json'), 'utf8');

describe('parseCards', () => {
	const cards = parseCards(raw);
	test('all regular cards of the game', () => expect(cards.length).toBe(9));
	test('first card name and image', () => {
		const sam = cards.find((c) => c.name === 'Sam and Henry')!;
		expect(sam).toBeDefined();
		expect(sam.image.startsWith('https://community.fastly.steamstatic.com/economy/image/IzMF03bk9WpSBq')).toBe(true);
	});
	test('sorted by name for a stable order', () => {
		const names = cards.map((c) => c.name);
		expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
	});
	test('no cards / bad input', () => {
		expect(parseCards('{"success":true,"results":[]}')).toEqual([]);
		expect(parseCards('<html>')).toEqual([]);
		expect(parseCards('{"success":false}')).toEqual([]);
	});
});
