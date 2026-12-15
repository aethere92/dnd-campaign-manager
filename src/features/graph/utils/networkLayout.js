export const types = [
	'Character',
	'Quest',
	'NPC',
	'Location',
	'Faction',
	'Item',
	'Encounter',
	'Session',
	'Story arc',
	'Other',
];
export const colorKeys = [
	'character',
	'quest',
	'npc',
	'location',
	'faction',
	'item',
	'encounter',
	'session',
	'arc',
	'other',
];
const kind = ['character', 'quest', 'npc', 'location', 'faction', 'item', 'encounter', 'session', 'narrative_arc'];
const angle = 2.399963;
const slots = [
	[1255, 230, 230, 151, 44],
	[325, 555, 233, 139, 385],
	[290, 205, 211, 130, 44],
	[765, 187, 194, 124, 36],
	[296, 891, 203, 141, 722],
	[1230, 575, 199, 120, 418],
	[808, 880, 219, 142, 704],
	[783, 534, 153, 122, 375],
	[1290, 913, 164, 65, 812],
];

// Greedy modularity: merge groups whose link count exceeds the degree-based
// expectation. Keep the party out of scoring so common companions don't
// collapse unrelated storylines into one cluster.
function communities(nodes, adj) {
	const party = [],
		isolated = [],
		groups = new Map();
	nodes.forEach((node, i) => {
		if (!adj[i].size) {
			isolated.push(i);
			return;
		}
		const neighbors = [...adj[i].keys()].filter((j) => nodes[j].type !== 'character');
		if (node.type === 'character' || !neighbors.length) {
			party.push(i);
			return;
		}
		groups.set(i, { members: [i], degree: neighbors.length, links: new Map(neighbors.map((j) => [j, 1])) });
	});
	const total = [...groups.values()].reduce((sum, g) => sum + g.degree, 0);
	while (groups.size > 1) {
		let best = -Infinity,
			pair;
		for (const [id, g] of groups) {
			for (const [other, weight] of g.links) {
				if (id >= other) continue;
				const target = groups.get(other);
				const gain = weight - (1.4 * g.degree * target.degree) / total;
				if (gain > best) {
					best = gain;
					pair = [id, other];
				}
			}
		}
		if (!pair || (best <= 0 && groups.size <= 7)) break;
		const [id, other] = pair,
			g = groups.get(id),
			target = groups.get(other);
		g.members.push(...target.members);
		g.degree += target.degree;
		g.links.delete(other);
		for (const [k, count] of target.links) {
			if (k === id) continue;
			const sum = count + (g.links.get(k) || 0);
			g.links.set(k, sum);
			groups.get(k).links.delete(other);
			groups.get(k).links.set(id, sum);
		}
		groups.delete(other);
	}
	const clusters = [...groups.values()].map((g) => g.members).sort((a, b) => b.length - a.length);
	// Disconnected islands in larger campaigns share a region without adding edges.
	if (clusters.length > 7) clusters.splice(6, Infinity, clusters.slice(6).flat());
	return [...clusters, ...Array(7 - clusters.length).fill([]), party, isolated];
}
function pack(nodes, indices, mode, [x, y, rx, ry]) {
	const list = [...indices].sort((a, b) => nodes[b].degree - nodes[a].degree);
	list.forEach((id, j) => {
		const a = j * angle + 0.28,
			r = Math.sqrt(j / list.length);
		nodes[id].p[mode] = [x + rx * r * Math.cos(a), y + ry * r * Math.sin(a)];
	});
}
function settle(nodes, mode, iterations, edges = []) {
	const points = nodes.map((n) => n.p[mode]);
	const factor = Math.min(1, Math.sqrt(210 / nodes.length));
	for (let pass = 0; pass < iterations; pass++) {
		const temp = 1 - pass / iterations;
		for (const [i, j] of edges) {
			const a = points[i],
				b = points[j],
				x = b[0] - a[0],
				y = b[1] - a[1];
			const force = (0.012 * temp) / Math.sqrt(Math.max(nodes[i].degree, nodes[j].degree));
			a[0] += x * force;
			a[1] += y * force;
			b[0] -= x * force;
			b[1] -= y * force;
		}
		for (let i = 0; i < points.length; i++) {
			const a = points[i];
			for (let j = 0; j < i; j++) {
				const b = points[j],
					x = a[0] - b[0],
					y = a[1] - b[1];
				const gap = (nodes[i].r + nodes[j].r + 12) * factor * (mode === 1 ? 1.7 : 1.13);
				if (Math.abs(x) > gap * 1.25 || Math.abs(y) > gap) continue;
				const d = Math.sqrt(0.72 * x * x + y * y) || 0.01;
				if (d >= gap) continue;
				const f = (0.46 * (gap - d)) / d;
				a[0] += x * f;
				a[1] += y * f;
				b[0] -= x * f;
				b[1] -= y * f;
			}
		}
	}
	for (const p of points) {
		p[0] = Math.max(34, Math.min(1526, p[0]));
		p[1] = Math.max(49, Math.min(1024, p[1]));
	}
}
export function networkLayout(source, connections) {
	const nodes = [...source]
		.sort((a, b) => a.label.localeCompare(b.label))
		.map((node) => {
			const i = kind.indexOf(node.type);
			return {
				...node,
				t: i < 0 ? 9 : i,
				r: i === 0 ? 22 : Math.round(9 + Math.min(9, Math.sqrt(node.degree) * 1.65)),
				p: [],
			};
		});
	const ids = new Map(nodes.map((n, i) => [n.id, i])),
		adj = nodes.map(() => new Map()),
		edges = [];
	for (const e of connections) {
		const a = ids.get(e.source),
			b = ids.get(e.target);
		if (a == null || b == null || a === b) continue;
		const role = e.roles?.join(', ') || 'Related';
		adj[a].set(b, role);
		adj[b].set(a, role);
		edges.push([a, b]);
	}
	const groups = communities(nodes, adj);
	const headers = [],
		centers = slots.map(([x, y]) => [x, y]),
		categoryHeaders = [];
	groups.forEach((list, g) => {
		if (!list.length) return;
		const [x, y, rx, ry, top] = slots[g];
		const members = new Set(list);
		const score = (i) => [...adj[i].keys()].filter((j) => members.has(j)).length;
		const named = list
			.filter((i) => ['location', 'faction', 'quest'].includes(nodes[i].type))
			.sort(
				(a, b) => score(b) - score(a) + 3 * (Number(nodes[a].type === 'quest') - Number(nodes[b].type === 'quest'))
			);
		const title = g === 7 ? 'The Party' : g === 8 ? 'Unlinked' : nodes[named[0] ?? list[0]].label;
		headers.push([x, top, title]);
		list.forEach((i) => {
			nodes[i].g = g;
			nodes[i].community = title;
		});
		pack(nodes, list, 0, [x, y, rx, ry]);
	});
	const indices = nodes.map((_, i) => i);
	const present = types.map((_, i) => i).filter((t) => nodes.some((n) => n.t === t));
	const cols = Math.ceil(Math.sqrt(present.length)),
		rows = Math.ceil(present.length / cols);
	present.forEach((t, index) => {
		const cw = 1560 / cols,
			ch = 1060 / rows,
			x = cw * (0.5 + (index % cols)),
			y = ch * Math.floor(index / cols);
		categoryHeaders.push([x, y + 28, types[t] + (t === 9 ? '' : 's')]);
		pack(
			nodes,
			indices.filter((i) => nodes[i].t === t),
			2,
			[x, y + ch * 0.56, cw * 0.414, ch * 0.38]
		);
	});
	const sessions = indices
		.filter((i) => nodes[i].t === 7)
		.sort((a, b) => nodes[a].label.localeCompare(nodes[b].label, undefined, { numeric: true }));
	const sessionOrder = new Map(sessions.map((id, i) => [id, i]));
	const first = (i) =>
		sessionOrder.get(i) ?? Math.min(...[...adj[i].keys()].map((j) => sessionOrder.get(j) ?? Infinity));
	sessions.forEach((id, i) => (nodes[id].session = nodes[id].label.match(/^\d+/)?.[0] ?? String(i + 1)));
	const width = Math.ceil(Math.sqrt(nodes.length * 1.5)),
		height = Math.ceil(nodes.length / width);
	[...indices]
		.sort((a, b) => first(a) - first(b) || Number(nodes[b].t === 7) - Number(nodes[a].t === 7))
		.forEach((id, i) => {
			nodes[id].p[3] = [35 + (((i % width) + 0.5) * 1490) / width, 55 + ((Math.floor(i / width) + 0.5) * 980) / height];
		});
	pack(nodes, indices, 1, [780, 530, 700, 460]);
	settle(nodes, 0, 20);
	settle(nodes, 2, 20);
	settle(nodes, 1, 55, edges);
	return { nodes, edges, adj, centers, headers, categoryHeaders, present };
}
