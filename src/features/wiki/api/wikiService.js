import { sessionNumber } from '@/domain/entity/utils/sessionTitle';
// features/wiki/api/wikiService.js
import { supabase } from '@/shared/api/supabaseClient';

export const getWikiEntry = async (campaignId, id, type) => {
	// STRATEGY: Session
	// Uses view_campaign_timeline to get the session + aggregated events + relationship tags
	if (type === 'session') {
		const { data: timelineData, error } = await supabase
			.from('view_campaign_timeline')
			.select('*')
			.eq('campaign_id', campaignId)
			.eq('session_id', id)
			.maybeSingle();

		if (error) throw error;
		if (!timelineData) return null;

		// Fetch direct (non-event) relationships for the "Mentions" tab
		const { data: directRels, error: linkError } = await supabase
			.from('entity_relationships')
			.select(`target:entities!to_entity_id ( id, name, type ), relationship_type`)
			.or('is_hidden.is.null,is_hidden.eq.false')
			.eq('from_entity_id', id);
		if (linkError) throw linkError;

		const sessionRelationships = (directRels || [])
			.filter((rel) => rel.target)
			.map((rel) => ({
				entity_id: rel.target.id,
				entity_name: rel.target.name,
				entity_type: rel.target.type,
				type: rel.relationship_type,
			}));

		// Transform Tags (from View) into EventRelMap format for the Mapper
		const eventRelMap = new Map();
		(timelineData.events || []).forEach((event) => {
			if (event.tags && event.tags.length > 0) {
				eventRelMap.set(
					event.id,
					event.tags
						.filter((tag) => !tag.is_hidden)
						.map((tag) => ({
							entity_id: tag.entity_id,
							entity_name: tag.name,
							entity_type: tag.type,
							type: 'mention',
						}))
				);
			}
		});

		return {
			data: {
				id: timelineData.session_id,
				title: timelineData.session_title,
				narrative: timelineData.session_narrative,
				events: timelineData.events,
				attributes: {
					...timelineData.attributes,
					session_number: timelineData.session_number,
					session_date: timelineData.session_date,
				},
			},
			type: 'session',
			additional: { eventRelMap, sessionRelationships },
		};
	}

	// STRATEGY: Standard Entity (Core Data)
	// Uses the optimized entity_complete_view (JSONB source)
	const { data, error } = await supabase
		.from('entity_complete_view')
		.select('*')
		.eq('campaign_id', campaignId)
		.eq('type', type)
		.eq('id', id)
		.maybeSingle();

	if (error) throw error;
	if (!data) return null;

	// These reads depend only on the confirmed entry, not on each other.
	const sessionIds = [
		...new Set(
			Object.values(data.events ?? {})
				.flat()
				.map((event) => event.session_id)
				.filter(Boolean)
		),
	];
	const [details, sessions] = await Promise.all([
		loadDetails(type, id),
		sessionIds.length
			? readData(
					supabase.from('sessions').select('id,title,attributes').eq('campaign_id', campaignId).in('id', sessionIds)
				)
			: [],
	]);
	if (sessions.length) details.sessionMap = new Map(sessions.map((s) => [s.id, sessionNumber(s)]));
	return { data, type, additional: details };
};

async function readData(request) {
	const { data, error } = await request;
	if (error) throw error;
	return data;
}

async function loadDetails(type, id) {
	if (type === 'quest') {
		const objectives = await readData(
			supabase
				.from('quest_objectives')
				.select('*,session:sessions(id,title,attributes)')
				.eq('quest_id', id)
				.order('order_index')
		);
		return { objectives };
	}
	if (type === 'encounter') {
		const [encounterActions, encounter] = await Promise.all([
			readData(
				supabase
					.from('view_encounter_actions_hydrated')
					.select('*')
					.eq('encounter_id', id)
					.order('round_number')
					.order('action_order')
			),
			readData(supabase.from('encounters').select('timeline').eq('id', id).single()),
		]);
		return { encounterActions, timeline: encounter.timeline ?? [] };
	}
	return {};
}
