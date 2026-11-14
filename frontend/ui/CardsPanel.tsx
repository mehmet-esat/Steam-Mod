import { getCards } from '../steam/api';
import { c } from '../steam/classes';
import { openSteamUrl, useAsync } from './hooks';
import { Section } from './Section';

const CARDS_SHOWN = 8;

/** "Koleksiyon Kartları": the matched game's trading cards, shown as not yet collected (like Steam with 0 cards). */
export function CardsPanel({ appId }: { appId: number }) {
	const cards = useAsync(() => getCards(appId), [appId]);
	if (!cards || cards.length === 0) return null;
	return (
		<Section title="Koleksiyon Kartları" right>
			<div className={c('section', 'Body')}>
				<div className={c('cards', 'CardsLeft')}>{`Toplanılacak ${cards.length} kart kaldı`}</div>
				{/* Steam sizes its card nodes from JS measurements, so the cards use own layout classes. */}
				<div className="ns-cards">
					{cards.slice(0, CARDS_SHOWN).map((card) => (
						<div key={card.name} role="listitem" className="ns-card" title={card.name}>
							<img src={card.image} />
							<div className="ns-card-title">{card.name}</div>
						</div>
					))}
				</div>
				<div className="ns-buttonrow">
					<button className="ns-button" onClick={() => openSteamUrl(`https://steamcommunity.com/market/search?appid=753&category_753_Game%5B%5D=tag_app_${appId}`)}>
						Kartları Görüntüle
					</button>
				</div>
			</div>
		</Section>
	);
}
