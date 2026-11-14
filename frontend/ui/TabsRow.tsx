import { c } from '../steam/classes';
import { openSteamUrl } from './hooks';

const LINKS = [
	{ label: 'Mağaza Sayfası', url: (id: number) => `https://store.steampowered.com/app/${id}/` },
	{ label: 'Topluluk Merkezi', url: (id: number) => `https://steamcommunity.com/app/${id}` },
	{ label: 'Tartışmalar', url: (id: number) => `https://steamcommunity.com/app/${id}/discussions/` },
	{ label: 'Rehberler', url: (id: number) => `https://steamcommunity.com/app/${id}/guides/` },
];

export function TabsRow({ appId, onPickMatch }: { appId: number | null; onPickMatch: () => void }) {
	return (
		<div className={c('section', 'AppDetailsSection') + ' ' + c('links', 'LinksSection') + ' Panel'}>
			<div className="Panel">
				<div className={c('section', 'Body') + ' ' + c('links', 'LinksSectionBody')}>
					<div className={c('links', 'Links') + ' Panel'}>
						<div className={c('links', 'LinkInner')}>
							{appId &&
								LINKS.map((l) => (
									<div key={l.label} role="link" tabIndex={0} className={c('links', 'Anchor') + ' Panel'} onClick={() => openSteamUrl(l.url(appId))}>
										<div className={c('links', 'Link')}>
											<span className={c('links', 'Text')}>{l.label}</span>
										</div>
									</div>
								))}
							<div role="link" tabIndex={0} className={c('links', 'Anchor') + ' Panel ns-match-link'} onClick={onPickMatch}>
								<div className={c('links', 'Link')}>
									<span className={c('links', 'Text')}>{appId ? 'Eşleştirmeyi değiştir' : 'Steam oyunu seç'}</span>
								</div>
							</div>
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}
