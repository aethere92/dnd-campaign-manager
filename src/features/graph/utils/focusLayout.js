export const PAGE_SIZE = 6;

// Prefer new paths. Within each tier, take one of each type before
// repeating a type so high-degree party members cannot crowd out the rest.
export function orderConnections(neighbors, edgesById, history) {
	const visited = new Set(history.map((step) => step.from));
	const seen = new Set(history.slice(-3).flatMap((step) => step.shown));
	const buckets = [[], [], []];
	for (const node of neighbors) {
		buckets[visited.has(node.id) ? 2 : seen.has(node.id) ? 1 : 0].push(node);
	}
	// Prefer links with somewhere to go over immediate dead ends.
	const priority = (node) =>
		2 * Number(node.degree === 1) + Number(edgesById.get(node.id)?.relationship === 'encountered');
	return buckets.flatMap((bucket) => {
		const counts = new Map();
		return bucket
			.sort((a, b) => priority(a) - priority(b) || a.degree - b.degree || a.label.localeCompare(b.label))
			.map((node) => {
				const round = counts.get(node.type) || 0;
				counts.set(node.type, round + 1);
				return { node, round };
			})
			.sort((a, b) => a.round - b.round)
			.map(({ node }) => node);
	});
}

// Coordinates are percentages of a square shared with the SVG guide.
export const RADIUS = 35;
export function orbitPoints(nodes) {
	const step = (2 * Math.PI) / nodes.length;
	const offset = nodes.length % 2 === 0 ? step / 2 : 0;
	return nodes.map((n, i) => {
		const angle = step * i - Math.PI / 2 + offset;
		return { n, x: 50 + RADIUS * Math.cos(angle), y: 50 + RADIUS * Math.sin(angle) };
	});
}
