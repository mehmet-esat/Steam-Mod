// Parses store.steampowered.com/events/ajaxgetadjacentpartnerevents — the same partner
// events (with capsule images) that Steam's own "Aktivite" feed shows on owned-game pages.

import { NewsItem } from './news';

export type EventItem = NewsItem & { type: string };

const LANG_TURKISH = 21;
const LANG_ENGLISH = 0;
const CLAN_IMAGE_BASE = 'https://clan.akamai.steamstatic.com/images';
const CLAN_STEAMID_BASE = 103582791429521408n;
const SUMMARY_MAX = 200;

const TYPE_LABELS: Record<number, string> = {
	12: 'Küçük Güncelleme',
	13: 'Güncelleme',
	14: 'Büyük Güncelleme',
	28: 'Haber',
	35: 'Oyun İçi Etkinlik',
};

export function eventTypeLabel(type: number): string {
	return TYPE_LABELS[type] ?? 'Duyuru';
}

const pick = (arr: unknown): string | undefined => {
	if (!Array.isArray(arr)) return undefined;
	const v = arr[LANG_TURKISH] ?? arr[LANG_ENGLISH];
	return typeof v === 'string' && v ? v : undefined;
};

function clanAccountId(steamId: unknown): string | null {
	try {
		const id = BigInt(String(steamId)) - CLAN_STEAMID_BASE;
		return id > 0n ? id.toString() : null;
	} catch {
		return null;
	}
}

const clip = (s: string) => (s.length <= SUMMARY_MAX ? s : s.slice(0, SUMMARY_MAX - 1).replace(/\s+\S*$/, '') + '…');

type RawEvent = { gid?: string; clan_steamid?: string; event_name?: string; event_type?: number; rtime32_start_time?: number; jsondata?: string };

export function parseEvents(json: string, appId: number, max = 5): EventItem[] {
	let events: RawEvent[];
	try {
		events = JSON.parse(json)?.events;
	} catch {
		return [];
	}
	if (!Array.isArray(events)) return [];
	return events.slice(0, max).map((e) => {
		let jd: Record<string, unknown> = {};
		try {
			jd = JSON.parse(e.jsondata ?? '{}');
		} catch {
			/* no extra data */
		}
		const gid = String(e.gid ?? '');
		const item: EventItem = {
			gid,
			title: e.event_name ?? '',
			url: `https://store.steampowered.com/news/app/${appId}/view/${gid}`,
			date: e.rtime32_start_time ?? 0,
			summary: clip((pick(jd.localized_summary) ?? pick(jd.localized_subtitle) ?? '').replace(/\s+/g, ' ').trim()),
			type: eventTypeLabel(e.event_type ?? 0),
		};
		const capsule = pick(jd.localized_capsule_image);
		const clan = clanAccountId(e.clan_steamid);
		if (capsule && clan) item.image = `${CLAN_IMAGE_BASE}/${clan}/${capsule}`;
		return item;
	});
}
