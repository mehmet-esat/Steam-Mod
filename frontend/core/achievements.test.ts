import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseAchievementsHtml } from './achievements';

const fixture = (f: string) => readFileSync(join(import.meta.dir, '__fixtures__', f), 'utf8');

describe('parseAchievementsHtml', () => {
	const list = parseAchievementsHtml(fixture('achievements-1174180.html'), 1174180);

	test('finds all RDR2 achievements', () => {
		expect(list.length).toBe(51);
	});
	test('first entry has name, desc and icon urls', () => {
		expect(list[0]).toEqual({
			key: 'Achievement1',
			name: 'Back in the Mud',
			desc: 'Complete Chapter 1.',
			icon: 'https://cdn.fastly.steamstatic.com/steamcommunity/public/images/apps/1174180/3f5b6b4295a58d39b7619e5723f94b8f475dd81e.jpg',
			iconGray: 'https://cdn.fastly.steamstatic.com/steamcommunity/public/images/apps/1174180/568f85f53b033f055842013c775ed57d813e3c8f.jpg',
		});
	});
	test('keys are unique and every entry is complete', () => {
		expect(new Set(list.map((a) => a.key)).size).toBe(list.length);
		for (const a of list) {
			expect(a.name.length).toBeGreaterThan(0);
			expect(a.icon.startsWith('https://')).toBe(true);
		}
	});
	test('achievements split over base game and DLC groups are all collected', () => {
		expect(parseAchievementsHtml(fixture('achievements-620.html'), 620).length).toBe(51);
	});
	test('garbage gives empty list', () => {
		expect(parseAchievementsHtml('<html>nothing</html>', 1)).toEqual([]);
		expect(parseAchievementsHtml('<script id="valve-ssr-data">{bad</script>', 1)).toEqual([]);
	});
});
