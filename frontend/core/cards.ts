// Parses the public Steam Community Market search (appid 753, item class 2 = trading card,
// card border 0 = non-foil) for one game's trading cards.

export type Card = { name: string; image: string };

const IMAGE_BASE = 'https://community.fastly.steamstatic.com/economy/image/';

type RawResult = { name?: string; asset_description?: { icon_url?: string; name?: string } };

export function parseCards(json: string): Card[] {
	let results: RawResult[];
	try {
		const j = JSON.parse(json);
		if (!j?.success) return [];
		results = j.results;
	} catch {
		return [];
	}
	if (!Array.isArray(results)) return [];
	const cards: Card[] = [];
	const seen = new Set<string>();
	for (const r of results) {
		const name = r.asset_description?.name ?? r.name;
		const icon = r.asset_description?.icon_url;
		if (!name || !icon || seen.has(name)) continue;
		seen.add(name);
		cards.push({ name, image: IMAGE_BASE + icon });
	}
	return cards.sort((a, b) => a.name.localeCompare(b.name));
}
