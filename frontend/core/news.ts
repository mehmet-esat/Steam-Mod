// Parses ISteamNews/GetNewsForApp/v2 responses into feed items.

export type NewsItem = { gid: string; title: string; url: string; date: number; summary: string; image?: string };

const CLAN_IMAGE_BASE = 'https://clan.akamai.steamstatic.com/images';
const SUMMARY_MAX = 200;

const expandClanImage = (s: string) => s.replace('{STEAM_CLAN_IMAGE}', CLAN_IMAGE_BASE);

function firstImage(contents: string): string | undefined {
	const m = contents.match(/\[img[^\]]*\]\s*([^\[\s]+)\s*\[\/img\]|<img[^>]+src="([^"]+)"/i);
	const src = m?.[1] ?? m?.[2];
	return src ? expandClanImage(src) : undefined;
}

function plainText(contents: string): string {
	return contents
		.replace(/\[img[^\]]*\][\s\S]*?\[\/img\]/gi, ' ')
		.replace(/\[(previewyoutube|video)[^\]]*\][\s\S]*?\[\/\1\]/gi, ' ')
		.replace(/\[\/?[a-z0-9*]+(?:[ =][^\]]*)?\]/gi, ' ')
		.replace(/<[^>]+>/g, ' ')
		.replace(/\{STEAM_CLAN_IMAGE\}\S*/g, ' ')
		.replace(/&nbsp;/g, ' ')
		.replace(/&amp;/g, '&')
		.replace(/\s+/g, ' ')
		.trim();
}

function truncate(s: string, max: number): string {
	if (s.length <= max) return s;
	const cut = s.slice(0, max - 1);
	const space = cut.lastIndexOf(' ');
	return (space > max * 0.6 ? cut.slice(0, space) : cut) + '…';
}

type RawNews = { gid?: string; title?: string; url?: string; date?: number; contents?: string };

export function parseNews(json: string, max = 5): NewsItem[] {
	let items: RawNews[];
	try {
		items = JSON.parse(json)?.appnews?.newsitems;
	} catch {
		return [];
	}
	if (!Array.isArray(items)) return [];
	return items.slice(0, max).map((i) => {
		const contents = i.contents ?? '';
		const item: NewsItem = {
			gid: String(i.gid ?? ''),
			title: i.title ?? '',
			url: i.url ?? '',
			date: i.date ?? 0,
			summary: truncate(plainText(contents), SUMMARY_MAX),
		};
		const image = firstImage(contents);
		if (image) item.image = image;
		return item;
	});
}
