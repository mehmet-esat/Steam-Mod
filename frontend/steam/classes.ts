// Native Steam class names, looked up from webpack class modules at runtime
// (see docs/notes/steam-dom.md §d). Each lookup yields "<hashed> <Semantic>" so the
// result matches what Steam renders on owned-game pages.

import { findClassModule } from 'millennium';

type ClassModule = Record<string, string>;

const modules: Record<string, ClassModule | undefined> = {};

const finders: Record<string, (m: any) => boolean> = {
	playBar: (m) => !!(m.GameStat && m.PlayBarLabel),
	section: (m) => !!(m.AppDetailsSection && m.RightColumnSection),
	header: (m) => !!(m.SectionHeader && m.LabelText),
	links: (m) => !!m.LinksSectionBody,
	ach: (m) => !!(m.UnlockedLabel && m.IconRow),
	activity: (m) => !!(m.AppActivityDay && m.PartnerEventMediumImage_Container),
	columns: (m) => !!(m.ColumnContainer && m.SeekTarget),
	cards: (m) => !!(m.CardWrapper && m.CardsLeft),
};

function mod(name: keyof typeof finders): ClassModule {
	if (!(name in modules)) {
		try {
			modules[name] = findClassModule(finders[name]) as ClassModule | undefined;
		} catch {
			modules[name] = undefined;
		}
	}
	return modules[name] ?? {};
}

/** `c('playBar', 'GameStat', 'Panel')` → "_hash GameStat Panel" (unknown keys pass through as plain names). */
export function c(module: keyof typeof finders, ...keys: string[]): string {
	const m = mod(module);
	return keys.map((k) => (m[k] ? `${m[k]} ${k}` : k)).join(' ');
}
