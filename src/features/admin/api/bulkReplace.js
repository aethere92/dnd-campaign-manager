import { escapeRegex } from '../../../shared/utils/textUtils.js';

export function previewChanges(rows, find, replacement) {
	const pattern = new RegExp(escapeRegex(find.trim()), 'gi');
	return rows
		.map(({ table_name: table, record_id: id, field_name: field, context, current_value: original }) => ({
			table,
			id,
			field,
			context,
			original,
			proposal: original.replace(pattern, () => replacement),
		}))
		.filter((change) => change.original !== change.proposal);
}

function key({ table, id, field }) {
	return JSON.stringify([table, id, field]);
}

// Re-scan before the first write. Never apply newly discovered matches.
export async function applyReviewed(reviewed, current, write) {
	const live = new Map(current.map((change) => [key(change), change]));
	for (const change of reviewed) {
		const match = live.get(key(change));
		if (!match || match.original !== change.original || match.proposal !== change.proposal)
			throw new Error('The preview is out of date. Scan again to review the latest text.');
		live.delete(key(change));
	}
	let count = 0;
	for (const change of reviewed) {
		try {
			await write(change);
			count++;
		} catch (error) {
			throw new Error(
				'Confirmed ' +
					count +
					' of ' +
					reviewed.length +
					' changes. Stopped at ' +
					(change.context || change.table) +
					' (' +
					change.field +
					'). ' +
					error.message +
					' Scan again before retrying.'
			);
		}
	}
	return count;
}
