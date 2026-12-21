import { getEntityConfig } from '@/domain/entity/config/entityConfig';
import { resolveImageUrl } from '@/shared/utils/imageUtils';
import { getAffinityRank } from '@/domain/entity/utils/statusUtils';

const INK_COLORS = {
	ALLY: '#4d7c0f',
	ENEMY: '#7f1d1d',
	NEUTRAL: '#78716c',
};

const FALLBACK_ICON_PATH = 'images/global/icons';

export const transformGraphData = (rawEntities) => {
	if (!rawEntities || rawEntities.length === 0) return [];

	const entities = rawEntities;

	const nodes = [];
	const edges = [];
	const entityIds = new Set(entities.map((e) => e.id));
	const uniqueEdgeTracker = new Map();

	// We must count ONLY the edges that actually appear in the graph
	// to ensure the layout physics work correctly.
	const visualDegreeMap = new Map();

	// Pass 1: Edges & Degree Calculation
	entities.forEach((entity) => {
		(entity.relationships || []).forEach((rel) => {
			// Ensure target exists in our visible dataset
			if (rel.is_hidden || entity.id === rel.target || !entityIds.has(rel.target)) return;

			// Sort IDs to treat A->B and B->A as the same visual edge
			const [id1, id2] = [entity.id, rel.target].sort();
			const edgeKey = `${id1}-${id2}`;

			const role = rel.type?.replaceAll('_', ' ');
			const previous = uniqueEdgeTracker.get(edgeKey);
			if (previous) {
				if (role && !previous.includes(role)) previous.push(role);
				return;
			}
			const roles = role ? [role] : [];
			uniqueEdgeTracker.set(edgeKey, roles);

			// Increment Visual Degree
			visualDegreeMap.set(entity.id, (visualDegreeMap.get(entity.id) || 0) + 1);
			visualDegreeMap.set(rel.target, (visualDegreeMap.get(rel.target) || 0) + 1);

			// Determine Color
			const rank = getAffinityRank(rel.type);
			let edgeColor = INK_COLORS.NEUTRAL;
			if (rank === 1) edgeColor = INK_COLORS.ALLY;
			if (rank === 3) edgeColor = INK_COLORS.ENEMY;

			edges.push({
				group: 'edges',
				data: {
					id: `e-${edgeKey}`,
					source: entity.id,
					target: rel.target,
					color: edgeColor,
					relationship: rel.type,
					roles,
				},
			});
		});
	});

	// Pass 2: Nodes
	entities.forEach((entity) => {
		// (Using the new visual degree for this check)
		const degree = visualDegreeMap.get(entity.id) || 0;

		const config = getEntityConfig(entity.type);

		// Use pre-fetched icon string via compatibility wrapper
		const mockAttributes = { icon: entity.icon };
		const finalIconUrl =
			resolveImageUrl(mockAttributes, 'icon', entity.id) || `${FALLBACK_ICON_PATH}/${entity.type}.webp`;

		const isMinor = degree < 3;

		nodes.push({
			group: 'nodes',
			classes: isMinor ? 'minor' : 'major',
			data: {
				id: entity.id,
				label: entity.name,
				color: config.color,
				image: finalIconUrl,
				portrait: entity.icon ? finalIconUrl : null,
				type: entity.type,
				// Visual degree (edges actually rendered), not the DB degree — the layout
				// physics depend on what's actually on screen.
				degree: degree,
			},
		});
	});

	return [...nodes, ...edges];
};
