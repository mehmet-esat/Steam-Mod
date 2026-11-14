import { getAchievements, setAllAchievements, toggleAchievement } from '../steam/api';
import { achievementSummary } from './AchievementsPanel';
import { ConfirmButton } from './ConfirmButton';
import { useAsync, useNsState } from './hooks';
import { Overlay } from './Overlay';

const fmtDate = (t: number) =>
	new Date(t * 1000).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export function AchievementsModal({ shortcutId, appId, title, onClose }: { shortcutId: number; appId: number; title: string; onClose: () => void }) {
	const s = useNsState();
	const achs = useAsync(() => getAchievements(appId), [appId]) ?? [];
	const unlocked = s.unlocked[shortcutId] ?? {};
	const { got, total, pct } = achievementSummary(achs, unlocked);
	const keys = achs.map((a) => a.key);

	return (
		<Overlay
			title={`${title} — Başarımlar ${got}/${total} (%${pct})`}
			onClose={onClose}
			footer={
				<>
					<button className="ns-button" onClick={() => setAllAchievements(shortcutId, keys, true)}>
						Hepsini aç
					</button>
					<ConfirmButton className="ns-button ns-button-secondary" label="Hepsini kapat" onConfirm={() => setAllAchievements(shortcutId, keys, false)} />
				</>
			}
		>
			<div className="ns-hint">Bir başarıma tıklayarak kazanıldı / kazanılmadı olarak işaretle. Yalnızca sende görünür.</div>
			<div className="ns-achlist">
				{achs.map((a) => {
					const t = unlocked[a.key];
					return (
						<div key={a.key} className={'ns-achrow ns-clickable' + (t ? ' ns-unlocked' : '')} onClick={() => toggleAchievement(shortcutId, a.key)}>
							<img className={'ns-achicon-lg' + (t ? '' : ' ns-locked')} src={t ? a.icon : (a.iconGray ?? a.icon)} />
							<div className="ns-achtext">
								<div className="ns-achname">{a.name}</div>
								<div className="ns-achdesc">{a.desc}</div>
							</div>
							<div className="ns-achdate">{t ? `Kazanıldı: ${fmtDate(t)}` : 'Kazanılmadı'}</div>
						</div>
					);
				})}
			</div>
		</Overlay>
	);
}
