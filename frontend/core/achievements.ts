// Parses the public steamcommunity.com/stats/<appid>/achievements page.
// The page is server-rendered and embeds its data as JSON in <script id="valve-ssr-data">;
// nested loader payloads are JSON-encoded strings, so strings are parsed recursively.

export type Ach = { key: string; name: string; desc: string; icon: string; iconGray?: string };

type RawAch = {
	api_name?: string;
	name?: string;
	description?: string;
	icon_achieved?: string;
	icon_unachieved?: string;
	archived?: boolean;
};

const ICON_BASE = 'https://cdn.fastly.steamstatic.com/steamcommunity/public/images/apps';

function deepParse(v: unknown, depth = 0): unknown {
	if (depth > 8) return v;
	if (typeof v === 'string') {
		const t = v.trimStart();
		if (t.startsWith('{') || t.startsWith('[')) {
			try {
				return deepParse(JSON.parse(v), depth + 1);
			} catch {
				return v;
			}
		}
		return v;
	}
	if (Array.isArray(v)) return v.map((x) => deepParse(x, depth + 1));
	if (v && typeof v === 'object') {
		const out: Record<string, unknown> = {};
		for (const [k, x] of Object.entries(v)) out[k] = deepParse(x, depth + 1);
		return out;
	}
	return v;
}

// Achievements can be split over several arrays (base game + DLC groups): collect them all.
function collectAchievements(v: unknown, out: RawAch[]): void {
	if (Array.isArray(v)) {
		if (v.length > 0 && v.every((x) => x && typeof x === 'object' && 'api_name' in x)) {
			out.push(...(v as RawAch[]));
			return;
		}
		for (const x of v) collectAchievements(x, out);
		return;
	}
	if (v && typeof v === 'object') for (const x of Object.values(v)) collectAchievements(x, out);
}

const iconUrl = (appId: number, file?: string) => (file ? (file.startsWith('http') ? file : `${ICON_BASE}/${appId}/${file}`) : '');

export function parseAchievementsHtml(html: string, appId: number): Ach[] {
	const m = html.match(/<script[^>]*id="valve-ssr-data"[^>]*>([\s\S]*?)<\/script>/);
	if (!m) return [];
	let data: unknown;
	try {
		data = deepParse(JSON.parse(m[1]));
	} catch {
		return [];
	}
	const raw: RawAch[] = [];
	collectAchievements(data, raw);
	const seen = new Set<string>();
	const out: Ach[] = [];
	for (const r of raw) {
		if (!r.api_name || r.archived || seen.has(r.api_name)) continue;
		seen.add(r.api_name);
		const a: Ach = { key: r.api_name, name: r.name ?? r.api_name, desc: r.description ?? '', icon: iconUrl(appId, r.icon_achieved) };
		const gray = iconUrl(appId, r.icon_unachieved);
		if (gray) a.iconGray = gray;
		out.push(a);
	}
	return out;
}
