import { describe, expect, test } from 'bun:test';
import {
	addPlaySession,
	markArt,
	clearArtRecord,
	setSetting,
	cacheGet,
	cachePut,
	emptyState,
	parseState,
	setAll,
	setMatch,
	toggleAch,
	unlockedCount,
} from './state';

describe('parseState', () => {
	test('null gives empty, not corrupt', () => {
		expect(parseState(null)).toEqual({ state: emptyState(), corrupt: false });
	});
	test('empty string gives empty, not corrupt', () => {
		expect(parseState('')).toEqual({ state: emptyState(), corrupt: false });
	});
	test('bad json gives empty and corrupt', () => {
		expect(parseState('{bad')).toEqual({ state: emptyState(), corrupt: true });
	});
	test('wrong shape is corrupt', () => {
		expect(parseState('[1,2]').corrupt).toBe(true);
	});
	test('valid json round-trips', () => {
		const s = setMatch(emptyState(), 5, 10);
		expect(parseState(JSON.stringify(s))).toEqual({ state: s, corrupt: false });
	});
	test('missing sections are filled in', () => {
		expect(parseState('{"version":1,"matches":{"1":2}}').state.unlocked).toEqual({});
	});
});

describe('achievements', () => {
	test('toggle twice removes the key', () => {
		let s = toggleAch(emptyState(), 7, 'A', 100);
		expect(s.unlocked['7']).toEqual({ A: 100 });
		s = toggleAch(s, 7, 'A', 200);
		expect(s.unlocked['7']).toEqual({});
	});
	test('toggle does not mutate input', () => {
		const s0 = emptyState();
		toggleAch(s0, 7, 'A', 100);
		expect(s0.unlocked).toEqual({});
	});
	test('setAll true keeps existing timestamps and adds new ones', () => {
		let s = toggleAch(emptyState(), 7, 'A', 50);
		s = setAll(s, 7, ['A', 'B'], true, 1000);
		expect(s.unlocked['7']).toEqual({ A: 50, B: 1000 });
	});
	test('setAll false clears', () => {
		let s = setAll(emptyState(), 7, ['A', 'B'], true, 1000);
		s = setAll(s, 7, ['A', 'B'], false, 2000);
		expect(s.unlocked['7']).toEqual({});
	});
	test('unlockedCount ignores keys not in list', () => {
		let s = setAll(emptyState(), 7, ['A', 'B', 'OLD'], true, 1);
		expect(unlockedCount(s, 7, ['A', 'B', 'C'])).toBe(2);
		expect(unlockedCount(s, 8, ['A'])).toBe(0);
	});
});

describe('cache', () => {
	test('fresh entry returned, expired entry undefined', () => {
		const s = cachePut(emptyState(), 'k', { x: 1 }, 1000);
		expect(cacheGet<{ x: number }>(s, 'k', 500, 1400)).toEqual({ x: 1 });
		expect(cacheGet(s, 'k', 500, 1600)).toBeUndefined();
		expect(cacheGet(s, 'missing', 500, 1000)).toBeUndefined();
	});
});

describe('matches', () => {
	test('setMatch null deletes', () => {
		let s = setMatch(emptyState(), 3, 99);
		expect(s.matches['3']).toBe(99);
		s = setMatch(s, 3, null);
		expect('3' in s.matches).toBe(false);
	});
});

describe('settings and artwork record', () => {
	test('old files without the new sections still load', () => {
		const { state } = parseState('{"version":1,"matches":{}}');
		expect(state.settings).toEqual({});
		expect(state.art).toEqual({});
	});
	test('clearArtRecord forgets applied artwork and stamps the art version', () => {
		let s = markArt(emptyState(), 9, ['hero']);
		s = clearArtRecord(s, '2');
		expect(s.art).toEqual({});
		expect(s.settings.artVersion).toBe('2');
	});
	test('setSetting and markArt', () => {
		let s = setSetting(emptyState(), 'sgdbKey', 'abc');
		expect(s.settings.sgdbKey).toBe('abc');
		s = markArt(s, 9, ['hero', 'logo']);
		s = markArt(s, 9, ['logo', 'icon']);
		expect(s.art['9']).toEqual(['hero', 'logo', 'icon']);
	});
});

describe('playtime', () => {
	test('sessions accumulate seconds and last end time', () => {
		let s = addPlaySession(emptyState(), 9, 1000, 1000 + 90 * 60);
		s = addPlaySession(s, 9, 9000, 9000 + 30);
		expect(s.playtime['9']).toEqual({ seconds: 90 * 60 + 30, last: 9030 });
	});
	test('negative or zero sessions are ignored', () => {
		const s = addPlaySession(emptyState(), 9, 1000, 900);
		expect(s.playtime['9']).toBeUndefined();
	});
});
