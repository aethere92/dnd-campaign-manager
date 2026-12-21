import { supabase } from '@/shared/api/supabaseClient';
import { tokenize } from '@/features/search/utils/queryParser';

// Keep independent result budgets so mentions never crowd out direct name hits.
export async function globalSearch(campaignId, query, signal) {
	const words = tokenize(query);
	const terms = [...new Set(words.length ? words : (query.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []))];
	if (!terms.length) return [];
	async function matches(table, field, limit) {
		const columns = table === 'sessions' ? 'id,title,narrative,attributes' : 'id,name,type,description';
		const filter = terms.map((term) => field + '.ilike.%' + term + '%').join(',');
		const { data, error } = await supabase
			.from(table)
			.select(columns)
			.eq('campaign_id', campaignId)
			.or(filter)
			.limit(limit)
			.abortSignal(signal);
		if (error) throw error;
		return data;
	}
	const [names, descriptions, titles, narratives] = await Promise.all([
		matches('entities', 'name', 10),
		matches('entities', 'description', 8),
		matches('sessions', 'title', 5),
		matches('sessions', 'narrative', 5),
	]);
	const rows = new Map();
	for (const row of [...titles, ...narratives]) {
		const summary = row.attributes?.Summary || row.attributes?.summary;
		rows.set(row.id, {
			id: row.id,
			name: row.title,
			type: 'session',
			description: (typeof summary === 'string' && summary) || row.narrative?.slice(0, 150) || '',
		});
	}
	for (const row of [...names, ...descriptions]) if (!rows.has(row.id)) rows.set(row.id, row);
	return [...rows.values()];
}
