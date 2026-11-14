import { beforeEach, describe, expect, test } from 'bun:test';

// Fake Millennium backend; api.ts reads the global `backend`.
type Http = (url: string) => Promise<string>;
const fake = {
	http: (async () => '0\n') as Http,
	stateFile: '',
	backups: 0,
	sizeCalls: 0,
};
(globalThis as any).backend = {
	http_get: (url: string) => fake.http(url),
	read_state: async () => fake.stateFile,
	write_state: async (json: string) => {
		fake.stateFile = json;
		return true;
	},
	backup_state: async () => {
		fake.backups++;
		return true;
	},
	folder_size: async () => {
		fake.sizeCalls++;
		await new Promise((r) => setTimeout(r, 20));
		return 1234;
	},
};

const api = await import('./api');

const searchBody = (items: { id: number; name: string }[]) => '200\n' + JSON.stringify({ items: items.map((i) => ({ ...i, type: 'app' })) });

beforeEach(() => {
	fake.http = async () => '0\n';
	fake.stateFile = '';
	fake.backups = 0;
	fake.sizeCalls = 0;
	api._resetForTests();
});

describe('resolveMatch', () => {
	test('network failure does not permanently disable auto-match', async () => {
		fake.http = async () => '0\n';
		expect(await api.resolveMatch(1, 'Portal 2')).toBeNull();
		fake.http = async () => searchBody([{ id: 620, name: 'Portal 2' }]);
		expect(await api.resolveMatch(1, 'Portal 2')).toBe(620);
	});

	test('a genuine no-result search is remembered', async () => {
		let calls = 0;
		fake.http = async () => {
			calls++;
			return searchBody([]);
		};
		expect(await api.resolveMatch(2, 'ac1')).toBeNull();
		expect(await api.resolveMatch(2, 'ac1')).toBeNull();
		expect(calls).toBe(1);
	});

	test('renaming a shortcut retries a remembered no-match', async () => {
		fake.http = async (url) => (url.includes('tlou1') ? searchBody([]) : searchBody([{ id: 1888930, name: 'The Last of Us™ Part I' }]));
		expect(await api.resolveMatch(5, 'tlou1')).toBeNull();
		expect(await api.resolveMatch(5, 'The Last of Us Part I')).toBe(1888930);
	});

	test('a match cleared by the user is not auto-matched again', async () => {
		fake.http = async () => searchBody([{ id: 620, name: 'Portal 2' }]);
		await api.loadState();
		api.setManualMatch(6, null);
		expect(await api.resolveMatch(6, 'Portal 2')).toBeNull();
	});

	test('a slow auto-match does not overwrite a manual pick made meanwhile', async () => {
		let release!: () => void;
		fake.http = () =>
			new Promise<string>((resolve) => {
				release = () => resolve(searchBody([{ id: 620, name: 'Portal 2' }]));
			});
		const pending = api.resolveMatch(3, 'Portal 2');
		await new Promise((r) => setTimeout(r, 5));
		api.setManualMatch(3, 999);
		release();
		await pending;
		expect(api.getState().matches['3']).toBe(999);
	});
});

describe('cached loads', () => {
	test('concurrent folder size requests walk the folder once', async () => {
		const [a, b] = await Promise.all([api.getFolderSize(4, 'C:\\G'), api.getFolderSize(4, 'C:\\G')]);
		expect([a, b]).toEqual([1234, 1234]);
		expect(fake.sizeCalls).toBe(1);
	});
});

describe('resetState', () => {
	test('backs up the current file before wiping', async () => {
		await api.loadState();
		api.resetState();
		await new Promise((r) => setTimeout(r, 5));
		expect(fake.backups).toBe(1);
	});
});
