import { useQuery } from '@tanstack/react-query';
import { getCampaignById } from '@/features/campaign/api/campaignService';
/**
 * Loads one campaign by `campaigns.id`.
 *
 * TanStack Query rather than a hand-rolled effect because route resolution depends
 * on this hook: the guard needs to tell "still loading" apart from "no such
 * campaign", and ad-hoc effect state cannot express that reliably. `isPending`
 * and a completed-but-empty result can.
 *
 * The id here is `campaigns.id` — the value every entity row's `campaign_id`
 * column references. See getCampaignById for why the similarly-named
 * `campaigns.campaign_id` column is the wrong key to resolve by.
 */
export function useCampaignData(campaignId) {
	const { data, isPending, isError, error } = useQuery({
		queryKey: ['campaign', campaignId],
		queryFn: () => getCampaignById(campaignId),
		enabled: campaignId != null,
	});

	return {
		campaignRow: data ?? null,
		// Only loading while a request is genuinely in flight. With no id the query
		// is disabled, and isPending would otherwise stay true forever.
		isLoading: campaignId != null && isPending,
		isError,
		error,
		// Request finished and matched nothing — distinct from "not asked" and
		// "in flight". This is what the route guard renders a 404 for.
		notFound: campaignId != null && !isPending && !isError && !data,
	};
}
