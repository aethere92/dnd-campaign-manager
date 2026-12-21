import { normalizeMapData } from './atlasMapper.js';

// Sidebar items and Leaflet features use the same IDs, independent of display names.
export function buildMapLayers(raw, embedded = false) {
	if (!raw) return null;
	const data = normalizeMapData(raw, { embedded });
	const groups = new Map();
	const markers = data.markers.map((marker) => {
		const key = marker.category;
		if (!groups.has(key)) groups.set(key, { id: 'group-' + key, label: raw.annotations[key].name || key, items: [] });
		const group = groups.get(key);
		const item = {
			...marker,
			id: 'marker-' + marker._id,
			categoryId: key,
			category: group.label,
			label: marker.label || 'Marker',
		};
		group.items.push(item);
		return item;
	});
	const areas = data.areas.map((area, i) => ({
		...area,
		id: 'area-' + area._id,
		label: area.name || 'Area ' + (i + 1),
		position: area.labelPosition ?? area.positions?.[0] ?? area.points[0]?.coordinates,
	}));
	const sessions = data.paths.map((path, i) => {
		const name = path.name || 'Path ' + (i + 1);
		return { ...path, id: 'path-' + path._id, name, label: name, position: path.points[0]?.coordinates };
	});
	const overlays = data.overlays.map((overlay, i) => {
		const name = overlay.name || 'Overlay ' + (i + 1);
		return { ...overlay, id: 'overlay-' + overlay._id, name, label: name, position: overlay.bounds[0] };
	});
	const sidebarGroups = [
		{ id: 'paths', label: 'Sessions & Paths', items: sessions },
		...groups.values(),
		{ id: 'overlays', label: 'Overlays', items: overlays },
		{ id: 'areas', label: 'Regions & Areas', items: areas },
	].filter((group) => group.items.length);
	const defaults = { fog: false };
	for (const group of sidebarGroups) for (const item of group.items) defaults[item.id] = item.visibleOnLoad;
	return {
		config: raw,
		groups: [...groups.values()],
		markers,
		areas,
		sessions,
		overlays,
		fog: data.fog,
		defaults,
		sidebarGroups,
	};
}
