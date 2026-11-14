import { describe, expect, test } from 'bun:test';
import { shortcutDir } from './paths';

describe('shortcutDir', () => {
	test('quoted start dir is unquoted', () => expect(shortcutDir('"C:\\G\\x.exe"', '"C:\\Games\\X\\"')).toBe('C:\\Games\\X\\'));
	test('plain start dir kept', () => expect(shortcutDir('', 'C:\\Games\\X\\')).toBe('C:\\Games\\X\\'));
	test('falls back to the exe folder', () => expect(shortcutDir('"C:\\Games\\Y\\y.exe"', '')).toBe('C:\\Games\\Y'));
	test('blank start dir (only quotes) falls back too', () => expect(shortcutDir('"C:\\Games\\Y\\y.exe"', '""')).toBe('C:\\Games\\Y'));
	test('nothing known', () => expect(shortcutDir('', '')).toBe(''));
});
