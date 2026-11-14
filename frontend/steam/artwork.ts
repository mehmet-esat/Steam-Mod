// Fills missing artwork (capsule, header, hero, logo, icon) of non-Steam shortcuts from SteamGridDB.
// Only kinds that are missing are applied; art the user set themself is never replaced.

import { asText, parseHttp } from '../core/ffi';
import { ASSET, AssetName, pickAsset, sgdbGameId } from '../core/sgdb';
import { clearArtRecord, markArt } from '../core/state';
import { getState, loadState, replaceState, resolveMatch } from './api';

const w = window as any;

const LISTS: Record<AssetName | 'icon', (id: number) => string> = {
	capsule: (id) => `/grids/game/${id}?dimensions=600x900&types=static`,
	header: (id) => `/grids/game/${id}?dimensions=920x430,460x215&types=static`,
	hero: (id) => `/heroes/game/${id}?types=static`,
	logo: (id) => `/logos/game/${id}?types=static`,
	icon: (id) => `/icons/game/${id}?types=static`,
};

const URL_GETTERS: Record<AssetName, string> = {
	capsule: 'GetCustomVerticalCapsuleURLs',
	header: 'GetCustomLandcapeImageURLs',
	hero: 'GetCustomHeroImageURLs',
	logo: 'GetCustomLogoImageURLs',
};

export type ArtResult = { status: 'nokey' | 'nomatch' | 'notfound' | 'badkey' | 'done'; applied: string[] };

/** Artwork kinds Steam has no custom image for. */
export function missingKinds(shortcutId: number): AssetName[] {
	const o = w.appStore?.GetAppOverviewByAppID?.(shortcutId);
	if (!o) return [];
	return (Object.keys(URL_GETTERS) as AssetName[]).filter((k) => {
		try {
			return (w.appStore[URL_GETTERS[k]](o) ?? []).length === 0;
		} catch {
			return false;
		}
	});
}

async function sgdb(path: string, key: string): Promise<{ status: number; body: string }> {
	return parseHttp(await backend.sgdb_get(path, key));
}

const running = new Map<number, Promise<ArtResult>>();

export function applyArtwork(shortcutId: number, displayName: string): Promise<ArtResult> {
	const existing = running.get(shortcutId);
	if (existing) return existing;
	const p = doApply(shortcutId, displayName).finally(() => running.delete(shortcutId));
	running.set(shortcutId, p);
	return p;
}

let repaired: Promise<void> | null = null;

async function doApply(shortcutId: number, displayName: string): Promise<ArtResult> {
	await loadState();
	await (repaired ??= repairBrokenArtwork());
	const key = getState().settings.sgdbKey?.trim();
	if (!key) return { status: 'nokey', applied: [] };
	const appId = await resolveMatch(shortcutId, displayName);
	if (!appId) return { status: 'nomatch', applied: [] };

	const already = getState().art[shortcutId] ?? [];
	const kinds: (AssetName | 'icon')[] = missingKinds(shortcutId).filter((k) => !already.includes(k));
	// The icon cannot be detected as "custom", so it is only set once, together with a first fill.
	if (kinds.length > 0 && !already.includes('icon')) kinds.push('icon');
	if (kinds.length === 0) return { status: 'done', applied: [] };

	const game = await sgdb(`/games/steam/${appId}`, key);
	if (game.status === 401 || game.status === 403) return { status: 'badkey', applied: [] };
	const gameId = game.status === 200 ? sgdbGameId(game.body) : null;
	if (!gameId) return { status: 'notfound', applied: [] };

	const applied: string[] = [];
	for (const kind of kinds) {
		try {
			const list = await sgdb(LISTS[kind](gameId), key);
			const pick = list.status === 200 ? pickAsset(list.body) : null;
			if (!pick) continue;
			if (kind === 'icon') {
				const path = asText(await backend.save_icon(String(shortcutId), pick.url, pick.ext));
				if (!path) continue;
				w.SteamClient.Apps.SetShortcutIcon(shortcutId, path);
			} else {
				const b64 = asText(await backend.image_base64(pick.url));
				if (!b64) continue;
				await w.SteamClient.Apps.SetCustomArtworkForApp(shortcutId, b64, pick.ext, ASSET[kind]);
			}
			applied.push(kind);
		} catch (e) {
			console.error('[NativeShortcuts] artwork', kind, e);
		}
	}
	if (applied.length) replaceState(markArt(getState(), shortcutId, applied));
	return { status: 'done', applied };
}

/**
 * Art version 1 downloaded images through a Lua http module that cut binary bodies at the first
 * NUL byte, so everything it applied is broken. Remove exactly what this plugin applied (never the
 * user's own art) and forget it, so the fixed downloader fills it again.
 */
const ART_VERSION = '2';
export async function repairBrokenArtwork(): Promise<void> {
	await loadState();
	const s = getState();
	if (s.settings.artVersion === ART_VERSION) return;
	for (const [id, kinds] of Object.entries(s.art)) {
		for (const kind of kinds) {
			try {
				if (kind === 'icon') w.SteamClient.Apps.SetShortcutIcon(Number(id), '');
				else if (kind in ASSET) await w.SteamClient.Apps.ClearCustomArtworkForApp(Number(id), ASSET[kind as AssetName]);
			} catch (e) {
				console.error('[NativeShortcuts] repair artwork', id, kind, e);
			}
		}
	}
	replaceState(clearArtRecord(getState(), ART_VERSION));
}

/** Runs applyArtwork for every non-Steam shortcut in the library. */
export async function applyArtworkToAll(onProgress?: (done: number, total: number) => void): Promise<number> {
	const shortcuts: { appid: number; display_name: string }[] = (w.appStore?.allApps ?? []).filter((a: any) => a.app_type === 1073741824);
	let filled = 0;
	for (let i = 0; i < shortcuts.length; i++) {
		const r = await applyArtwork(shortcuts[i].appid, shortcuts[i].display_name);
		if (r.status === 'badkey' || r.status === 'nokey') return -1;
		if (r.applied.length) filled++;
		onProgress?.(i + 1, shortcuts.length);
	}
	return filled;
}
