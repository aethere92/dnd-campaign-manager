import { useMemo, useState } from 'react';
import { buildMapLayers } from '../utils/mapLayers';

export function useMapCanvas(raw, embedded = false) {
	const mapData = useMemo(() => buildMapLayers(raw, embedded), [raw, embedded]);
	const [overrides, setOverrides] = useState({});
	const visibility = useMemo(() => ({ ...mapData?.defaults, ...overrides }), [mapData, overrides]);
	const toggleItem = (id) => setOverrides((prev) => ({ ...prev, [id]: !(prev[id] ?? mapData.defaults[id]) }));
	const toggleGroup = (ids, visible) =>
		setOverrides((prev) => {
			const next = { ...prev };
			for (const id of ids) next[id] = visible;
			return next;
		});
	return { mapData, visibility, toggleItem, toggleGroup };
}
