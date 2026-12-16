import { useState } from 'react';
import { Plus, Pencil, Trash2, Braces, Hash, Type, ToggleLeft, List, Table2 } from 'lucide-react';
import ConsoleDialog from './ConsoleDialog';
import AttributeValueInput from './inputs/AttributeValueInput';
import { ADMIN_SECTION_CLASS, ADMIN_HEADER_CLASS, ADMIN_INPUT_CLASS } from './AdminFormStyles';

const formats = {
	string: ['Text', Type, 'A name, note or short description.', ''],
	number: ['Number', Hash, 'A numeric value, such as weight or cost.', ''],
	boolean: ['Toggle', ToggleLeft, 'A true or false setting.', 'false'],
	list: ['List', List, 'Press Enter after each item.', '[]'],
	map: ['Map', Table2, 'Pairs of names and values, such as skill bonuses.', '{}'],
	json: ['JSON', Braces, 'Structured data for advanced fields.', ''],
};
function inferType(value) {
	if (Array.isArray(value)) return value.every((v) => ['number', 'string'].includes(typeof v)) ? 'list' : 'json';
	if (value && typeof value === 'object')
		return Object.values(value).every((v) => ['number', 'string'].includes(typeof v)) ? 'map' : 'json';
	if (typeof value === 'number') return 'number';
	if (typeof value === 'boolean' || value === 'true' || value === 'false') return 'boolean';
	return 'string';
}
const normalize = (name) => name.trim().toLowerCase();
function describe(row) {
	if (row.type === 'boolean') return String(row.value) === 'true' ? 'Yes' : 'No';
	try {
		if (row.type === 'list') return JSON.parse(row.value).join(' · ');
		if (row.type === 'map')
			return Object.entries(JSON.parse(row.value))
				.map(([k, v]) => k + ' ' + v)
				.join(' · ');
	} catch {
		return String(row.value);
	}
	return String(row.value ?? '');
}
function AttributeDialog({ initial, rows, entries, index, strategy, close, apply }) {
	const [name, setName] = useState(initial?.key ?? '');
	const [type, setType] = useState(initial?.type ?? 'string');
	const [values, setValues] = useState(initial ? { [initial.type]: initial.value } : {});
	const [error, setError] = useState('');
	const value = values[type] ?? formats[type][3];
	const reserved = new Set([
		...strategy.defaultAttributes.map((a) => normalize(a.key)),
		...rows.filter((_, i) => i !== index).map((a) => normalize(a.key)),
	]);
	const suggestions = new Map();
	for (const entry of entries) {
		for (const [key, v] of Object.entries(entry.attributes || {})) {
			if (!reserved.has(normalize(key)) && normalize(key).includes(normalize(name)) && !suggestions.has(key))
				suggestions.set(key, inferType(v));
			if (suggestions.size === 5) break;
		}
		if (suggestions.size === 5) break;
	}
	function change(next) {
		setValues({ ...values, [type]: next });
		setError('');
	}
	function submit() {
		const key = name.trim();
		if (!key) return setError('Enter an attribute name.');
		if (reserved.has(normalize(key)) && key !== initial?.key)
			return setError('This name is already in use. Choose another or edit the existing field.');
		if (type === 'number' && (!String(value).trim() || !Number.isFinite(Number(value))))
			return setError('Enter a number.');
		if (type === 'json') {
			try {
				JSON.parse(value);
			} catch {
				return setError('Check the JSON syntax before continuing.');
			}
		}
		apply({ key, type, value });
	}
	return (
		<ConsoleDialog
			title={initial ? 'Edit attribute' : 'Add attribute'}
			close={close}
			actions={
				<button type='button' className='dm-save' onClick={submit}>
					{initial ? 'Apply changes' : 'Add attribute'}
				</button>
			}>
			<label className='dm-field'>
				Name
				<input
					className={ADMIN_INPUT_CLASS}
					value={name}
					placeholder='e.g. Languages'
					onChange={(e) => {
						setName(e.target.value);
						setError('');
					}}
				/>
			</label>
			{!initial && suggestions.size > 0 && (
				<div className='dm-suggestions'>
					<span>Used on other entries</span>
					{Array.from(suggestions, ([key, kind]) => (
						<button
							type='button'
							key={key}
							onClick={() => {
								setName(key);
								setType(kind);
								setError('');
							}}>
							{key}
						</button>
					))}
				</div>
			)}
			<fieldset>
				<legend className='dm-caption'>Value type</legend>
				<div className='dm-formats'>
					{Object.entries(formats).map(([key, [label, Icon]]) => (
						<button
							type='button'
							aria-pressed={type === key}
							key={key}
							onClick={() => {
								setType(key);
								setError('');
							}}>
							<Icon size={16} />
							{label}
						</button>
					))}
				</div>
			</fieldset>
			<div>
				<div className='flex items-center justify-between mb-2'>
					<span className='dm-caption'>Value</span>
					{type === 'json' && (
						<button
							type='button'
							className='text-xs text-primary'
							onClick={() => {
								try {
									change(JSON.stringify(JSON.parse(value), null, 2));
								} catch {
									setError('Invalid JSON.');
								}
							}}>
							Format JSON
						</button>
					)}
				</div>
				<AttributeValueInput key={type} type={type} value={value} onChange={change} placeholder='Enter a value' />
				<p className='mt-2 text-xs text-muted-foreground'>{formats[type][2]}</p>
			</div>
			{error && (
				<p role='alert' className='text-destructive text-sm'>
					{error}
				</p>
			)}
		</ConsoleDialog>
	);
}
export default function CustomAttributes({ rows, fields, entries, strategy, append, update, remove }) {
	const [index, setIndex] = useState(null);
	const close = () => setIndex(null);
	return (
		<section className={ADMIN_SECTION_CLASS}>
			<div className={ADMIN_HEADER_CLASS}>
				<h2>
					Custom attributes <small>{rows.length}</small>
				</h2>
				<button type='button' className='dm-secondary' onClick={() => setIndex(-1)}>
					<Plus size={16} />
					Add attribute
				</button>
			</div>
			<div className='dm-records'>
				{!rows.length && (
					<p className='p-4 text-sm text-muted-foreground'>
						Add extra details with text, numbers, lists or structured values.
					</p>
				)}
				{rows.map((row, i) => {
					const [label, Icon] = formats[row.type] || formats.string;
					return (
						<div key={fields[i]?.id ?? i} className='dm-record'>
							<button
								className='dm-record-body'
								type='button'
								onClick={() => setIndex(i)}
								aria-label={'Edit ' + row.key}>
								<span className='dm-token'>
									<Icon size={17} />
								</span>
								<span className='min-w-0 flex-1'>
									<strong>{row.key}</strong>
									<span className='line-clamp-2'>{describe(row) || 'Empty'}</span>
								</span>
								<span className='dm-kind'>{label}</span>
								<Pencil size={15} />
							</button>
							<button
								type='button'
								title={'Remove ' + row.key}
								className='dm-tool dm-remove'
								onClick={() => {
									if (confirm('Remove ' + row.key + ' from this entry?')) remove(i);
								}}>
								<Trash2 size={16} />
							</button>
						</div>
					);
				})}
			</div>
			{index !== null && (
				<AttributeDialog
					initial={rows[index]}
					index={index}
					rows={rows}
					entries={entries}
					strategy={strategy}
					close={close}
					apply={(row) => {
						if (index < 0) append(row, { shouldFocus: false });
						else update(index, row);
						close();
					}}
				/>
			)}
		</section>
	);
}
