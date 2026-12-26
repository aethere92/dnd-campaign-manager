/**
 * Standardize coordinates to 4 decimal places
 */
export const roundCoord = (val) => Number(Number(val).toFixed(4));

export const getMidpoint = (p1, p2) => {
	// p1, p2 can be arrays [lat, lng] or objects with coordinates
	const c1 = Array.isArray(p1) ? p1 : p1.coordinates;
	const c2 = Array.isArray(p2) ? p2 : p2.coordinates;
	return [(c1[0] + c2[0]) / 2, (c1[1] + c2[1]) / 2];
};

// CRS.Simple uses latitude up and longitude right. Positive angles rotate clockwise.
export function rotatePoint([lat, lng], [y, x], degrees) {
	const a = (degrees * Math.PI) / 180;
	return [y + (lat - y) * Math.cos(a) - (lng - x) * Math.sin(a), x + (lng - x) * Math.cos(a) + (lat - y) * Math.sin(a)];
}
export function overlayCorners({ bounds: [a, b], rotation = 0 }) {
	const center = getMidpoint(a, b);
	return [a, [a[0], b[1]], b, [b[0], a[1]]].map((p) => rotatePoint(p, center, rotation));
}
export function resizeBounds(fixed, dragged, rotation = 0) {
	const center = getMidpoint(fixed, dragged);
	const bounds = [fixed, dragged].map((p) => rotatePoint(p, center, -rotation));
	return bounds.some((p, i) => Math.abs(bounds[0][i] - bounds[1][i]) < 1e-8) ? null : bounds;
}
export function scaleBounds(bounds, factor) {
	const center = getMidpoint(...bounds);
	return bounds.map((p) => p.map((v, i) => center[i] + (v - center[i]) * factor));
}
