import { ReactNode } from 'react';
import { formatBytes, formatLastPlayed, formatPlaytime } from '../core/format';
import { unlockedCount } from '../core/state';
import { getAchievements, getFolderSize } from '../steam/api';
import { c } from '../steam/classes';
import { useAsync, useNsState } from './hooks';

type Props = { shortcutId: number; appId: number | null; dir: string; steamLastPlayed: number };

const PlaytimeIcon = () => (
	<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36" fill="none">
		<path
			fill="currentColor"
			d="M18 3C26.2843 3 33 9.71573 33 18C33 26.2843 26.2843 33 18 33C9.71573 33 3 26.2843 3 18C3 9.71573 9.71573 3 18 3ZM14.8096 8.99121V19.3096L21.5 26L25.5 22.5L20.209 17.0723V8.99121H14.8096Z"
		/>
	</svg>
);

const AchievementIcon = () => (
	<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 24" fill="none">
		<path
			fill="#1A9FFF"
			d="M10.0846 2.33648H13.3393V5.59121L15.5688 7.89135L13.3393 10.1915V13.4462H10.0846L7.78442 15.6758L5.48428 13.4462H2.22955V10.1915L0 7.89135L2.22955 5.59121V2.33648H5.48428L7.78442 0.106934L10.0846 2.33648Z"
		/>
	</svg>
);

function Stat({ label, value, icon, extra }: { label: string; value: string; icon?: ReactNode; extra?: ReactNode }) {
	return (
		<div className={c('playBar', 'GameStat', 'LastPlayed') + ' Panel'}>
			{icon && <div className={c('playBar', 'GameStatIcon')}>{icon}</div>}
			<div className={c('playBar', 'GameStatRight')}>
				<div className={c('playBar', 'PlayBarLabel')}>{label}</div>
				<div className={c('playBar', 'PlayBarDetailLabel', 'LastPlayedInfo')}>{value}</div>
				{extra}
			</div>
		</div>
	);
}

export function StatsBar({ shortcutId, appId, dir, steamLastPlayed }: Props) {
	const s = useNsState();
	const size = useAsync(() => (dir ? getFolderSize(shortcutId, dir) : Promise.resolve(-1)), [shortcutId, dir]);
	const achs = useAsync(() => (appId ? getAchievements(appId) : Promise.resolve([])), [appId]);

	const tracked = s.playtime[shortcutId];
	const lastPlayed = formatLastPlayed(Math.max(steamLastPlayed || 0, tracked?.last ?? 0), Math.floor(Date.now() / 1000));
	const playtime = formatPlaytime(Math.floor((tracked?.seconds ?? 0) / 60));
	const total = achs?.length ?? 0;
	const got = achs ? unlockedCount(s, shortcutId, achs.map((a) => a.key)) : 0;

	return (
		<>
			{size !== undefined && size >= 0 && <Stat label="Gerekli Alan" value={formatBytes(size)} />}
			{lastPlayed && <Stat label="Son Oynama" value={lastPlayed} />}
			{playtime && <Stat label="Oynama Süresi" value={playtime} icon={<PlaytimeIcon />} />}
			{total > 0 && (
				<Stat
					label="Başarımlar"
					value={`${got}/${total}`}
					icon={<AchievementIcon />}
					extra={
						<div className="ns-statbar">
							<div className="ns-statbar-fill" style={{ width: `${(got / total) * 100}%` }} />
						</div>
					}
				/>
			)}
		</>
	);
}
