import { useEffect, useState } from 'react';
import { State } from '../core/state';
import { getState, loadState, subscribe } from '../steam/api';

/** Re-renders on every state change. */
export function useNsState(): State {
	const [s, setS] = useState<State>(getState());
	useEffect(() => {
		let alive = true;
		loadState().then(() => alive && setS(getState()));
		const off = subscribe(() => alive && setS(getState()));
		return () => {
			alive = false;
			off();
		};
	}, []);
	return s;
}

/** Runs an async loader when deps change; returns undefined while loading. */
export function useAsync<T>(load: () => Promise<T>, deps: unknown[]): T | undefined {
	const [v, setV] = useState<T | undefined>(undefined);
	useEffect(() => {
		let alive = true;
		setV(undefined);
		load()
			.then((r) => alive && setV(r))
			.catch((e) => console.error('[NativeShortcuts]', e));
		return () => {
			alive = false;
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, deps);
	return v;
}

export function openSteamUrl(url: string): void {
	const steam = (window as any).SteamClient;
	const target = url.startsWith('steam://') ? url : `steam://openurl/${url}`;
	if (steam?.URL?.ExecuteSteamURL) steam.URL.ExecuteSteamURL(target);
	else window.open(target);
}
