import { describe, expect, test } from 'bun:test';
import { asText, parseHttp } from './ffi';

describe('asText', () => {
	test('string stays', () => expect(asText('abc')).toBe('abc'));
	test('object auto-parsed by Millennium is re-serialized', () => expect(asText({ version: 1 })).toBe('{"version":1}'));
	test('number becomes its text', () => expect(asText(0)).toBe('0'));
	test('null/undefined become empty', () => {
		expect(asText(null)).toBe('');
		expect(asText(undefined)).toBe('');
	});
});

describe('parseHttp', () => {
	test('status and body', () => expect(parseHttp('200\n{"a":1}')).toEqual({ status: 200, body: '{"a":1}' }));
	test('body keeps its own newlines', () => expect(parseHttp('200\na\nb')).toEqual({ status: 200, body: 'a\nb' }));
	test('blocked request auto-parsed to number 0', () => expect(parseHttp(0)).toEqual({ status: 0, body: '' }));
	test('garbage is status 0', () => expect(parseHttp('nonsense')).toEqual({ status: 0, body: '' }));
});
