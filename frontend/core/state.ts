// Persistent plugin state. All functions are pure and return new objects.

export type State = {
	version: 1;
	/** shortcut app id -> matched Steam store app id */
	matches: Record<string, number>;
	/** shortcut app id -> achievement key -> unlock unix time (s) */
	unlocked: Record<string, Record<string, number>>;
	/** shortcut app id -> tracked play time (Steam does not track shortcuts) */
	playtime: Record<string, { seconds: number; last: number }>;
	/** cache key -> { t: stored at (ms), v: value } */
	cache: Record<string, { t: number; v: unknown }>;
};

export function emptyState(): State {
	return { version: 1, matches: {}, unlocked: {}, playtime: {}, cache: {} };
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

export function parseState(raw: string | null): { state: State; corrupt: boolean } {
	if (!raw) return { state: emptyState(), corrupt: false };
	let data: unknown;
	try {
		data = JSON.parse(raw);
	} catch {
		return { state: emptyState(), corrupt: true };
	}
	if (!isObj(data)) return { state: emptyState(), corrupt: true };
	const base = emptyState();
	const section = <K extends keyof State>(k: K): State[K] => (isObj(data[k]) ? (data[k] as State[K]) : base[k]);
	return {
		state: { version: 1, matches: section('matches'), unlocked: section('unlocked'), playtime: section('playtime'), cache: section('cache') },
		corrupt: false,
	};
}

export function toggleAch(s: State, shortcutId: number, key: string, now: number): State {
	const cur = { ...(s.unlocked[shortcutId] ?? {}) };
	if (key in cur) delete cur[key];
	else cur[key] = now;
	return { ...s, unlocked: { ...s.unlocked, [shortcutId]: cur } };
}

export function setAll(s: State, shortcutId: number, keys: string[], unlocked: boolean, now: number): State {
	const prev = s.unlocked[shortcutId] ?? {};
	const next: Record<string, number> = {};
	if (unlocked) {
		Object.assign(next, prev);
		for (const k of keys) if (!(k in next)) next[k] = now;
	}
	return { ...s, unlocked: { ...s.unlocked, [shortcutId]: next } };
}

export function unlockedCount(s: State, shortcutId: number, keys: string[]): number {
	const cur = s.unlocked[shortcutId] ?? {};
	return keys.filter((k) => k in cur).length;
}

export function cacheGet<T>(s: State, k: string, ttlMs: number, now: number): T | undefined {
	const e = s.cache[k];
	if (!e || now - e.t > ttlMs) return undefined;
	return e.v as T;
}

export function cachePut(s: State, k: string, v: unknown, now: number): State {
	return { ...s, cache: { ...s.cache, [k]: { t: now, v } } };
}

export function setMatch(s: State, shortcutId: number, appId: number | null): State {
	const matches = { ...s.matches };
	if (appId === null) delete matches[shortcutId];
	else matches[shortcutId] = appId;
	return { ...s, matches };
}

export function addPlaySession(s: State, shortcutId: number, start: number, end: number): State {
	if (end <= start) return s;
	const prev = s.playtime[shortcutId] ?? { seconds: 0, last: 0 };
	return {
		...s,
		playtime: { ...s.playtime, [shortcutId]: { seconds: prev.seconds + (end - start), last: Math.max(prev.last, end) } },
	};
}
