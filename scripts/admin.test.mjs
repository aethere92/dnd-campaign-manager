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
