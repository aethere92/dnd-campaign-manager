import { transformEntityToViewModel } from '../utils/wikiUtils';
import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { getEntityConfig } from '@/domain/entity/config/entityConfig';
import { useEntityFetching } from '@/features/wiki/hooks/useEntityFetching';
import { useEntityGrouping } from '@/features/wiki/hooks/useEntityGrouping';
import { normalizeTypeParam } from '@/domain/entity/utils/entityUtils';

export function useWikiNavigation() {
	const { type } = useParams();
	const [search, searchFor] = useState('');
	const [group, changeGroup] = useState('');
	function setSearch(value) {
		changeGroup('');
		searchFor(value);
	}

	const normalizedType = normalizeTypeParam(type);

	// 1. Fetch entities AND context (Arcs, Relationships)
	const { entities, context, isLoading } = useEntityFetching(normalizedType);

	// 2. Group and filter entities
	const items = useMemo(
		() => entities.map((entity) => transformEntityToViewModel(entity, normalizedType)),
		[entities, normalizedType]
	);
	const indexGroups = useEntityGrouping(items, normalizedType, '', context);
	const query = search.trim();
	const results = useEntityGrouping(query ? items : null, normalizedType, query, context);

	// 3. Build UI config
	const entityConfig = getEntityConfig(normalizedType);

	// Guard clause in case config isn't found (e.g. invalid URL)
	if (!entityConfig) {
		return { isLoading: true, groups: [], config: { label: 'Loading...', textClass: '' } };
	}

	const config = {
		type: normalizedType,
		color: entityConfig.color,
		label: normalizedType === 'session' ? 'Chronicles' : entityConfig.labelPlural,
		Icon: entityConfig.icon,
		textClass: entityConfig.tailwind.text,
	};

	return {
		config,
		isLoading,
		indexGroups,
		sessions: normalizedType === 'session' ? entities : [],
		group,
		changeGroup,
		groups: query ? results : indexGroups,
		search,
		setSearch,
	};
}
