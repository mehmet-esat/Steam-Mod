// Injects the Native Shortcuts UI into the library details page of non-Steam shortcuts.
// Anchors and selectors: docs/notes/steam-dom.md.

import { Component, ReactNode, useEffect, useState } from 'react';
import { shortcutDir } from '../core/paths';
import { AchievementsModal } from '../ui/AchievementsModal';
import { AchievementsPanel } from '../ui/AchievementsPanel';
import { CardsPanel } from '../ui/CardsPanel';
import { ActivityFeed } from '../ui/ActivityFeed';
import { useAsync } from '../ui/hooks';
import { MatchDialog } from '../ui/MatchDialog';
import { StatsBar } from '../ui/StatsBar';
import { CSS, NS_STYLE_ID } from '../ui/styles';
import { TabsRow } from '../ui/TabsRow';
import { getState, resolveMatch, subscribe } from './api';
import { applyArtwork } from './artwork';
import { c } from './classes';

const SHORTCUT_APP_TYPE = 1073741824;
const HOST_ATTR = 'data-ns-host';
const HIDDEN_ATTR = 'data-ns-hidden';

const w = window as any;

export function isShortcut(appId: number): boolean {
	return w.appStore?.GetAppOverviewByAppID?.(appId)?.app_type === SHORTCUT_APP_TYPE;
}

function mainWindow(): { win: Window | null; path: string } {
	const inst = w.SteamUIStore?.WindowStore?.MainWindowInstance;
	return { win: inst?.m_BrowserWindow ?? null, path: inst?.m_history?.location?.pathname ?? '' };
}

function currentShortcutId(path: string): number | null {
	const m = path.match(/^\/library\/app\/(\d+)/);
	if (!m) return null;
	const id = Number(m[1]);
	return isShortcut(id) ? id : null;
}

type Hosts = { stats: HTMLElement[]; links: HTMLElement; left: HTMLElement; right: HTMLElement; overlay: HTMLElement };

function makeHost(doc: Document, name: string, className = ''): HTMLElement {
	const el = doc.createElement('div');
	el.setAttribute(HOST_ATTR, name);
	if (className) el.className = className;
	return el;
}

/** Creates (or re-creates) our host nodes in the page. Returns null if the page isn't ready. */
function placeHosts(doc: Document): Hosts | null {
	const main = doc.querySelector('.AppDetailsMain');
	const columns = main?.querySelector('.ColumnContainer');
	const left = columns?.querySelector(':scope > .LeftColumn');
	const right = columns?.querySelector(':scope > .RightColumn');
	const statsSections = main ? [...main.querySelectorAll<HTMLElement>('.GameStatsSection')] : [];
	if (!main || !columns || !left || !right || statsSections.length === 0) return null;

	// Hide Steam's "non-Steam shortcut" notice (the only native section in the left column).
	for (const sec of left.querySelectorAll<HTMLElement>(':scope > .AppDetailsSection')) {
		sec.classList.add('ns-hidden');
		sec.setAttribute(HIDDEN_ATTR, '1');
	}

	const ensure = (parent: Element, name: string, place: (el: HTMLElement) => void, className = '') => {
		let el = parent.querySelector<HTMLElement>(`:scope > [${HOST_ATTR}="${name}"]`);
		if (!el) {
			el = makeHost(doc, name, className);
			place(el);
		}
		return el;
	};

	const stats = statsSections.map((s, i) => {
		const el = ensure(s, `stats-${i}`, (e) => s.appendChild(e));
		el.style.display = 'contents';
		return el;
	});
	const links = ensure(columns.parentElement!, 'links', (e) => columns.parentElement!.insertBefore(e, columns));
	const leftHost = ensure(left, 'left', (e) => left.prepend(e));
	const rightHost = ensure(right, 'right', (e) => right.prepend(e), c('columns', 'SeekTarget'));
	const overlay = ensure(doc.body, 'overlay', (e) => doc.body.appendChild(e));
	return { stats, links, left: leftHost, right: rightHost, overlay };
}

function removeAll(doc: Document): void {
	doc.querySelectorAll(`[${HOST_ATTR}]`).forEach((e) => e.remove());
	doc.querySelectorAll<HTMLElement>(`[${HIDDEN_ATTR}]`).forEach((e) => {
		e.classList.remove('ns-hidden');
		e.removeAttribute(HIDDEN_ATTR);
	});
}

function ensureStyle(doc: Document): void {
	if (doc.getElementById(NS_STYLE_ID)) return;
	const st = doc.createElement('style');
	st.id = NS_STYLE_ID;
	st.textContent = CSS;
	doc.head.appendChild(st);
}

class Boundary extends Component<{ onError: (e: unknown) => void; children: ReactNode }, { failed: boolean }> {
	state = { failed: false };
	static getDerivedStateFromError() {
		return { failed: true };
	}
	componentDidCatch(e: unknown) {
		this.props.onError(e);
	}
	render() {
		return this.state.failed ? null : this.props.children;
	}
}

function PageApp({ shortcutId, hosts }: { shortcutId: number; hosts: Hosts }) {
	const portal = w.SP_REACTDOM.createPortal as (n: ReactNode, el: Element) => ReactNode;
	const [modal, setModal] = useState<'ach' | 'match' | null>(null);
	const [version, setVersion] = useState(0);
	// Re-resolve the match when it is changed from the match dialog.
	useEffect(() => {
		let last = getState().matches[shortcutId];
		return subscribe(() => {
			const now = getState().matches[shortcutId];
			if (now !== last) {
				last = now;
				setVersion((v) => v + 1);
			}
		});
	}, [shortcutId]);

	const overview = w.appStore.GetAppOverviewByAppID(shortcutId);
	const details = w.appDetailsStore?.GetAppDetails?.(shortcutId);
	const name: string = overview?.display_name ?? '';
	const dir = shortcutDir(details?.strShortcutExe ?? '', details?.strShortcutStartDir ?? '');

	const matched = useAsync(() => resolveMatch(shortcutId, name), [shortcutId, name, version]);
	const appId = matched ?? getState().matches[shortcutId] ?? null;

	// Fill missing artwork from SteamGridDB once a match is known (no-op without an API key).
	useEffect(() => {
		if (appId) applyArtwork(shortcutId, name).catch((e) => console.error('[NativeShortcuts] artwork', e));
	}, [shortcutId, appId, name]);

	return (
		<>
			{hosts.stats.map((h, i) =>
				portal(<StatsBar key={i} shortcutId={shortcutId} appId={appId} dir={dir} steamLastPlayed={overview?.rt_last_time_played ?? 0} />, h),
			)}
			{portal(<TabsRow appId={appId} onPickMatch={() => setModal('match')} />, hosts.links)}
			{appId && portal(<ActivityFeed appId={appId} />, hosts.left)}
			{appId &&
				portal(
					<>
						<AchievementsPanel shortcutId={shortcutId} appId={appId} onOpen={() => setModal('ach')} />
						<CardsPanel appId={appId} />
					</>,
					hosts.right,
				)}
			{modal === 'ach' &&
				appId &&
				portal(<AchievementsModal shortcutId={shortcutId} appId={appId} title={name} onClose={() => setModal(null)} />, hosts.overlay)}
			{modal === 'match' &&
				portal(<MatchDialog shortcutId={shortcutId} displayName={name} current={appId} onClose={() => setModal(null)} />, hosts.overlay)}
		</>
	);
}

type Mounted = { doc: Document; shortcutId: number; root: any; container: HTMLElement; hosts: Hosts };

export function startInjector(): () => void {
	let mounted: Mounted | null = null;
	const failed = new Set<number>();
	let observed: Document | null = null;
	let observer: MutationObserver | null = null;
	let scheduled = false;

	const unmount = () => {
		if (!mounted) return;
		try {
			mounted.root.unmount();
		} catch {
			/* already gone */
		}
		mounted.container.remove();
		removeAll(mounted.doc);
		mounted = null;
	};

	const sameHosts = (a: Hosts, b: Hosts) =>
		a.links === b.links && a.left === b.left && a.right === b.right && a.overlay === b.overlay && a.stats.length === b.stats.length && a.stats.every((s, i) => s === b.stats[i]);

	const tick = () => {
		scheduled = false;
		const { win, path } = mainWindow();
		const doc = win?.document;
		if (!doc) return unmount();
		watch(doc);
		const id = currentShortcutId(path);
		if (id === null || failed.has(id)) return unmount();
		if (mounted && (mounted.shortcutId !== id || mounted.doc !== doc)) unmount();
		const hosts = placeHosts(doc);
		if (!hosts) return; // page still rendering; observer will call again
		if (mounted && sameHosts(mounted.hosts, hosts)) return;
		if (mounted) unmount();
		const hostsAgain = placeHosts(doc);
		if (!hostsAgain) return;
		ensureStyle(doc);
		const container = doc.createElement('div');
		container.setAttribute(HOST_ATTR, 'root');
		container.style.display = 'none';
		doc.body.appendChild(container);
		const root = w.SP_REACTDOM.createRoot(container);
		const onError = (e: unknown) => {
			console.error('[NativeShortcuts] UI failed, restoring Steam page', e);
			failed.add(id);
			setTimeout(unmount, 0);
		};
		root.render(
			<Boundary onError={onError}>
				<PageApp shortcutId={id} hosts={hostsAgain} />
			</Boundary>,
		);
		mounted = { doc, shortcutId: id, root, container, hosts: hostsAgain };
	};

	const schedule = () => {
		if (scheduled) return;
		scheduled = true;
		const raf = mainWindow().win?.requestAnimationFrame ?? requestAnimationFrame;
		raf(() => {
			try {
				tick();
			} catch (e) {
				console.error('[NativeShortcuts] injector error', e);
				unmount();
			}
		});
	};

	function watch(doc: Document) {
		if (observed === doc) return;
		observer?.disconnect();
		observed = doc;
		observer = new MutationObserver(schedule);
		observer.observe(doc.body, { childList: true, subtree: true });
	}

	const poll = setInterval(schedule, 1000); // catches route changes and window re-creation
	schedule();
	return () => {
		clearInterval(poll);
		observer?.disconnect();
		unmount();
	};
}
