const generateId = () => crypto.randomUUID();

/**
 * Coerce a map's stored data — which may be a JSON string or an already-parsed
 * object — into a plain object, falling back to {} on malformed JSON.
 *
 * Both the tactical-map editor and the wiki mini-map read map data that can arrive
 * in either shape; this was the same try/JSON.parse/catch block copied verbatim in
 * both.
 */
export const parseMapData = (raw) => {
	if (typeof raw !== 'string') return raw || {};
	try {
		return JSON.parse(raw) || {};
	} catch {
		return {};
	}
};

export const normalizeMapData = (dbData, { embedded = false } = {}) => {
	const data = dbData || {};

	// 1. EXTRACT CONFIG (Metadata)
	// We try to find it in the root or in a config property
	const mapConfig = data.metadata || data.config || {};

	// 2. MARKERS
	const markers = [];
	const rawAnn = data.annotations || {};
	Object.entries(rawAnn).forEach(([catKey, catData]) => {
		if (catData && Array.isArray(catData.items)) {
			catData.items.forEach((item) => {
				markers.push({
					...item,
					category: catKey,
					_id: item._id || item.id || generateId(),
					position: [Number(item.lat || 0), Number(item.lng || 0)],
					lat: Number(item.lat || 0),
					lng: Number(item.lng || 0),
					visibleOnLoad: item.visibleOnLoad ?? true,
					targetLat: item.targetLat,
					targetLng: item.targetLng,
					targetZoom: item.targetZoom,
					mapLink: item.mapLink || '',
				});
			});
		}
	});

	// 3. PATHS
	const paths = (data.paths || []).map((p) => ({
		...p,
		_id: p._id || p.id || generateId(),
		textAlongLine: !!p.textAlongLine,
		labelDisplay: p.labelDisplay || 'hover',
		visibleOnLoad: p.visibleOnLoad ?? embedded,
		points: (Array.isArray(p.points) ? p.points : []).map((pt) => {
			if (Array.isArray(pt)) return { coordinates: pt, text: '' };
			return pt;
		}),
	}));

	// 4. AREAS
	const areas = [];
	const rawAreas = data.areas || {};
	const areaList = Array.isArray(rawAreas)
		? rawAreas
		: Object.entries(rawAreas).flatMap(([group, cat]) => (cat.items || []).map((area) => ({ ...area, _group: group })));
	areaList.forEach(({ positions, ...a }) => {
		// Older polygons stored coordinate pairs in positions. Keep a single editable geometry.
		const points = a.points?.length ? a.points : (positions ?? []);
		areas.push({
			...a,
			_id: a._id || a.id || generateId(),
			visibleOnLoad: a.visibleOnLoad ?? false, // Default Hidden
			points: points.map((pt) => (Array.isArray(pt) ? { coordinates: pt } : pt)),
		});
	});

	// 5. OVERLAYS
	const overlays = (data.overlays || []).map((o) => ({
		...o,
		// Older editor saves could contain the picker event instead of its path.
		image: typeof o.image === 'string' ? o.image : (o.image?.target?.value ?? ''),
		_id: o._id || o.id || generateId(),
		visibleOnLoad: o.visibleOnLoad ?? embedded,
		bounds:
			Array.isArray(o.bounds) &&
			o.bounds.length === 2 &&
			o.bounds.every((p) => Array.isArray(p) && p.length === 2 && p.every((v) => Number.isFinite(Number(v))))
				? o.bounds.map((p) => p.map(Number))
				: [
						[0, 0],
						[0, 0],
					],
	}));

	// 6. FOG OF WAR
	const fog = data.fog || {
		enabled: false,
		opacity: 0.9,
		color: '#1a1d21',
		edgeSoftness: 20,
		invert: false,
		shapes: [],
	};

	return { markers, paths, areas, overlays, mapConfig, fog };
};

function emptyGroups(original) {
	const groups = Object.create(null);
	for (const [key, group] of Object.entries(original ?? {})) groups[key] = { ...group, items: [] };
	return groups;
}

function pointForStorage(point) {
	const coordinates = point.coordinates?.map(Number);
	if (coordinates?.length !== 2 || !coordinates.every(Number.isFinite))
		throw new Error('Invalid map point. Check path and area coordinates.');
	return { ...point, coordinates };
}

export const serializeMapData = (state, original = {}) => {
	// 1. ANNOTATIONS
	const annotations = emptyGroups(original.annotations);
	state.markers.forEach((m) => {
		const cat = m.category || 'default';
		annotations[cat] ??= { name: cat, items: [] };

		const { _id, id, position, category, ...cleanItem } = m;
		annotations[cat].items.push({
			...cleanItem,
			id: _id || id,
			lat: Number(Number(m.lat).toFixed(4)),
			lng: Number(Number(m.lng).toFixed(4)),
			// Explicitly save props
			visibleOnLoad: m.visibleOnLoad,
			targetLat: m.targetLat,
			targetLng: m.targetLng,
			targetZoom: m.targetZoom,
			mapLink: m.mapLink,
		});
	});

	// 2. PATHS
	const paths = state.paths.map(({ _id, id, ...p }) => ({
		...p,
		id: _id || id,
		visibleOnLoad: !!p.visibleOnLoad,
		points: p.points.map(pointForStorage),
	}));

	const areas = emptyGroups(Array.isArray(original.areas) ? {} : original.areas);
	for (const { _group = 'regions', _id, id, ...area } of state.areas) {
		if (!Object.hasOwn(areas, _group)) areas[_group] = { name: 'Regions', items: [] };
		areas[_group].items.push({
			...area,
			id: _id || id,
			visibleOnLoad: !!area.visibleOnLoad,
			points: area.points.map(pointForStorage),
		});
	}

	// 4. OVERLAYS
	const overlays = state.overlays.map(({ _id, id, ...o }) => ({
		...o,
		id: _id || id,
		visibleOnLoad: !!o.visibleOnLoad,
	}));

	// 5. FOG
	const fog = state.fog;

	return { ...original, annotations: { ...annotations }, paths, areas: { ...areas }, overlays, fog };
};
