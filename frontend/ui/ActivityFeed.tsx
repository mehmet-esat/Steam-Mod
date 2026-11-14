import { formatDayHeading } from '../core/format';
import { NewsItem } from '../core/news';
import { getNews } from '../steam/api';
import { c } from '../steam/classes';
import { openSteamUrl, useAsync } from './hooks';
import { Section } from './Section';

function groupByDay(items: NewsItem[], now: number): [string, NewsItem[]][] {
	const groups = new Map<string, NewsItem[]>();
	for (const i of items) {
		const k = formatDayHeading(i.date, now);
		groups.set(k, [...(groups.get(k) ?? []), i]);
	}
	return [...groups.entries()];
}

export function ActivityFeed({ appId }: { appId: number }) {
	const news = useAsync(() => getNews(appId), [appId]);
	if (!news || news.length === 0) return null;
	const now = Math.floor(Date.now() / 1000);
	return (
		<Section title="Aktivite">
			<div className={c('section', 'Body')}>
				{groupByDay(news, now).map(([day, items]) => (
					<div key={day} className={c('activity', 'AppActivityDay')}>
						<h4 className={c('activity', 'AppActivityDate') + ' ns-reset'}>
							{day}
							<div className={c('activity', 'Rule')} />
						</h4>
						{items.map((n) => (
							<div key={n.gid} className={c('activity', 'Event') + ' Panel'}>
								<div className={c('activity', 'PartnerEvent', 'Event')}>
									<div className="Panel ns-clickable" role="button" tabIndex={0} onClick={() => openSteamUrl(n.url)}>
										<div className={c('activity', 'PartnerEventMediumImage_Container')}>
											{n.image && (
												<div className={c('activity', 'MediumImageContainer')}>
													<img className={c('activity', 'PartnerEventMediumImage_Image')} src={n.image} />
												</div>
											)}
											<div className={c('activity', 'PartnerEventMediumImage_TextColumn')}>
												<div className={c('activity', 'PartnerEventType')}>
													<div>Duyuru</div>
												</div>
												<div className={c('activity', 'PartnerEventMediumImage_Title')}>{n.title}</div>
												<div className={c('activity', 'PartnerEventMediumImage_Summary')}>{n.summary}</div>
											</div>
										</div>
									</div>
								</div>
							</div>
						))}
					</div>
				))}
			</div>
		</Section>
	);
}
