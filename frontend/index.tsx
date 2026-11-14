import { definePlugin, Field } from 'millennium';

const SettingsContent = () => (
	<Field label="Native Shortcuts" description="Steam dışı oyunların kütüphane sayfasını satın alınmış oyunlar gibi gösterir." />
);

export default definePlugin(() => {
	console.log('[NativeShortcuts] frontend loaded');
	return {
		title: 'Native Shortcuts',
		icon: <span>NS</span>,
		content: <SettingsContent />,
	};
});
