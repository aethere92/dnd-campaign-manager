import { getStrategy } from '../config/adminStrategies.js';

function numberValue(key, value) {
	if (value == null || String(value).trim() === '' || !Number.isFinite(Number(value)))
		throw new Error('Enter a number for ' + key + '.');
	return Number(value);
}

function typedValue({ key, value, type }) {
	if (type === 'number') return numberValue(key, value);
	if (type === 'boolean') return String(value) === 'true';
	if (!['json', 'list', 'map'].includes(type)) return value;
	let parsed;
	try {
		parsed = typeof value === 'string' ? JSON.parse(value) : value;
	} catch {
		throw new Error('Invalid JSON in ' + key + '.');
	}
	if (type === 'list' && !Array.isArray(parsed)) throw new Error(key + ' must be a list.');
	if (type === 'map' && (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)))
		throw new Error(key + ' must be an object.');
	return parsed;
}

export function formAttributes({ attributes, customAttributes, attributesList = [] }) {
	const original = new Map(attributesList.map(({ name, value }) => [name, value]));
	const entries = new Map();
	for (const [key, value] of Object.entries(attributes)) {
		if (value == null || (typeof value === 'string' && !value.trim())) continue;
		const old = original.get(key);
		const type = old != null && typeof old === 'object' ? 'json' : typeof old;
		entries.set(key, typedValue({ key, value, type }));
	}
	for (const item of customAttributes) {
		const key = item.key?.trim();
		if (!key) {
			if (String(item.value ?? '').trim()) throw new Error('Give each custom attribute a name.');
			continue;
		}
		if (entries.has(key)) throw new Error('Duplicate attribute ' + key + '.');
		entries.set(key, typedValue({ ...item, key }));
	}
	return Array.from(entries, ([name, value]) => ({ name, value }));
}

export function entityPayload(type, data, creating = false) {
	const strategy = getStrategy(type);
	const row = {};
	if (creating && type !== 'campaign' && data.campaign_id) row.campaign_id = data.campaign_id;
	if (creating && strategy.primaryTable === 'entities') row.type = type;
	for (const [field, column] of Object.entries(strategy.colMapping)) {
		if (column && data[field] !== undefined) row[column] = data[field];
	}
	if (!creating && data.attributesList == null && data.attributes == null) return row;
	const attrs = data.attributesList
		? Object.fromEntries(data.attributesList.map(({ name, value }) => [name, value]))
		: (data.attributes ?? {});
	if (type === 'campaign' && attrs.campaign_id !== undefined) {
		row.campaign_id = numberValue('Campaign ID', attrs.campaign_id);
		if (!Number.isInteger(row.campaign_id)) throw new Error('Campaign ID must be an integer.');
	}
	if (type !== 'map') {
		row[strategy.jsonField || 'attributes'] = attrs;
		return row;
	}
	const previous = data.config ?? {};
	const { key, path, parentId, fileExtension, imageWidth, imageHeight, maxZoom, ...custom } = attrs;
	if (key || creating) row.key = key || (data.name || '').toLowerCase().replace(/\s+/g, '_');
	row.config = {
		...previous,
		...custom,
		path,
		parentId: parentId || null,
		fileExtension: fileExtension || 'webp',
		mapId: row.key ?? previous.mapId,
		sizes: {
			...previous.sizes,
			maxZoom: numberValue('Maximum zoom', maxZoom ?? 4),
			imageWidth: numberValue('Width', imageWidth ?? 0),
			imageHeight: numberValue('Height', imageHeight ?? 0),
		},
	};
	if (creating) row.data = { areas: {}, paths: [], overlays: [], annotations: {} };
	return row;
}
