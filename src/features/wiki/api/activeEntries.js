import { supabase } from '@/shared/api/supabaseClient';

// Fetch only the roster IDs or current objectives needed by this collection.
export async function getActiveEntries(campaignId, type) {
	const party = type === 'character';
	const { data, error } = await supabase
		.from(party ? 'view_active_party' : 'view_active_quests')
		.select(party ? 'id' : 'id, objectives')
		.eq('campaign_id', campaignId);
	if (error) throw error;
	return data ?? [];
}
