import { definePlugin } from 'millennium';
import { loadState, startPlaytimeTracking } from './steam/api';
import { isShortcut, startInjector } from './steam/page';
import { SettingsContent } from './ui/Settings';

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
