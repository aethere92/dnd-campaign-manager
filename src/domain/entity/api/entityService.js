import { sessionPreviews } from './sessionPreviews';
import { supabase } from '@/shared/api/supabaseClient';
import { getCampaigns } from '@/features/campaign/api/campaignService';

// --- API METHODS ---

// DM filters use full narratives. Public chapter lists use short previews.
// Sort by the stored order (the printed session number may start at zero).
async function loadSessions(campaignId, preview) {
	const { data, error } = await supabase
		.from('sessions')
		.select(preview ? 'id,title,attributes,created_at' : 'id,title,narrative,attributes,created_at')
		.eq('campaign_id', campaignId);
	if (error) throw error;
	const rows = preview
		? await sessionPreviews(campaignId, data)
		: data.map(({ id, title, narrative, attributes, created_at }) => ({
				id,
				name: title,
				type: 'session',
				description: narrative,
				attributes: attributes ?? {},
				created_at,
			}));
	return rows.sort(
		(a, b) =>
			Number(a.attributes.session_number ?? Infinity) - Number(b.attributes.session_number ?? Infinity) ||
			a.name.localeCompare(b.name)
	);
}

const getSessions = (campaignId) => loadSessions(campaignId, false);
export const getSessionIndex = (campaignId) => loadSessions(campaignId, true);

const getCompleteEntities = async (campaignId, type) => {
	// Uses the detailed view for full entity pages
	const { data, error } = await supabase
		.from('entity_complete_view')
		.select('id, name, type, description, attributes, relationships')
		.eq('campaign_id', campaignId)
		.eq('type', type)
		.order('name');

	if (error) throw error;
	return data;
};

/**
 * Fetch Narrative Arcs and their links to Sessions
 * Used for organizing the Wiki Swimlanes
 */
export const getCampaignArcs = async (campaignId) => {
	// 1. Fetch the Pre-Calculated View
	const { data: arcs, error: arcError } = await supabase
		.from('view_narrative_arc_summary')
		.select('*')
		.eq('campaign_id', campaignId) // Ensure your view handles campaign_id or filter via join if needed
		.order('order', { ascending: true });

	if (arcError) throw arcError;

	// 2. Fetch the Session Links (needed for grouping logic in JS)
	const { data: rels, error: relError } = await supabase
		.from('entity_relationships')
		.select('from_entity_id, to_entity_id')
		.eq('relationship_type', 'part_of')
		.or('is_hidden.is.null,is_hidden.eq.false')
		.in(
			'to_entity_id',
			arcs.map((a) => a.id)
		); // Only get links for these arcs

	if (relError) throw relError;

	return { arcs, rels };
};

export const getEntities = async (campaignId, type) => {
	const strategy = entityStrategies[type] || entityStrategies.default;
	return strategy(campaignId, type);
};

export const getEntityIndex = async (campaignId) => {
	const { data, error } = await supabase
		.from('view_entity_index')
		.select('*') // Selects: id, name, type, description, icon_url, status, affinity
		.eq('campaign_id', campaignId);

	if (error) throw error;

	// Remap flat columns to expected 'attributes' object for UI compatibility
	return data
		.map((e) => ({
			...e,
			attributes: {
				icon: e.icon_url,
				status: e.status,
				affinity: e.affinity,
				background_image: e.background_image,
				aliases: e.aliases,
			},
		}))
		.sort((a, b) => b.name.length - a.name.length);
};

export const getTooltipData = async (campaignId, id, type) => {
	if (type === 'session') {
		const { data, error } = await supabase
			.from('sessions')
			.select('title, narrative, attributes')
			.eq('campaign_id', campaignId)
			.eq('id', id)
			.single();
		if (error) throw error;
		return {
			name: data.title,
			type: 'session',
			description: data.attributes?.synopsis || data.narrative,
			attributes: data.attributes ?? {},
		};
	}

	// Lightweight fetch for tooltip
	const { data, error } = await supabase
		.from('entity_complete_view') // Could optimize to view_entity_index if attributes aren't needed
		.select('name, type, description, attributes')
		.eq('campaign_id', campaignId)
		.eq('id', id)
		.single();

	if (error) throw error;
	return data;
};

const getMaps = async (campaignId) => {
	const { data, error } = await supabase
		.from('maps')
		.select('id, title, key, config')
		.eq('campaign_id', campaignId)
		.order('title');

	if (error) throw error;

	// Map DB structure to Domain Entity structure for the UI
	return (data || []).map((m) => ({
		id: m.id,
		name: m.title, // UI expects 'name'
		type: 'map',
		description: m.key, // Use the key/slug as the description line
		attributes: m.config || {}, // Expose config (width, height, path) as attributes
	}));
};

const entityStrategies = {
	session: getSessions,
	quest: getCompleteEntities,
	map: getMaps,
	default: getCompleteEntities,
	campaign: async () => getCampaigns(),
};
