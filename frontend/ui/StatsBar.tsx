import { ReactNode, useId } from 'react';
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

// Steam's own "MiniAchievements" medal (copied from the owned-game play bar).
const MEDAL_PATH =
	'M10.1777 10.0258L10.3929 9.80693V9.49999V5.52777H14.2857H14.6001L14.8205 5.30358L18 2.06976L21.1795 5.30358L21.3999 5.52777H21.7143H25.6071V9.50001V9.80696L25.8223 10.0258L28.5553 12.8055L25.8223 15.5853L25.6071 15.8041V16.1111V20.0833H21.7143H21.3999L21.1795 20.3075L18 23.5413L14.8205 20.3075L14.6001 20.0833H14.2857H10.3929V16.1111V15.8042L10.1777 15.5853L7.44464 12.8055L10.1777 10.0258ZM14.7399 28.0317L11.56 33.4221L9.85164 29.9469L9.6456 29.5278H9.17857H6.29474L8.68445 25.3611H12.1142L14.7399 28.0317ZM26.8214 29.5278H26.3544L26.1484 29.9469L24.44 33.4221L21.2601 28.0317L23.8858 25.3611H27.3155L29.7053 29.5278H26.8214Z';

const CLOUD_PATH =
	'M25.2377 7.0939C26.902 8.83356 27.8828 11.1153 28 13.52C29.998 14.2303 31.6809 15.6232 32.7522 17.4532C33.8234 19.2831 34.2142 21.4325 33.8555 23.5224C33.4968 25.6122 32.4118 27.5084 30.7917 28.8764C29.1716 30.2444 27.1205 30.9965 25 31H11C8.87962 30.9965 6.82852 30.2444 5.20842 28.8764C3.58833 27.5084 2.50327 25.6122 2.1446 23.5224C1.78593 21.4325 2.17666 19.2831 3.24792 17.4532C4.31917 15.6232 6.00213 14.2303 8.00005 13.52C8.11845 11.109 9.10495 8.82222 10.7775 7.08168C12.45 5.34114 14.6957 4.26433 17.1 4.04999H18.0201H18.9401C21.3372 4.27345 23.5733 5.35425 25.2377 7.0939ZM10 19.6L15.41 25L25.03 15.38L22.64 13L15.41 20.23L12.39 17.21L10 19.6Z';

/** Steam's "Cloud Durumu: Güncel" stat (cosmetic; shortcuts have no Steam Cloud). */
function CloudStat() {
	return (
		<div className={c('playBar', 'GameStat', 'LastPlayed') + ' Panel'}>
			<div className={c('playBar', 'GameStatIconForced', 'PlaytimeIconForced')}>
				<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36" fill="none" className={c('playBar', 'CloudIconSVG')}>
					<path fill="currentColor" fillRule="evenodd" clipRule="evenodd" d={CLOUD_PATH} />
				</svg>
			</div>
			<div className={c('playBar', 'GameStatRight')}>
				<div className={c('playBar', 'PlayBarLabel')}>Cloud Durumu</div>
				<div className={c('playBar', 'PlayBarDetailLabel', 'LastPlayedInfo')}>Güncel</div>
			</div>
		</div>
	);
}

function AchievementStat({ got, total }: { got: number; total: number }) {
	const gid = 'ns-medal-' + useId().replace(/:/g, '');
	const pct = total ? Math.round((got / total) * 100) : 0;
	return (
		<div className={c('playBar', 'GameStat', 'MiniAchievements')}>
			<div className={c('playBar', 'GameStatIcon', 'AchievementSVG')}>
				<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36" fill="none">
					<path stroke={`url(#${gid})`} fill={`url(#${gid})`} d={MEDAL_PATH} strokeWidth="1.5" />
					<circle stroke="#FFAB2C" fill="#FFC82C" cx="18" cy="13" r="5.5" />
					<defs>
						<linearGradient id={gid} x1="7.08" y1="3.72" x2="33.6694" y2="25.0697" gradientUnits="userSpaceOnUse">
							<stop stopColor="#0056D6" />
							<stop offset="1" stopColor="#1A9FFF" />
						</linearGradient>
					</defs>
				</svg>
			</div>
			<div className={c('playBar', 'GameStatRight')}>
				<div className={c('playBar', 'PlayBarLabel')}>Başarımlar</div>
				<div className={c('playBar', 'AchievementProgressRow')}>
					<div className={c('playBar', 'PlayBarDetailLabel', 'AchievementCountLabel')}>{`${got}/${total}`}</div>
					<div role="progressbar" aria-valuenow={pct} className={c('playBar', 'DetailsProgressContainer')}>
						<div className={c('playBar', 'DetailsProgressBar')} style={{ width: `${pct}%` }} />
					</div>
				</div>
			</div>
		</div>
	);
}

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
			{size !== undefined && size > 0 && <Stat label="Gerekli Alan" value={formatBytes(size)} />}
			{lastPlayed && <Stat label="Son Oynama" value={lastPlayed} />}
			{playtime && <Stat label="Oynama Süresi" value={playtime} icon={<PlaytimeIcon />} />}
			<CloudStat />
			{total > 0 && <AchievementStat got={got} total={total} />}
		</>
	);
}
