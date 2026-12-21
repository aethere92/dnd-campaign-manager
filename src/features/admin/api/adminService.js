import { supabase } from '@/shared/api/supabaseClient';
import { getStrategy } from '@/features/admin/config/adminStrategies';
import { escapeRegex } from '@/shared/utils/textUtils';

import { entityPayload } from './entityPayload';

/**
 * Escape SQL Like wildcards (% and _) for RPC calls
 */
function escapeSqlLike(string) {
	return string.replace(/[%_]/g, '\\$&');
}

export const createEntity = async (type, data) => {
	const strategy = getStrategy(type);
	const corePayload = entityPayload(type, data, true);
	const { data: insertedRecord, error: insertError } = await supabase
		.from(strategy.primaryTable)
		.insert(corePayload)
		.select()
		.single();

	if (insertError) throw insertError;
	return insertedRecord;
};

export const updateEntity = async (type, id, data) => {
	const strategy = getStrategy(type);
	await writeOne(
		supabase.from(strategy.primaryTable).update(entityPayload(type, data), { count: 'exact' }).eq('id', id)
	);
	return { success: true };
};

export const fetchRawEntity = async (type, id) => {
	const strategy = getStrategy(type);
	const attrCol = strategy.jsonField || 'attributes';

	const { data: coreData, error: coreError } = await supabase
		.from(strategy.primaryTable)
		.select('*')
		.eq('id', id)
		.single();

	if (coreError) throw coreError;

	const formData = { ...coreData };

	if (strategy.colMapping) {
		Object.entries(strategy.colMapping).forEach(([formField, dbCol]) => {
			if (dbCol && coreData[dbCol] !== undefined) formData[formField] = coreData[dbCol];
		});
	}

	const attributesList = [];
	const jsonSource = coreData[attrCol] || {};

	if (type === 'map') {
		if (coreData.key) attributesList.push({ name: 'key', value: coreData.key });
		['path', 'parentId', 'fileExtension'].forEach((k) => {
			if (jsonSource[k]) attributesList.push({ name: k, value: jsonSource[k] });
		});
		if (jsonSource.sizes) {
			['imageWidth', 'imageHeight', 'maxZoom'].forEach((k) => {
				if (jsonSource.sizes[k] !== undefined) {
					attributesList.push({ name: k, value: jsonSource.sizes[k] });
				}
			});
		}
	} else {
		Object.entries(jsonSource).forEach(([key, value]) => {
			attributesList.push({ name: key, value: value });
		});
	}

	return { ...formData, attributesList };
};

export const fetchRelationships = async (id) => {
	const { data, error } = await supabase
		.from('entity_relationships')
		.select(
			`
            id,
            relationship_type,
            description,
            is_bidirectional,
            is_hidden,
            target:entities!to_entity_id ( id, name, type )
        `
		)
		.eq('from_entity_id', id);

	if (error) throw error;
	return data;
};

export const addRelationship = async (payload) => {
	const { data, error } = await supabase.from('entity_relationships').insert(payload).select().single();
	if (error) throw error;
	return data;
};

export const deleteRelationship = (id) => deleteRow('entity_relationships', id);

export const fetchChildRows = async (table, foreignKeyCol, parentId, orderBy = 'id') => {
	const { data, error } = await supabase
		.from(table)
		.select('*')
		.eq(foreignKeyCol, parentId)
		.order(orderBy, { ascending: true });
	if (error) throw error;
	return data;
};

async function upsertChild(table, row) {
	const payload = { ...row };
	if (String(payload.id).startsWith('new')) delete payload.id;
	const { data, error } = await supabase.from(table).upsert(payload).select().single();
	if (error) throw error;
	return data;
}

export const upsertSessionEvent = (row) => upsertChild('session_events', row);
export const upsertQuestObjective = (row) => upsertChild('quest_objectives', row);

async function writeOne(request) {
	const { error, count } = await request;
	if (error) throw error;
	if (count !== 1)
		throw new Error('Could not confirm the change. Reload the entry and check your editing permissions.');
	return true;
}

export const deleteRow = (table, id) => writeOne(supabase.from(table).delete({ count: 'exact' }).eq('id', id));
export const deleteEntity = (type, id) => deleteRow(getStrategy(type).primaryTable, id);
export const updateRelationship = (id, updates) =>
	writeOne(supabase.from('entity_relationships').update(updates, { count: 'exact' }).eq('id', id));

export const searchEntitiesByName = async (campaignId, query) => {
	if (!query) return [];

	const cleanQuery = escapeSqlLike(query);

	const { data, error } = await supabase.rpc('api_search_entities', {
		p_campaign_id: campaignId,
		p_search_term: cleanQuery,
	});

	if (error) {
		console.error('Search RPC failed', error);
		throw error;
	}

	return data || [];
};

export const getSessionList = async (campaignId) => {
	const { data, error } = await supabase
		.from('sessions')
		.select('id, title')
		.eq('campaign_id', campaignId)
		.order('title', { ascending: true });
	if (error) throw error;
	return data;
};

export const fetchSessionEventsWithRelationships = async (sessionId) => {
	const { data: events, error: eventError } = await supabase
		.from('session_events')
		.select('*')
		.eq('session_id', sessionId)
		.order('event_order', { ascending: true });

	if (eventError) throw eventError;
	if (!events || events.length === 0) return [];

	const eventIds = events.map((e) => e.id);
	const { data: rels, error: relError } = await supabase
		.from('entity_relationships')
		.select(
			`
            id,
            from_entity_id,
            target:entities!to_entity_id ( id, name, type )
        `
		)
		.in('from_entity_id', eventIds);

	if (relError) throw relError;

	const relMap = {};
	rels.forEach((r) => {
		if (!relMap[r.from_entity_id]) relMap[r.from_entity_id] = [];
		relMap[r.from_entity_id].push(r);
	});

	return events.map((e) => ({
		...e,
		relationships: relMap[e.id] || [],
	}));
};

export const fetchEncounterActions = async (encounterId) => {
	const { data, error } = await supabase
		.from('encounter_actions')
		.select(
			`
			*,
			actor:entities!actor_entity_id(name, type),
			target:entities!target_entity_id(name, type)
		`
		)
		.eq('encounter_id', encounterId)
		.order('round_number', { ascending: true })
		.order('action_order', { ascending: true });
	if (error) throw error;
	return data;
};

export const upsertEncounterAction = async (actionData) => {
	const payload = { ...actionData };
	if (String(payload.id).startsWith('new')) delete payload.id;
	delete payload.actor;
	delete payload.target;
	if (payload.round_number) payload.round_number = parseInt(payload.round_number);
	if (payload.action_order) payload.action_order = parseInt(payload.action_order);
	if (payload.actor_entity_id === '') payload.actor_entity_id = null;
	if (payload.target_entity_id === '') payload.target_entity_id = null;

	const { data, error } = await supabase.from('encounter_actions').upsert(payload).select().single();
	if (error) throw error;
	return data;
};

export const getBulkReplacePreview = async (campaignId, findTerm, replaceTerm) => {
	if (!findTerm || !findTerm.trim()) return [];

	const safeReplace = replaceTerm === undefined || replaceTerm === null ? '' : replaceTerm;

	const { data, error } = await supabase.rpc('api_scan_campaign_text', {
		p_campaign_id: campaignId,
		p_term: findTerm.trim(),
	});

	if (error) {
		console.error('Scan RPC failed', error);
		throw error;
	}

	const escapedTerm = escapeRegex(findTerm.trim());
	const regex = new RegExp(escapedTerm, 'gi');

	return data.map((row) => ({
		table: row.table_name,
		id: row.record_id,
		field: row.field_name,
		context: row.context,
		original: row.current_value,
		proposal: row.current_value.replace(regex, safeReplace),
	}));
};

export const executeBulkReplace = async (changeList) => {
	const results = { count: 0 };
	for (const change of changeList) {
		const { error } = await supabase
			.from(change.table)
			.update({ [change.field]: change.proposal })
			.eq('id', change.id);
		if (!error) results.count++;
	}
	return results;
};

export const fetchMapKeys = async (campaignId) => {
	const { data, error } = await supabase.from('maps').select('key').eq('campaign_id', campaignId).order('key');

	if (error) return [];
	return data.map((m) => m.key);
};
