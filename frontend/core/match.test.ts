import { describe, expect, test } from 'bun:test';
import { normalizeName, pickBestMatch } from './match';

describe('normalizeName', () => {
	test('strips marks and punctuation', () =>
		expect(normalizeName('Call of Duty®: Modern Warfare®')).toBe('call of duty modern warfare'));
	test('trademark and spacing', () => expect(normalizeName('  Need for Speed™  Unbound ')).toBe('need for speed unbound'));
	test('apostrophes removed', () => expect(normalizeName("Assassin's Creed")).toBe('assassin s creed'));
});

describe('pickBestMatch', () => {
	test('exact normalized match wins', () =>
		expect(pickBestMatch('Call of Duty: Modern Warfare', [{ id: 2000950, name: 'Call of Duty®: Modern Warfare®', type: 'app' }])).toBe(2000950));
	test('no match for abbreviations', () => expect(pickBestMatch('ac1', [{ id: 1, name: "Assassin's Creed" }])).toBeNull());
	test('prefix match within 12 chars', () =>
		expect(pickBestMatch('The Wolf Among Us', [{ id: 250320, name: 'The Wolf Among Us: Remastered' }])).toBe(250320));
	test('prefix too long rejected', () =>
		expect(pickBestMatch('Portal', [{ id: 9, name: 'Portal Stories: Mel and Friends Deluxe' }])).toBeNull());
	test('exact beats earlier prefix', () =>
		expect(pickBestMatch('Portal 2', [{ id: 1, name: 'Portal 2 Soundtrack' }, { id: 620, name: 'Portal 2' }])).toBe(620));
	test('sequels are not prefix matches', () => {
		expect(pickBestMatch('Portal', [{ id: 620, name: 'Portal 2' }])).toBeNull();
		expect(pickBestMatch('Call of Duty: Modern Warfare', [{ id: 3595230, name: 'Call of Duty®: Modern Warfare® II' }])).toBeNull();
	});
	test('non-app types skipped', () => expect(pickBestMatch('Portal 2', [{ id: 5, name: 'Portal 2', type: 'dlc' }])).toBeNull());
	test('empty results', () => expect(pickBestMatch('x', [])).toBeNull());
});
