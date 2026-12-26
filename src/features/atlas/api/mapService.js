import { supabase } from '@/shared/api/supabaseClient';
import { localDestination, localMap, saveLocalMap, withLocalMaps } from './localAtlas';

/**
 * Fetches a specific map by its URL key for the active campaign.
 */
export const fetchMapByKey = async (campaignId, mapKey) => {
	if (!campaignId || !mapKey) return null;

	const draft = import.meta.env.DEV && localMap(campaignId, mapKey);
	const { data, error } = draft
		? { data: draft }
		: await supabase
				.from('maps')
				.select('title,config,data')
				.eq('campaign_id', campaignId)
				.eq('key', mapKey)
				.maybeSingle();

	if (error) throw error;
	if (!data) return null;

	// Reconstruct the object structure
	return {
		// Merge 'config' (metadata + parentId) back to the root level
		// so the UI can find mapConfig.parentId if needed
		...data.config,
		metadata: data.config, // Keep a specific metadata key for compatibility

		// Spread the content data (annotations, paths, etc)
		...data.data,
		...(import.meta.env.DEV && !draft
			? { destinationMap: localDestination(campaignId, mapKey) ?? data.config?.destinationMap }
			: {}),
		title: data.title || data.config?.title,
	};
};

// Keep the raw document and revision in the editor. A missing row must never
// turn into a blank editable map with a valid id.
export async function fetchEditableMap(campaignId, id) {
	if (import.meta.env.DEV && id.startsWith('local-atlas:')) {
		const draft = localMap(campaignId, id);
		if (!draft) throw new Error('Local map is unavailable.');
		return draft;
	}
	const { data, error } = await supabase
		.from('maps')
		.select('id,key,config,data,updated_at')
		.eq('campaign_id', campaignId)
		.eq('id', id)
		.single();
	if (error) throw error;
	if (!data.data || typeof data.data !== 'object' || Array.isArray(data.data))
		throw new Error('Cannot open this map safely. Its content is missing or malformed.');
	return data;
}

export const upsertMap = async (campaignId, mapKey, title, config, contentData) => {
	const payload = {
		campaign_id: campaignId,
		key: mapKey,
		title: title,
		config: config,
		data: contentData,
		updated_at: new Date(),
	};

	const { data, error } = await supabase
		.from('maps')
		.upsert(payload, { onConflict: 'campaign_id, key' })
		.select()
		.single();

	if (error) throw error;
	return data;
};

export const fetchCampaignMaps = async (campaignId) => {
	const { data, error } = await supabase.from('maps').select('id, key, title').eq('campaign_id', campaignId);

	if (error) throw error;
	return import.meta.env.DEV ? withLocalMaps(campaignId, data) : data;
};

// A second editor must reload if another atlas save has moved the revision.
export function updateMapData(mapId, content, config, revision) {
	return updateMapRevision(mapId, { data: content, config }, revision);
}

export async function updateMapRevision(mapId, changes, revision) {
	if (import.meta.env.DEV && mapId.startsWith('local-atlas:')) return saveLocalMap(mapId, changes, revision);
	const request = supabase
		.from('maps')
		.update({ ...changes, updated_at: new Date().toISOString() })
		.eq('id', mapId);
	const guarded = revision == null ? request.is('updated_at', null) : request.eq('updated_at', revision);
	const { data, error } = await guarded.select('updated_at').maybeSingle();
	if (error) throw error;
	if (!data)
		throw new Error(
			'Map changed or write access was lost. Keep your edits open and check the latest map in another tab.'
		);
	return data.updated_at;
}
