import { describe, expect, test } from 'bun:test';
import { ASSET, pickAsset, sgdbGameId } from './sgdb';

const list = (data: unknown[]) => JSON.stringify({ success: true, data });

describe('sgdbGameId', () => {
	test('reads the game id', () => expect(sgdbGameId(JSON.stringify({ success: true, data: { id: 5248, name: 'X' } }))).toBe(5248));
	test('failure / garbage', () => {
		expect(sgdbGameId(JSON.stringify({ success: false, errors: ['Game not found'] }))).toBeNull();
		expect(sgdbGameId('<html>')).toBeNull();
	});
});

describe('pickAsset', () => {
	test('highest score png/jpeg wins, webp skipped', () => {
		const json = list([
			{ url: 'https://cdn2.steamgriddb.com/a.webp', mime: 'image/webp', score: 50 },
			{ url: 'https://cdn2.steamgriddb.com/b.png', mime: 'image/png', score: 3 },
			{ url: 'https://cdn2.steamgriddb.com/c.jpg', mime: 'image/jpeg', score: 9 },
		]);
		expect(pickAsset(json)).toEqual({ url: 'https://cdn2.steamgriddb.com/c.jpg', ext: 'jpg' });
	});
	test('animated/nsfw/humor entries are skipped', () => {
		const json = list([
			{ url: 'https://cdn2.steamgriddb.com/n.png', mime: 'image/png', score: 99, nsfw: true },
			{ url: 'https://cdn2.steamgriddb.com/h.png', mime: 'image/png', score: 98, humor: true },
			{ url: 'https://cdn2.steamgriddb.com/ok.png', mime: 'image/png', score: 1 },
		]);
		expect(pickAsset(json)?.url).toBe('https://cdn2.steamgriddb.com/ok.png');
	});
	test('only cdn2.steamgriddb.com urls are accepted', () => {
		expect(pickAsset(list([{ url: 'https://evil.example/x.png', mime: 'image/png', score: 1 }]))).toBeNull();
	});
	test('empty / garbage', () => {
		expect(pickAsset(list([]))).toBeNull();
		expect(pickAsset('nope')).toBeNull();
	});
});

describe('ASSET', () => {
	test('Steam custom artwork type numbers', () => expect(ASSET).toEqual({ capsule: 0, hero: 1, logo: 2, header: 3 }));
});
