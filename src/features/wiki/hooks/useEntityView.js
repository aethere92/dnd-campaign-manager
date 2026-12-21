import { useMemo } from 'react';
import { parseAttributes } from '@/domain/entity/utils/attributeParser';
import { transformAttributes } from '@/features/wiki/utils/attributeMapper';
import { useEntityHeader } from '@/features/wiki/hooks/useEntityHeader';
import { useEntityContent } from '@/features/wiki/hooks/useEntityContent';
import { useEntitySidebar } from '@/features/wiki/hooks/useEntitySidebar';

export function useEntityView(entity) {
	const attributes = useMemo(() => {
		return parseAttributes(entity?.attributes);
	}, [entity]);

	const { traits, sections } = useMemo(() => {
		if (!entity) return { traits: [], sections: [] };
		return transformAttributes(attributes, entity.description);
	}, [entity, attributes]);

	const header = useEntityHeader(entity, attributes);
	const sidebar = useEntitySidebar(entity, traits);
	const content = useEntityContent(entity, attributes, sections);

	return useMemo(() => {
		if (!entity) return null;

		return {
			header,
			sidebar,
			content,
			raw: { ...entity, attributes },
		};
	}, [entity, header, sidebar, content, attributes]);
}
