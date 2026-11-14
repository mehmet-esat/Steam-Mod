import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { eventTypeLabel, parseEvents } from './events';

const raw = readFileSync(join(import.meta.dir, '__fixtures__', 'events-2000950.json'), 'utf8');

describe('parseEvents', () => {
	const items = parseEvents(raw, 2000950);

	test('returns the events', () => expect(items.length).toBe(5));
	test('first event has capsule image, summary and type', () => {
		expect(items[0]).toEqual({
			gid: '674009530499077792',
			title: 'Call of Duty: Modern Warfare 4 is Live Worldwide — Play Now!',
			url: 'https://store.steampowered.com/news/app/2000950/view/674009530499077792',
			date: 1792781160,
			summary: expect.stringMatching(/^Modern Warfare 4 is now live!/),
			image: 'https://clan.akamai.steamstatic.com/images/43763522/7806d4c7d98fd557b9367101540078b48afaf10d.jpg',
			type: 'Haber',
		});
	});
	test('turkish text is preferred over english when present', () => {
		const json = JSON.stringify({
			events: [
				{
					gid: '1',
					clan_steamid: '103582791429521409',
					event_name: 'EN',
					event_type: 35,
					rtime32_start_time: 5,
					jsondata: JSON.stringify({
						localized_summary: Object.assign(Array(22).fill(null), { 0: 'english', 21: 'türkçe' }),
						localized_capsule_image: Object.assign(Array(22).fill(null), { 0: 'en.jpg', 21: 'tr.jpg' }),
					}),
				},
			],
		});
		const [e] = parseEvents(json, 7);
		expect(e.summary).toBe('türkçe');
		expect(e.image).toBe('https://clan.akamai.steamstatic.com/images/1/tr.jpg');
		expect(e.type).toBe('Oyun İçi Etkinlik');
	});
	test('bad input gives empty list', () => {
		expect(parseEvents('nope', 1)).toEqual([]);
		expect(parseEvents('{"success":2}', 1)).toEqual([]);
	});
});

describe('eventTypeLabel', () => {
	test('known and unknown types', () => {
		expect(eventTypeLabel(35)).toBe('Oyun İçi Etkinlik');
		expect(eventTypeLabel(14)).toBe('Büyük Güncelleme');
		expect(eventTypeLabel(999)).toBe('Duyuru');
	});
});
