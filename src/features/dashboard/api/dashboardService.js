import { supabase } from '@/shared/api/supabaseClient';

export const getDashboardData = async (campaignId) => {
	const responses = await Promise.all([
		supabase.from('view_active_party').select('*').eq('campaign_id', campaignId),
		// Use view_active_quests (has objectives) and enrich with description from quests table
		supabase.from('view_active_quests').select('*').eq('campaign_id', campaignId),
		supabase
			.from('view_session_arcs')
			.select('id,title,narrative,session_number,session_date,image,arc_title')
			.eq('campaign_id', campaignId)
			.order('session_number', { ascending: false, nullsFirst: false })
			.limit(5),
		supabase
			.from('locations')
			.select('id,name,attributes')
			.eq('campaign_id', campaignId)
			.order('updated_at', { ascending: false })
			.limit(1),
		supabase
			.from('entity_complete_view')
			.select('id,name,type')
			.eq('campaign_id', campaignId)
			.not('type', 'in', '("session","event","session_event","narrative_arc","map")')
			.order('created_at', { ascending: false })
			.limit(6),
	]);

	const failed = responses.find((response) => response.error);
	if (failed) throw failed.error;
	const [activeParty, quests, progression, locations, recentEntities] = responses.map((r) => r.data);
	return {
		activeParty,
		activeThreads: sortThreads(await enrichQuestDescriptions(quests)),
		progression,
		currentRegion: locations[0] ?? null,
		recentEntities,
	};
};

// --- Helper: Sorting Logic ---
function sortThreads(quests) {
	const typeWeights = {
		'main quest': 1,
		'personal quest': 2,
		'side quest': 3,
	};

	const priorityWeights = {
		critical: 1,
		high: 2,
		medium: 3,
		normal: 4,
		low: 5,
	};

	return [...quests].sort((a, b) => {
		const typeA = (a.attributes?.['quest type'] || a.attributes?.type || '').toLowerCase();
		const typeB = (b.attributes?.['quest type'] || b.attributes?.type || '').toLowerCase();

		const wA = typeWeights[typeA] || 4;
		const wB = typeWeights[typeB] || 4;

		if (wA !== wB) return wA - wB;

		const prioA = (a.attributes?.priority || '').toLowerCase();
		const prioB = (b.attributes?.priority || '').toLowerCase();

		const pA = priorityWeights[prioA] || 4;
		const pB = priorityWeights[prioB] || 4;

		return pA - pB;
	});
}

// --- Helper: Enrich quests with descriptions ---
async function enrichQuestDescriptions(quests) {
	if (quests.length === 0) return quests;

	const ids = quests
		.filter((q) => !q.objectives?.some((o) => o.status === 'active' && (o.objective_update || o.description)))
		.map((q) => q.id);
	if (!ids.length) return quests;
	const { data: descriptions } = await supabase.from('quests').select('id, description').in('id', ids);

	if (!descriptions) return quests;

	const descMap = new Map(descriptions.map((d) => [d.id, d.description]));
	return quests.map((q) => ({ ...q, description: descMap.get(q.id) || null }));
}
