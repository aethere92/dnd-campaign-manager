import { useState, useMemo } from 'react';

export function useAtlasSearch(mapData, tab) {
	const [search, setSearch] = useState('');
	const term = search.trim().toLowerCase();
	const groups = useMemo(() => {
		const all = mapData?.sidebarGroups ?? [];
		if (!term) return all.filter((group) => group.section === tab);
		return all
			.map((group) => ({
				...group,
				items: group.items.filter(
					(item) => item.label.toLowerCase().includes(term) || group.label.toLowerCase().includes(term)
				),
			}))
			.filter((group) => group.items.length);
	}, [mapData, tab, term]);
	return { search, setSearch, groups, count: groups.reduce((sum, g) => sum + g.items.length, 0) };
}
