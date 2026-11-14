// Matching a shortcut's display name to a Steam store search result.

export type SearchResult = { id: number; name: string; type?: string; img?: string };

export function normalizeName(s: string): string {
	return s
		.toLowerCase()
		.replace(/[™®©]/g, '')
		.replace(/[^\p{L}\p{N}]+/gu, ' ')
		.trim()
		.replace(/\s+/g, ' ');
}

const MAX_EXTRA_CHARS = 12;
const SEQUEL_MARK = /^(\d+|[ivx]+)(\s|$)/;

export function pickBestMatch(name: string, results: SearchResult[]): number | null {
	const q = normalizeName(name);
	if (!q) return null;
	const apps = results.filter((r) => !r.type || r.type === 'app');
	const exact = apps.find((r) => normalizeName(r.name) === q);
	if (exact) return exact.id;
	const prefix = apps.find((r) => {
		const n = normalizeName(r.name);
		if (!n.startsWith(q + ' ') || n.length - q.length > MAX_EXTRA_CHARS) return false;
		// "Portal" must not match "Portal 2", nor "Modern Warfare" match "Modern Warfare II".
		return !SEQUEL_MARK.test(n.slice(q.length + 1));
	});
	return prefix ? prefix.id : null;
}
