export function arc(points, start, end, reverse = false) {
	if (!points[start] || !points[end] || start === end) return [];
	const result = [points[start]];
	const step = reverse ? -1 : 1;
	for (let i = start; i !== end;) {
		i = (i + step + points.length) % points.length;
		result.push(points[i]);
	}
	return result;
}
export function borderPreview(areas, selection, border) {
	const target = areas.find((a) => a._id === selection?.id);
	const source = areas.find((a) => a._id === border?.source);
	if (!target || !source || !border) return null;
	const [start, end] = border.ends;
	const side = arc(source.points, start, end, border.reverse);
	if (!side.length) return null;
	let rest = target.points;
	if (border.replace) {
		const [a, b] = border.remove;
		if (!rest[a] || !rest[b] || a === b) return null;
		rest = arc(rest, b, a, border.flip).slice(1, -1);
	}
	const copy = side.map((p) => ({ coordinates: [...p.coordinates] }));
	const points = [...rest, ...copy].filter((p, i, list) =>
		p.coordinates.some((v, j) => v !== list[(i + 1) % list.length].coordinates[j])
	);
	const vertices = new Set(points.map((p) => p.coordinates.join(',')));
	const invalid = vertices.size !== points.length || points.length < 3;
	return { points, side, invalid };
}
