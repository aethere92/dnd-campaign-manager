import test from 'node:test';
import assert from 'node:assert/strict';
import { entityPayload, formAttributes } from '../src/features/admin/api/entityPayload.js';

test('partial edits leave existing attributes alone, explicit clearing works', () => {
	assert.deepEqual(entityPayload('map', { name: 'Coast' }), { title: 'Coast' });
	assert.deepEqual(entityPayload('npc', { attributesList: [] }), { attributes: {} });
});
test('map edits preserve extensions and never reset drawings', () => {
	const data = {
		name: 'Ice Sea',
		config: { theme: 'snow', sizes: { tile: 512 } },
		attributes: { key: 'ice', maxZoom: 0 },
	};
	const row = entityPayload('map', data);
	assert.equal(row.config.sizes.maxZoom, 0);
	assert.equal(row.config.sizes.tile, 512);
	assert.equal(row.config.theme, 'snow');
	assert.ok(!('data' in row));
	assert.deepEqual(entityPayload('map', data, true).data.paths, []);
});
test('editor round-trips typed attributes', () => {
	const attributesList = [
		{ name: 'a', value: false },
		{ name: 'b', value: 0 },
		{ name: 'c', value: [1] },
	];
	assert.deepEqual(
		formAttributes({ attributes: { a: 'false', b: 0, c: '[1]' }, customAttributes: [], attributesList }),
		attributesList
	);
});
test('invalid input cannot silently overwrite values', () => {
	for (const item of [
		{ type: 'number', value: 'oops' },
		{ type: 'json', value: '{' },
		{ type: 'list', value: '{}' },
		{ type: 'map', value: '[]' },
		{ key: ' name ', value: 'duplicate' },
	]) {
		assert.throws(() => formAttributes({ attributes: { name: 'Mara' }, customAttributes: [{ key: 'test', ...item }] }));
	}
});

import { previewChanges, applyReviewed } from '../src/features/admin/api/bulkReplace.js';
const rows = [1, 2].map((record_id) => ({
	table_name: 'sessions',
	record_id,
	field_name: 'title',
	current_value: 'A.B axb',
}));
test('bulk replacement treats both inputs literally and skips unchanged text', () => {
	assert.equal(previewChanges(rows, 'A.B', '$&')[0].proposal, '$& axb');
	assert.deepEqual(previewChanges(rows, 'A.B', 'A.B'), []);
});
test('a stale preview stops before any write', async () => {
	const changes = previewChanges(rows, 'A.B', 'new');
	let writes = 0;
	await assert.rejects(
		applyReviewed(changes, changes.slice(0, 1), () => writes++),
		/out of date/
	);
	assert.equal(writes, 0);
});
test('bulk edits count confirmed writes and stop on error', async () => {
	const changes = previewChanges(rows, 'A.B', 'new');
	assert.equal(await applyReviewed(changes.slice(0, 1), changes, () => true), 1);
	await assert.rejects(
		applyReviewed(changes, changes, ({ id }) => {
			if (id === 2) throw new Error('denied');
		}),
		/Confirmed 1 of 2.*denied/
	);
});

import { QueryClient } from '@tanstack/react-query';
import { invalidateEntityData } from '../src/features/admin/api/invalidateEntityData.js';
test('inactive tooltip and dashboard caches expire after a save, storage stays fresh', async () => {
	const client = new QueryClient();
	for (const key of ['tooltip', 'dashboard_redesign', 'storage-listing']) client.setQueryData([key, 'id'], 'old');
	await invalidateEntityData(client);
	for (const key of ['tooltip', 'dashboard_redesign', 'storage-listing'])
		assert.equal(client.getQueryState([key, 'id']).isInvalidated, key !== 'storage-listing');
	client.clear();
});

import { normalizeMapData, serializeMapData } from '../src/features/atlas/utils/atlasMapper.js';
test('atlas round trip preserves layer names, area groups, precision and custom fields', () => {
	const original = {
		extra: 1,
		annotations: { sites: { name: 'Holy sites', items: [] } },
		areas: { towns: { name: 'Towns', items: [{ id: 'a', points: [[1.123456, 2]] }] } },
	};
	const saved = serializeMapData(normalizeMapData(original), original);
	assert.equal(saved.extra, 1);
	assert.deepEqual(saved.annotations, original.annotations);
	assert.equal(saved.areas.towns.items[0].points[0].coordinates[0], 1.123456);
	assert.equal(saved.areas.towns.items[0].id, 'a');
	assert.ok(!('_group' in saved.areas.towns.items[0]));
});

import { sessionNumber, sessionName, sessionLabel } from '../src/domain/entity/utils/sessionTitle.js';
test('numbering follows the campaign title, including session zero', () => {
	const attributes = { session_number: '1' };
	assert.equal(sessionNumber({ title: '00 - Introduction', attributes }), 0);
	assert.equal(sessionNumber({ title: '01 - Beneath', attributes }), 1);
	assert.equal(sessionNumber({ title: 'Untitled', attributes }), 1);
	assert.equal(sessionLabel('05 \u2013 The Soul Forge', 6), '05');
	assert.equal(sessionName('05 \u2014 The Soul Forge'), 'The Soul Forge');
	assert.equal(sessionNumber({}), null);
});

import { compileNames, linkMentions } from '../src/features/smart-text/mentions.js';
import { scanForMentions } from '../src/features/admin/utils/narrativeScanner.js';

test('reader and editor recognise accented names and favour complete names', () => {
	const map = new Map(
		['Voss', 'Gerard Voss', '\u0218tefan', 'Mara'].map((name, id) => [id, { name, id, type: 'npc' }])
	);
	const tokens = compileNames([...map.values()].map(({ name, id }) => ({ term: name, entityId: id })));
	const text = 'Gerard Voss, \u0219tefan, Mara\u0219 and Voss.';
	assert.deepEqual(
		scanForMentions(text, tokens, map).map((m) => m.entityId),
		[1, 2, 0]
	);
	assert.equal(
		linkMentions(text, tokens, map),
		'[Gerard Voss](#entity/1/npc), [\u0219tefan](#entity/2/npc), Mara\u0219 and [Voss](#entity/0/npc).'
	);
});
test('existing links and code survive automatic linking', () => {
	const tokens = compileNames([{ term: 'Mara', entityId: 'm' }]);
	const text = '[Mara](https://example.org/Mara_(bard)) and \x60Mara\x60';
	assert.equal(linkMentions(text, tokens, new Map([['m', { id: 'm', type: 'character' }]])), text);
});

import { tileSource, mapImageUrl, markerDestination } from '../src/features/atlas/utils/mapSource.js';

test('world maps share bounds, handle zero zoom, and reject incomplete sizes', () => {
	const sizes = { imageHeight: 400, imageWidth: 800, maxZoom: 0 };
	assert.deepEqual(tileSource({ path: 'https://example.com/tiles/', sizes }), {
		url: 'https://example.com/tiles/{z}/{x}_{y}.png',
		bounds: [
			[-400, 0],
			[0, 800],
		],
		maxZoom: 0,
	});
	assert.deepEqual(tileSource({ path: 'local', sizes: { ...sizes, maxZoom: 2 } }).bounds, [
		[-100, 0],
		[0, 200],
	]);
	assert.equal(tileSource({ sizes }), null);
	assert.equal(tileSource({ path: 'a', sizes: {} }), null);
});
test('tactical map and overlay paths get exactly one app prefix', () => {
	for (const value of ['map.webp', '/map.webp', '/app/map.webp'])
		assert.equal(mapImageUrl(value, '/app/'), '/app/map.webp');
	assert.equal(mapImageUrl('https://example.com/a', '/app/'), 'https://example.com/a');
});
test('map destinations keep zero coordinates and ignore invalid targets', () => {
	assert.equal(markerDestination('/atlas', { targetLat: 0, targetLng: 0, targetZoom: 0 }), '/atlas?lat=0&lng=0&z=0');
	assert.equal(markerDestination('/atlas', { targetLat: '', targetLng: 'bad' }), '/atlas');
});

import { buildMapLayers } from '../src/features/atlas/utils/mapLayers.js';
test('reader controls distinguish repeated names and respect individual layer settings', () => {
	const raw = {
		annotations: {
			towns: {
				name: 'Towns',
				items: [
					{ id: 'a', label: 'Inn' },
					{ id: 'b', label: 'Inn', visibleOnLoad: false },
				],
			},
		},
		areas: [
			{ id: 'a', name: 'Hall', points: [[1, 2]] },
			{ id: 'b', name: 'Hall' },
		],
		paths: [
			{ id: 'a', name: 'Road' },
			{ id: 'b', name: 'Road' },
		],
	};
	for (const embedded of [false, true]) {
		const { defaults, sidebarGroups, areas, markers, sessions } = buildMapLayers(raw, embedded);
		assert.equal(new Set(sidebarGroups.flatMap((group) => group.items.map((item) => item.id))).size, 6);
		assert.equal(defaults[markers[0].id], true);
		assert.equal(defaults[markers[1].id], false);
		assert.deepEqual(areas[0].position, [1, 2]);
		assert.equal(defaults[sessions[0].id], embedded);
	}
});

test('legacy region coordinates survive edits without a stale second geometry', () => {
	const original = {
		areas: [
			{
				id: 'old',
				positions: [
					[0, 1],
					[2, 3],
					[4, 5],
				],
				points: [],
			},
		],
	};
	const state = normalizeMapData(original);
	assert.deepEqual(
		state.areas[0].points.map((p) => p.coordinates),
		original.areas[0].positions
	);
	state.areas[0].points[0].coordinates = [8, 9];
	const saved = serializeMapData(state, original);
	assert.ok(!('positions' in saved.areas.regions.items[0]));
	assert.deepEqual(normalizeMapData(saved).areas[0].points[0].coordinates, [8, 9]);
});
