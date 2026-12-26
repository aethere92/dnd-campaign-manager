// Vite-only drafts. The terrain stays outside public/ and production builds.
const files = import.meta.env.DEV
	? import.meta.glob('/future_work/*/*/atlas*.preview.json', { eager: true, import: 'default' })
	: {};
const drafts = Object.entries(files).map(([file, row]) => ({
	...row,
	key: row.replaceLocal ? row.key : 'preview-' + row.key,
	id: 'local-atlas:' + row.campaign_id + ':' + row.key,
	local: true,
	title: row.title + ' (local)',
	path:
		row.config.path ??
		new URL(import.meta.env.BASE_URL + file.slice(1, file.lastIndexOf('/') + 1) + 'tiles', window.location.origin).href,
}));

export function withLocalMaps(campaignId, maps) {
	const merged = new Map(maps.map((m) => [m.key, m]));
	for (const { id, key, title, local, campaign_id, replaceLocal } of drafts)
		if (campaign_id === campaignId) merged.set(key, { id, key, title, local, replaceLocal });
	return [...merged.values()];
}

export function localMap(campaignId, keyOrId) {
	const draft = drafts.find((d) => d.campaign_id === campaignId && (d.key === keyOrId || d.id === keyOrId));
	if (!draft) return null;
	const saved = JSON.parse(localStorage.getItem(draft.id) || 'null');
	return {
		...draft,
		config: { ...draft.config, ...saved?.config, path: draft.path },
		data:
			saved?.data && draft.data.annotations?.navigation && !saved.data.annotations?.navigation
				? { ...saved.data, annotations: { ...saved.data.annotations, navigation: draft.data.annotations.navigation } }
				: (saved?.data ?? draft.data),
		updated_at: saved?.updated_at ?? null,
	};
}

export async function saveLocalMap(id, changes, revision) {
	const draft = drafts.find((d) => d.id === id);
	if (!draft) throw new Error('Local map is unavailable.');
	const current = localMap(draft.campaign_id, id);
	if (revision !== current.updated_at) throw new Error('Local map changed. Reopen it before saving.');
	const updated_at = new Date().toISOString();
	localStorage.setItem(id, JSON.stringify({ data: current.data, config: current.config, ...changes, updated_at }));
	await backup(draft).catch((error) => {
		console.warn(error);
		backedUp.delete(id);
	});
	return updated_at;
}

const backedUp = new Map();
export function hasLocalBackup(id, revision) {
	return backedUp.get(id) === revision;
}
async function backup(draft) {
	const saved = localMap(draft.campaign_id, draft.id);
	if (!saved.updated_at) return;
	const config = { ...saved.config };
	if (!draft.replaceLocal) delete config.path;
	const response = await fetch('/__atlas-backup', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify(
			{
				campaign_id: draft.campaign_id,
				key: draft.key.replace(/^preview-/, ''),
				title: draft.title.replace(/ \(local\)$/, ''),
				config,
				data: saved.data,
				updated_at: saved.updated_at,
			},
			null,
			2
		),
	});
	if (!response.ok) throw Error('Disk backup unavailable');
	backedUp.set(draft.id, saved.updated_at);
}
if (import.meta.env.DEV) for (const draft of drafts) backup(draft).catch(console.warn);
