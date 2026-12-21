import { createContext, useContext } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getEntityIndex } from '@/domain/entity/api/entityService';
import { useCampaign } from '@/features/campaign/CampaignContext';
import { resolveImageUrl } from '@/shared/utils/imageUtils';
import { parseAttributes } from '@/domain/entity/utils/attributeParser';
import { getParentId } from '@/domain/entity/utils/entityUtils';

const emptyIndex = { list: [], map: new Map(), searchTokens: [] };
export const EntityIndexContext = createContext(emptyIndex);
export const useEntityIndex = () => useContext(EntityIndexContext);

// One query observer per screen, even for thousands of inline links.
export function useCampaignIndex(enabled) {
	const { campaignId } = useCampaign();

	const { data = emptyIndex, isLoading } = useQuery({
		queryKey: ['entityIndex', campaignId],
		queryFn: async () => {
			const rawData = await getEntityIndex(campaignId);

			const list = [];
			const map = new Map();
			const searchTokens = [];

			rawData.forEach((entity) => {
				const attrs = parseAttributes(entity.attributes);

				const lightEntity = {
					...entity,
					parentId: getParentId(entity),
					iconUrl: resolveImageUrl(attrs, 'icon', entity.id),
					attributes: attrs,
				};

				// 1. Add Primary Name
				if (entity.name && entity.name.length > 2) {
					searchTokens.push({
						term: entity.name,
						entityId: entity.id,
						type: entity.type,
					});
				}

				// 2. Add Aliases
				if (attrs.aliases) {
					// Handle Array or String
					const aliasList = Array.isArray(attrs.aliases)
						? attrs.aliases
						: typeof attrs.aliases === 'string'
							? attrs.aliases.split(',').map((s) => s.trim())
							: [];

					aliasList.forEach((alias) => {
						if (alias && alias.length > 2) {
							searchTokens.push({
								term: alias,
								entityId: entity.id,
								type: entity.type,
							});
						}
					});
				}

				list.push(lightEntity);
				map.set(entity.id, lightEntity);
			});

			// Sort by length DESC so "Captain Soranna" matches before "Soranna"
			searchTokens.sort((a, b) => b.term.length - a.term.length);

			return { list, map, searchTokens };
		},
		staleTime: 1000 * 60 * 30,
		enabled: enabled && !!campaignId,
	});

	return { index: data, isLoading };
}
