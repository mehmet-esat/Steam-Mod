// Data service: one in-memory State, persisted through the Lua backend, plus cached Steam lookups.

import { Ach, parseAchievementsHtml } from '../core/achievements';
import { asText, parseHttp } from '../core/ffi';
import { normalizeName, pickBestMatch, SearchResult } from '../core/match';
import { Card, parseCards } from '../core/cards';
import { EventItem, parseEvents } from '../core/events';
import { parseNews } from '../core/news';
import {
	addPlaySession,
	cacheGet,
	cachePut,
	emptyState,
	parseState,
	setAll,
	setMatch,
	setSetting,
	State,
	toggleAch,
} from '../core/state';

const HOUR = 3600_000;
const TTL = { news: 6 * HOUR, ach: 7 * 24 * HOUR, size: 24 * HOUR, search: 24 * HOUR };
/** Bump when a parser changes so cached results from older parsers are ignored. */
const PARSER_VERSION = 3;

let state: State = emptyState();
let loaded: Promise<State> | null = null;
let saveTimer: ReturnType<typeof setTimeout> | null = null;
const listeners = new Set<() => void>();
const inflight = new Map<string, Promise<unknown>>();

const nowSec = () => Math.floor(Date.now() / 1000);

export function getState(): State {
	return state;
}

export function subscribe(fn: () => void): () => void {
	listeners.add(fn);
	return () => listeners.delete(fn);
}

function update(next: State, persist = true): void {
	state = next;
	for (const fn of listeners) fn();
	if (persist) saveState(next);
}

export function loadState(): Promise<State> {
	if (!loaded) {
		loaded = (async () => {
			const raw = asText(await backend.read_state());
			const { state: s, corrupt } = parseState(raw);
			if (corrupt) {
				console.warn('[NativeShortcuts] state.json was corrupt, backing up and starting fresh');
				await backend.backup_state();
			}
			state = s;
			return s;
		})();
	}
	return loaded;
}

/** Test-only: forget the in-memory singleton so each test starts clean. */
export function _resetForTests(): void {
	state = emptyState();
	loaded = null;
	inflight.clear();
}

/** Forgets all matches, achievements, playtime and cache (the current file is kept as state.json.bak). */
export function resetState(): void {
	backend
		.backup_state()
		.catch((e: unknown) => console.error('[NativeShortcuts] backup before reset failed', e))
		.finally(() => update(emptyState()));
}

export async function saveState(s: State): Promise<void> {
	if (saveTimer) clearTimeout(saveTimer);
	saveTimer = setTimeout(() => {
		saveTimer = null;
		backend.write_state(JSON.stringify(s)).catch((e: unknown) => console.error('[NativeShortcuts] save failed', e));
	}, 300);
}

async function fetchText(url: string): Promise<string | null> {
	const r = parseHttp(await backend.http_get(url));
	return r.status === 200 ? r.body : null;
}

async function cached<T>(key: string, ttl: number, load: () => Promise<T | null>): Promise<T | null> {
	await loadState();
	const hit = cacheGet<T>(state, key, ttl, Date.now());
	if (hit !== undefined) return hit;
	// Concurrent callers (e.g. the two play bars) share one in-flight load.
	const running = inflight.get(key);
	if (running) return running as Promise<T | null>;
	const p = (async () => {
		try {
			const v = await load();
			if (v !== null) update(cachePut(state, key, v, Date.now()));
			return v;
		} finally {
			inflight.delete(key);
		}
	})();
	inflight.set(key, p);
	return p;
}

/** Store search; `null` when the request failed (as opposed to an empty result). */
async function searchSteamOrNull(term: string): Promise<SearchResult[] | null> {
	const q = term.trim();
	if (!q) return [];
	return cached<SearchResult[]>(`search:${q.toLowerCase()}`, TTL.search, async () => {
		const body = await fetchText(
			`https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(q)}&l=english&cc=TR`,
		);
		if (!body) return null;
		try {
			const items = JSON.parse(body).items ?? [];
			return items.map((i: { id: number; name: string; type?: string; tiny_image?: string }) => ({
				id: i.id,
				name: i.name,
				type: i.type,
				img: i.tiny_image,
			}));
		} catch {
			return null;
		}
	});
}

export async function searchSteam(term: string): Promise<SearchResult[]> {
	return (await searchSteamOrNull(term)) ?? [];
}

/** Stored match, else an automatic one (persisted). `null` when nothing fits. */
export async function resolveMatch(shortcutId: number, displayName: string): Promise<number | null> {
	await loadState();
	// `nomatch:<id>` = the user cleared the match (permanent); `nomatch:<id>:<name>` = auto search found
	// nothing for this name (a rename tries again).
	const autoKey = `nomatch:${shortcutId}:${normalizeName(displayName)}`;
	const decided = () =>
		state.matches[shortcutId] ?? (state.cache[`nomatch:${shortcutId}`] || state.cache[autoKey] ? null : undefined);
	const before = decided();
	if (before !== undefined) return before;
	const results = await searchSteamOrNull(displayName);
	// The user may have picked (or cleared) a match while the search was running.
	const meanwhile = decided();
	if (meanwhile !== undefined) return meanwhile;
	if (results === null) return null; // request failed: try again next time, remember nothing
	const id = pickBestMatch(displayName, results);
	if (id) update(setMatch(state, shortcutId, id));
	else update(cachePut(state, autoKey, true, Date.now()));
	return id;
}

export function setManualMatch(shortcutId: number, appId: number | null): void {
	const s = setMatch(state, shortcutId, appId);
	const cache = { ...s.cache };
	if (appId === null) cache[`nomatch:${shortcutId}`] = { t: Date.now(), v: true };
	else delete cache[`nomatch:${shortcutId}`];
	update({ ...s, cache });
}

export async function getCards(appId: number): Promise<Card[]> {
	const r = await cached<Card[]>(`cards:v${PARSER_VERSION}:${appId}`, TTL.ach, async () => {
		const body = await fetchText(
			`https://steamcommunity.com/market/search/render/?norender=1&appid=753&category_753_Game%5B%5D=tag_app_${appId}&category_753_item_class%5B%5D=tag_item_class_2&category_753_cardborder%5B%5D=tag_cardborder_0&count=30&l=english`,
		);
		return body === null ? null : parseCards(body);
	});
	return r ?? [];
}

export async function getAchievements(appId: number): Promise<Ach[]> {
	const r = await cached<Ach[]>(`ach:v${PARSER_VERSION}:${appId}`, TTL.ach, async () => {
		const html = await fetchText(`https://steamcommunity.com/stats/${appId}/achievements/?l=turkish`);
		return html === null ? null : parseAchievementsHtml(html, appId);
	});
	return r ?? [];
}

/** Partner events (with capsule images, like Steam's own feed); falls back to plain announcements. */
export async function getNews(appId: number): Promise<EventItem[]> {
	const r = await cached<EventItem[]>(`news:v${PARSER_VERSION}:${appId}`, TTL.news, async () => {
		const events = await fetchText(
			`https://store.steampowered.com/events/ajaxgetadjacentpartnerevents/?appid=${appId}&count_before=0&count_after=5&lang_list=21_0`,
		);
		const parsed = events === null ? [] : parseEvents(events, appId);
		if (parsed.length > 0) return parsed;
		const body = await fetchText(
			`https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/?appid=${appId}&count=5&maxlength=0&feeds=steam_community_announcements`,
		);
		if (body === null) return events === null ? null : [];
		return parseNews(body).map((n) => ({ ...n, type: 'Duyuru' }));
	});
	return r ?? [];
}

export async function getFolderSize(shortcutId: number, dir: string): Promise<number> {
	const r = await cached<number>(`size:${shortcutId}:${dir}`, TTL.size, async () => {
		const n = Number(await backend.folder_size(dir));
		return Number.isFinite(n) ? n : -1;
	});
	return r ?? -1;
}

/** Replaces the whole state (built by a pure core/state function) and persists it. */
export function replaceState(next: State): void {
	update(next);
}

export function setSettingValue(key: string, value: string): void {
	update(setSetting(state, key, value));
}

export function toggleAchievement(shortcutId: number, key: string): void {
	update(toggleAch(state, shortcutId, key, nowSec()));
}

export function setAllAchievements(shortcutId: number, keys: string[], unlocked: boolean): void {
	update(setAll(state, shortcutId, keys, unlocked, nowSec()));
}

// ── Playtime tracking (Steam does not track shortcut playtime) ──

const running = new Map<number, number>();

export function startPlaytimeTracking(isShortcut: (appId: number) => boolean): () => void {
	const sessions = (window as any).SteamClient?.GameSessions;
	if (typeof sessions?.RegisterForAppLifetimeNotifications !== 'function') return () => {};
	// Must be called as a method: SteamClient functions throw "Unknown method" when unbound.
	const handle = sessions.RegisterForAppLifetimeNotifications((n: { unAppID: number; bRunning: boolean }) => {
		const id = n.unAppID >>> 0;
		if (!isShortcut(id)) return;
		if (n.bRunning) {
			if (!running.has(id)) running.set(id, nowSec());
			return;
		}
		const start = running.get(id);
		running.delete(id);
		if (start !== undefined) loadState().then(() => update(addPlaySession(state, id, start, nowSec())));
	});
	return () => handle?.unregister?.();
}
