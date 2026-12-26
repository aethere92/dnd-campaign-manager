const tilesRoot = 'https://raw.githubusercontent.com/aethere92/dnd-campaign-map/main/';

export function mapImageUrl(path, base = import.meta.env.BASE_URL) {
	if (typeof path !== 'string' || !path.trim()) return null;
	const url = path.trim();
	if (/^https?:\/\//i.test(url) || url.startsWith(base)) return url;
	return base + url.replace(/^\/+/, '');
}

export function tileSource(config) {
	const path = config?.path?.trim?.().replace(/\/+$/, '');
	const sizes = config?.sizes;
	const zoom = Number(sizes?.maxZoom ?? 4);
	const height = Number(sizes?.imageHeight),
		width = Number(sizes?.imageWidth);
	if (!path || !Number.isInteger(zoom) || zoom < 0 || ![height, width].every((n) => Number.isFinite(n) && n > 0))
		return null;
	const base = /^https?:\/\//i.test(path) ? path : tilesRoot + path.replace(/^\/+/, '');
	const scale = 2 ** zoom;
	return {
		url: base + '/{z}/{x}_{y}.' + (config.fileExtension || 'png'),
		maxZoom: zoom,
		...(config.continuousZoom === true ? { zoomSnap: 0 } : {}),
		bounds: [
			[-height / scale, 0],
			[0, width / scale],
		],
	};
}

export function targetView(lat, lng, zoom) {
	const values = [lat, lng, zoom];
	if (values.some((value) => value == null || String(value).trim() === '' || !Number.isFinite(Number(value))))
		return null;
	return { lat: Number(lat), lng: Number(lng), zoom: Number(zoom) };
}

export function markerDestination(path, marker) {
	const view = targetView(marker.targetLat, marker.targetLng, marker.targetZoom ?? 2);
	if (!view) return path;
	return path + '?' + new URLSearchParams({ lat: view.lat, lng: view.lng, z: view.zoom });
}
