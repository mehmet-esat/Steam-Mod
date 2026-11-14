// SteamGridDB API v2 response parsing (www.steamgriddb.com/api/v2).

/** Steam's custom artwork types for SteamClient.Apps.SetCustomArtworkForApp. */
export const ASSET = { capsule: 0, hero: 1, logo: 2, header: 3 } as const;
export type AssetName = keyof typeof ASSET;

export type PickedAsset = { url: string; ext: 'png' | 'jpg' };

const CDN = /^https:\/\/cdn2\.steamgriddb\.com\//;
const EXT: Record<string, 'png' | 'jpg'> = { 'image/png': 'png', 'image/jpeg': 'jpg' };

export function sgdbGameId(json: string): number | null {
	try {
		const j = JSON.parse(json);
		return j?.success && typeof j.data?.id === 'number' ? j.data.id : null;
	} catch {
		return null;
	}
}

type RawAsset = { url?: string; mime?: string; score?: number; nsfw?: boolean; humor?: boolean; epilepsy?: boolean };

/** Best-scored static PNG/JPEG from a grids/heroes/logos/icons list. */
export function pickAsset(json: string): PickedAsset | null {
	let data: RawAsset[];
	try {
		const j = JSON.parse(json);
		data = j?.success ? j.data : null;
	} catch {
		return null;
	}
	if (!Array.isArray(data)) return null;
	const ok = data
		.filter((a) => a.url && CDN.test(a.url) && a.mime && EXT[a.mime] && !a.nsfw && !a.humor && !a.epilepsy)
		.sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
	const best = ok[0];
	return best ? { url: best.url!, ext: EXT[best.mime!] } : null;
}
