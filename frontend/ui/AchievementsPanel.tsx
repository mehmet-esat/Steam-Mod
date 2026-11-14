import { Ach } from '../core/achievements';
import { getAchievements } from '../steam/api';
import { c } from '../steam/classes';
import { useAsync, useNsState } from './hooks';
import { Section } from './Section';

const ICONS_SHOWN = 12;

export function achievementSummary(achs: Ach[], unlocked: Record<string, number>) {
	const got = achs.filter((a) => a.key in unlocked);
	const latest = [...got].sort((a, b) => unlocked[b.key] - unlocked[a.key])[0];
	return { got: got.length, total: achs.length, pct: achs.length ? Math.floor((got.length / achs.length) * 100) : 0, latest };
}

export function AchievementsPanel({ shortcutId, appId, onOpen }: { shortcutId: number; appId: number; onOpen: () => void }) {
	const s = useNsState();
	const achs = useAsync(() => getAchievements(appId), [appId]);
	if (!achs || achs.length === 0) return null;
	const unlocked = s.unlocked[shortcutId] ?? {};
	const { got, total, pct, latest } = achievementSummary(achs, unlocked);
	const ordered = [...achs].sort((a, b) => Number(b.key in unlocked) - Number(a.key in unlocked));
	const shown = ordered.slice(0, ICONS_SHOWN);
	const rest = total - shown.length;

	return (
		<Section title="Başarımlar" right>
			<div className={c('section', 'Highlight') + ' ' + c('ach', 'HighlightDiv') + ' ns-clickable'} onClick={onOpen}>
				<div className={c('ach', 'UnlockedLabel')}>
					<span>{got === total ? `${got}/${total} Tüm başarımları kazandınız!` : `${got}/${total} başarım kazandınız`}</span>
					<span className={c('ach', 'UnlockedLabelPercent')}> (%{pct})</span>
				</div>
				<div className={c('ach', 'ProgressRow')}>
					<div className="ns-progress">
						<div className="ns-progress-fill" style={{ width: `${pct}%` }} />
					</div>
				</div>
			</div>
			<div className={c('section', 'Body')}>
				{latest && (
					<div className={c('ach', 'Featured') + ' Panel ns-clickable'} onClick={onOpen}>
						<img className={c('ach', 'Icon') + ' ns-featured-icon'} src={latest.icon} />
						<div className={c('ach', 'TextSection')}>
							<div className={c('ach', 'Name')}>{latest.name}</div>
							<div className={c('ach', 'Desc')}>{latest.desc}</div>
						</div>
					</div>
				)}
				<div className={c('ach', 'IconRow') + ' ns-iconrow'}>
					{shown.map((a) => (
						<div key={a.key} className="ns-clickable" title={`${a.name}\n${a.desc}`} onClick={onOpen}>
							<img className={'ns-achicon' + (a.key in unlocked ? '' : ' ns-locked')} src={a.key in unlocked ? a.icon : (a.iconGray ?? a.icon)} />
						</div>
					))}
					{rest > 0 && (
						<div className="ns-remainder ns-clickable" onClick={onOpen}>
							+{rest}
						</div>
					)}
				</div>
				<div className="ns-buttonrow">
					<button className="ns-button" onClick={onOpen}>
						Başarımlarımı Görüntüle
					</button>
				</div>
			</div>
		</Section>
	);
}
