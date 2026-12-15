// Location nodes provide context for NPCs and encounters. Only actual entries
// belong in the count, the alphabetical view and previous/next navigation.
export function buildIndex(groups, type) {
	const entries = [],
		branches = [];
	function visit(item) {
		const own = item.type === type;
		if (own) entries.push(item);
		const children = (item.children || []).map(visit).filter(Boolean);
		if (!own && !children.length) return null;
		if (children.length) branches.push(item.id);
		return { id: item.id, title: item.name, item, children };
	}
	const roots = groups.flatMap((group) => {
		const children = group.items.map(visit).filter(Boolean);
		if (!group.title) return children;
		branches.push(group.id);
		return [{ id: group.id, title: group.title, children }];
	});
	return { roots, entries, branches };
}

export function visibleIndex(index, alphabetical, search) {
	const q = search.trim().toLowerCase();
	const matches = (label) => label.toLowerCase().includes(q);
	if (alphabetical)
		return index.entries
			.filter((item) => matches(item.name))
			.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }))
			.map((item) => ({ id: item.id, item, title: item.name, children: [] }));
	if (!q) return index.roots;
	function filter(node) {
		if (matches(node.title)) return node;
		const children = node.children.map(filter).filter(Boolean);
		return children.length ? { ...node, children } : null;
	}
	return index.roots.map(filter).filter(Boolean);
}

export function indexOrder(nodes, type) {
	return nodes.flatMap((node) => [
		...(node.item?.type === type ? [node.item] : []),
		...indexOrder(node.children, type),
	]);
}

// Reveal the target without disturbing collapsed branches elsewhere.
export function revealEntry(nodes, id, closed) {
	const next = new Set(closed);
	function find(node) {
		if (node.item?.id === id) return true;
		if (!node.children.some(find)) return false;
		next.delete(node.id);
		return true;
	}
	nodes.some(find);
	return next;
}
