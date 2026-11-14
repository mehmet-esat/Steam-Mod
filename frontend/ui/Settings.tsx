import { Field, TextField } from 'millennium';
import { useState } from 'react';
import { resetState, setSettingValue } from '../steam/api';
import { applyArtworkToAll } from '../steam/artwork';
import { ConfirmButton } from './ConfirmButton';
import { useNsState } from './hooks';

export function SettingsContent() {
	const s = useNsState();
	const [key, setKey] = useState<string | null>(null);
	const [status, setStatus] = useState('');
	const shownKey = key ?? s.settings.sgdbKey ?? '';

	const runAll = async () => {
		setStatus('Başlıyor…');
		const filled = await applyArtworkToAll((done, total) => setStatus(`${done}/${total} oyun kontrol edildi…`));
		setStatus(filled < 0 ? 'API anahtarı eksik ya da geçersiz.' : `Bitti: ${filled} oyuna resim eklendi.`);
	};

	return (
		<>
			<Field
				label="Native Shortcuts"
				description="Steam dışı oyunların kütüphane sayfasını satın alınmış oyunlar gibi gösterir. Her şey yalnızca bu bilgisayarda saklanır."
			/>
			<TextField
				label="SteamGridDB API anahtarı"
				description="steamgriddb.com → Profil → Tercihler → API. Girilince resmi eksik oyunlara sayfaları açıldığında otomatik resim eklenir; senin koyduğun resimlere dokunulmaz."
				bIsPassword
				value={shownKey}
				onChange={(e: any) => setKey(e.target.value)}
				onBlur={() => key !== null && setSettingValue('sgdbKey', key.trim())}
			/>
			<Field label="Resimleri şimdi doldur" description={status || 'Tüm Steam dışı oyunlarda eksik kapak, hero, logo ve ikonları SteamGridDB\'den indirir.'}>
				<button className="DialogButton" disabled={!shownKey.trim()} onClick={runAll}>
					Uygula
				</button>
			</Field>
			<Field label="Tüm verileri sıfırla" description="Eşleştirmeler, başarımlar ve oynama süreleri silinir.">
				<ConfirmButton className="DialogButton" label="Sıfırla" onConfirm={resetState} />
			</Field>
		</>
	);
}
