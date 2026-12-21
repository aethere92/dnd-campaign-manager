import { useQuery } from '@tanstack/react-query';
import { useCampaign } from '@/features/campaign/CampaignContext';
import { getEntities, getSessionIndex, getCampaignArcs } from '@/domain/entity/api/entityService';
import { useMemo } from 'react';
import { normalizeTypeParam } from '@/domain/entity/utils/entityUtils';

export function useEntityFetching(type) {
	const { campaignId } = useCampaign();
	const normalizedType = normalizeTypeParam(type);

	// 1. Primary Query
	const mainQuery = useQuery({
		queryKey: normalizedType === 'session' ? ['sessionIndex', campaignId] : ['entities', campaignId, normalizedType],
		queryFn: () =>
			normalizedType === 'session' ? getSessionIndex(campaignId) : getEntities(campaignId, normalizedType),
		enabled: !!campaignId && !!normalizedType,
		staleTime: 1000 * 60 * 5,
	});

	// 2. Locations (for hierarchy)
	const needsLocations = normalizedType === 'npc' || normalizedType === 'encounter';
	const locationQuery = useQuery({
		queryKey: ['entities', campaignId, 'location'],
		queryFn: () => getEntities(campaignId, 'location'),
		enabled: !!campaignId && needsLocations,
		staleTime: 1000 * 60 * 5,
	});

	// 3. Narrative Arcs
	const needsArcs = normalizedType === 'session';
	const arcQuery = useQuery({
		queryKey: ['entities', campaignId, 'narrative_arc_context'],
		queryFn: () => getCampaignArcs(campaignId),
		enabled: !!campaignId && needsArcs,
		staleTime: 1000 * 60 * 5,
	});

	// 4. Merge
	const { entities, context } = useMemo(() => {
		if (mainQuery.isLoading) return { entities: [], context: {} };

		let data = mainQuery.data || [];

		if (needsLocations && locationQuery.data) {
			const existingIds = new Set(data.map((e) => e.id));
			const newLocations = locationQuery.data.filter((l) => !existingIds.has(l.id));
			data = [...data, ...newLocations];
		}

		const context = {};
		if (needsArcs && arcQuery.data) {
			context.arcs = arcQuery.data.arcs;
			const sessionArcMap = new Map();
			(arcQuery.data.rels || []).forEach((r) => {
				sessionArcMap.set(r.from_entity_id, r.to_entity_id);
			});
			context.sessionArcMap = sessionArcMap;
		}

		return { entities: data, context };
	}, [mainQuery.data, locationQuery.data, arcQuery.data, needsLocations, needsArcs, mainQuery.isLoading]);

	return {
		entities,
		context,
		isLoading: mainQuery.isLoading || (needsLocations && locationQuery.isLoading) || (needsArcs && arcQuery.isLoading),
		error: mainQuery.error || (needsLocations && locationQuery.error) || (needsArcs && arcQuery.error),
	};
}
