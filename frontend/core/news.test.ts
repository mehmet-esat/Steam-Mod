import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseNews } from './news';

const raw = readFileSync(join(import.meta.dir, '__fixtures__', 'news-1174180.json'), 'utf8');

describe('parseNews', () => {
	const items = parseNews(raw);

	test('defaults to at most 5 items', () => expect(items.length).toBe(5));
	test('respects max', () => expect(parseNews(raw, 2).length).toBe(2));
	test('first item fields', () => {
		expect(items[0].gid).toBe('1833968530900662');
		expect(items[0].title).toBe('A Bustling Frontier Benefits All Roles in Red Dead Online');
		expect(items[0].date).toBe(1780410594);
		expect(items[0].image).toBe(
			'https://clan.akamai.steamstatic.com/images/36260268/397d74ceed0ca674ed56d6f07a445be4f7a3f5c1.jpg',
		);
		expect(items[0].summary.startsWith('The rising tide lifts all boats')).toBe(true);
	});
	test('summaries are plain text and short', () => {
		for (const i of items) {
			expect(i.summary.length).toBeLessThanOrEqual(200);
			expect(i.summary).not.toMatch(/\[\/?[a-z]|<[a-z/]|\{STEAM_CLAN_IMAGE\}/i);
		}
	});
	test('BBCode tags with attributes are stripped', () => {
		const json = JSON.stringify({
			appnews: { newsitems: [{ gid: '1', title: 't', url: 'u', date: 1, contents: '[p align="start"]Hello[/p][url="https://x"]link[/url] [h2 class=a]Head[/h2]' }] },
		});
		expect(parseNews(json)[0].summary).toBe('Hello link Head');
	});
	test('bad input gives empty list', () => {
		expect(parseNews('not json')).toEqual([]);
		expect(parseNews('{"appnews":{}}')).toEqual([]);
	});
});
