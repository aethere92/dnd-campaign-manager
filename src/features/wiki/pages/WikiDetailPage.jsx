import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getWikiEntry } from '@/features/wiki/api/wikiService';
import { transformWikiEntry } from '@/features/wiki/utils/wikiEntryMapper';
import { useCampaignRoutes } from '@/app/hooks/useCampaignRoutes';

import WikiEntryView from '@/features/wiki/components/WikiEntryView';
import LoadingSpinner from '@/shared/components/ui/LoadingSpinner';
import { normalizeTypeParam } from '@/domain/entity/utils/entityUtils';

const selectEntry = (res) => (res ? transformWikiEntry(res.data, res.type, res.additional) : null);

export default function WikiDetailPage() {
	const routes = useCampaignRoutes();
	const { campaignId, type, entityId } = useParams();
	const normalizedType = normalizeTypeParam(type);

	const {
		data: entity,
		isLoading,
		error,
		refetch,
	} = useQuery({
		queryKey: ['entry', campaignId, normalizedType, entityId],
		queryFn: () => getWikiEntry(campaignId, entityId, normalizedType),
		select: selectEntry,
		enabled: !!campaignId && !!entityId && !!normalizedType,
		retry: 1,
	});

	if (isLoading) return <LoadingSpinner className='h-full min-h-[50vh]' text='Loading Entry...' />;
	if (error)
		return (
			<div className='p-8 text-center text-red-600'>
				<p role='alert'>Failed to load entry</p>
				<button className='underline' onClick={() => refetch()}>
					Try again
				</button>
			</div>
		);

	if (!entity)
		return (
			<div className='p-8 text-center'>
				<p>Entry not found in this campaign.</p>
				<Link className='text-primary underline' to={routes.wikiList(normalizedType)}>
					Back to the list
				</Link>
			</div>
		);
	return <WikiEntryView entity={entity} />;
}
