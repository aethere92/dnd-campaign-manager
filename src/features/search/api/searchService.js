import { sessionPreviews } from '@/domain/entity/api/sessionPreviews';
import { supabase } from '@/shared/api/supabaseClient';
import { tokenize } from '@/features/search/utils/queryParser';

// Keep independent result budgets so mentions never crowd out direct name hits.
export async function globalSearch(campaignId, query, signal) {
	const words = tokenize(query);
	const terms = [...new Set(words.length ? words : (query.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []))];
	if (!terms.length) return [];
	async function matches(table, field, limit) {
		const columns = table === 'sessions' ? 'id,title,attributes' : 'id,name,type,description';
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
	const previews = await sessionPreviews(campaignId, [...titles, ...narratives], signal);
	const rows = new Map(previews.map(({ id, name, type, description }) => [id, { id, name, type, description }]));
	for (const row of [...names, ...descriptions]) if (!rows.has(row.id)) rows.set(row.id, row);
	return [...rows.values()];
}
