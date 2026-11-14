import { useEffect, useState } from 'react';
import { SearchResult } from '../core/match';
import { searchSteam, setManualMatch } from '../steam/api';
import { Overlay } from './Overlay';

export function MatchDialog({ shortcutId, displayName, current, onClose }: { shortcutId: number; displayName: string; current: number | null; onClose: () => void }) {
	const [term, setTerm] = useState(displayName);
	const [results, setResults] = useState<SearchResult[] | null>(null);

	useEffect(() => {
		let alive = true;
		setResults(null);
		const t = setTimeout(() => {
			searchSteam(term).then((r) => alive && setResults(r.filter((x) => !x.type || x.type === 'app')));
		}, 350);
		return () => {
			alive = false;
			clearTimeout(t);
		};
	}, [term]);

	const pick = (id: number | null) => {
		setManualMatch(shortcutId, id);
		onClose();
	};

	return (
		<Overlay
			title="Steam oyunu seç"
			onClose={onClose}
			footer={
				current ? (
					<button className="ns-button ns-button-secondary" onClick={() => pick(null)}>
						Eşleştirmeyi kaldır
					</button>
				) : undefined
			}
		>
			<div className="ns-hint">Bu kısayolun haberleri, başarımları ve bağlantıları seçtiğin Steam oyunundan gelir.</div>
			<input className="ns-input" value={term} autoFocus onChange={(e) => setTerm(e.target.value)} placeholder="Oyun adı" />
			<div className="ns-results">
				{results === null && <div className="ns-hint">Aranıyor…</div>}
				{results?.length === 0 && <div className="ns-hint">Sonuç yok.</div>}
				{results?.map((r) => (
					<div key={r.id} className={'ns-result ns-clickable' + (r.id === current ? ' ns-current' : '')} onClick={() => pick(r.id)}>
						{r.img && <img src={r.img} />}
						<span>{r.name}</span>
						<span className="ns-appid">{r.id}</span>
					</div>
				))}
			</div>
		</Overlay>
	);
}
