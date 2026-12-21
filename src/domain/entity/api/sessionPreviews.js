import { supabase } from '@/shared/api/supabaseClient';

function synopsis({ attributes }) {
	return [attributes?.synopsis, attributes?.Summary, attributes?.summary].find(
		(text) => typeof text === 'string' && text.trim()
	);
}

// Older sessions have no synopsis. Fetch only those narratives, in one request.
export async function sessionPreviews(campaignId, rows, signal) {
	const unique = [...new Map(rows.map((row) => [row.id, row])).values()];
	const missing = unique.filter((row) => !synopsis(row)).map((row) => row.id);
	const excerpts = new Map();
	if (missing.length) {
		const request = supabase.from('sessions').select('id,narrative').eq('campaign_id', campaignId).in('id', missing);
		const { data, error } = await (signal ? request.abortSignal(signal) : request);
		if (error) throw error;
		for (const row of data) excerpts.set(row.id, row.narrative?.slice(0, 400));
	}
	return unique.map((row) => ({
		id: row.id,
		type: 'session',
		name: row.title,
		attributes: row.attributes ?? {},
		created_at: row.created_at,
		description: synopsis(row) || excerpts.get(row.id) || '',
	}));
}
