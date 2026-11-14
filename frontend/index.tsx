import { definePlugin, Field } from 'millennium';
import { loadState, resetState, startPlaytimeTracking } from './steam/api';
import { isShortcut, startInjector } from './steam/page';
import { ConfirmButton } from './ui/ConfirmButton';

const SettingsContent = () => (
	<>
		<Field
			label="Native Shortcuts"
			description="Steam dışı oyunların kütüphane sayfasını satın alınmış oyunlar gibi gösterir. Her şey yalnızca bu bilgisayarda saklanır."
		/>
		<Field label="Tüm verileri sıfırla" description="Eşleştirmeler, başarımlar ve oynama süreleri silinir.">
			<ConfirmButton className="DialogButton" label="Sıfırla" onConfirm={resetState} />
		</Field>
	</>
);

export default definePlugin(() => {
	loadState()
		.then(() => {
			// Playtime tracking is optional: a failure there must not stop the page UI.
			try {
				startPlaytimeTracking(isShortcut);
			} catch (e) {
				console.error('[NativeShortcuts] playtime tracking unavailable', e);
			}
			startInjector();
		})
		.catch((e) => console.error('[NativeShortcuts] start failed', e));
	return {
		title: 'Native Shortcuts',
		icon: <span>NS</span>,
		content: <SettingsContent />,
	};
});
