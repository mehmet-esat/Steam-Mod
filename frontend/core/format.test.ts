import { describe, expect, test } from 'bun:test';
import { formatBytes, formatDayHeading, formatLastPlayed, formatPlaytime } from './format';

const ts = (y: number, m: number, d: number, h = 12) => Math.floor(new Date(y, m - 1, d, h).getTime() / 1000);

describe('formatPlaytime', () => {
	test('zero is hidden', () => expect(formatPlaytime(0)).toBe(''));
	test('minutes under an hour', () => expect(formatPlaytime(45)).toBe('45 dakika'));
	test('hours with one decimal and comma', () => expect(formatPlaytime(3654)).toBe('60,9 saat'));
	test('whole hours drop the decimal', () => expect(formatPlaytime(120)).toBe('2 saat'));
});

describe('formatLastPlayed', () => {
	const now = ts(2026, 11, 15, 18);
	test('never played is hidden', () => expect(formatLastPlayed(0, now)).toBe(''));
	test('today', () => expect(formatLastPlayed(ts(2026, 11, 15, 9), now)).toBe('Bugün'));
	test('yesterday', () => expect(formatLastPlayed(ts(2026, 11, 14, 23), now)).toBe('Dün'));
	test('same year', () => expect(formatLastPlayed(ts(2026, 4, 26), now)).toBe('26 Nis'));
	test('other year', () => expect(formatLastPlayed(ts(2024, 4, 26), now)).toBe('26 Nis 2024'));
	test('Turkish month letters', () => expect(formatLastPlayed(ts(2026, 8, 3), now)).toBe('3 Ağu'));
});

describe('formatDayHeading', () => {
	const now = ts(2026, 11, 15);
	test('same year full month', () => expect(formatDayHeading(ts(2026, 6, 2), now)).toBe('2 Haziran'));
	test('other year adds year', () => expect(formatDayHeading(ts(2025, 3, 31), now)).toBe('31 Mart 2025'));
});

describe('formatBytes', () => {
	test('unknown', () => expect(formatBytes(-1)).toBe('—'));
	test('gigabytes like Steam', () => expect(formatBytes(Math.round(119.51 * 1024 ** 3))).toBe('119,51 GB'));
	test('megabytes under 1 GB', () => expect(formatBytes(9570008)).toBe('9,13 MB'));
});
