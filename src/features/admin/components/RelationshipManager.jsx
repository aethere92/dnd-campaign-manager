import { useRefreshEntities } from '../hooks/useRefreshEntities';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
	ArrowRightLeft,
	ArrowRight,
	EyeOff,
	Shield,
	MapPin,
	Flag,
	User,
	Users,
	BookOpen,
	Gem,
	Calendar,
	Link2,
	Plus,
	Eye,
	Trash2,
	X,
	Search,
	Swords,
} from 'lucide-react';
import EntitySearch from './EntitySearch';
import { fetchRelationships, addRelationship, deleteRelationship, updateRelationship } from '../api/adminService';
import { RELATIONSHIP_TYPES } from '../config/relationshipTypes';
import { ADMIN_SECTION_CLASS, ADMIN_HEADER_CLASS, ADMIN_INPUT_CLASS } from './AdminFormStyles';

const groups = {
	character: ['Characters', Users],
	npc: ['NPCs', User],
	faction: ['Factions', Shield],
	location: ['Locations', MapPin],
	quest: ['Quests', Flag],
	item: ['Items', Gem],
	session: ['Sessions', BookOpen],
	event: ['Events', Calendar],
	encounter: ['Encounters', Swords],
	narrative_arc: ['Narrative arcs', BookOpen],
	other: ['Other entries', Link2],
};
const readable = (type) => (type || 'Generic').replaceAll('_', ' ');

function RelationshipType({ value, onChange, disabled, label }) {
	return (
		<select
			aria-label={label}
			title={label}
			className={ADMIN_INPUT_CLASS}
			value={value}
			disabled={disabled}
			onChange={(e) => onChange(e.target.value)}>
			{Array.from(new Set(['Generic', ...RELATIONSHIP_TYPES, value].filter(Boolean))).map((t) => (
				<option key={t} value={t}>
					{readable(t)}
				</option>
			))}
		</select>
	);
}

function AddLinks({ entityId, refresh }) {
	const [targets, setTargets] = useState([]);
	const [type, setType] = useState('Generic');
	const [both, setBoth] = useState(false);
	const [hidden, setHidden] = useState(false);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState('');
	const [notice, setNotice] = useState('');
	function select(item) {
		setNotice('');
		if (String(item.id) === String(entityId)) return setError('Choose a different entry.');
		if (targets.some((t) => t.id === item.id)) return setError('That entry is already selected.');
		setTargets([...targets, item]);
		setError('');
	}
	async function save() {
		if (busy || !targets.length) return;
		setBusy(true);
		setError('');
		setNotice('');
		try {
			const results = await Promise.allSettled(
				targets.map((t) =>
					addRelationship({
						from_entity_id: entityId,
						to_entity_id: t.id,
						relationship_type: type,
						is_bidirectional: both,
						is_hidden: hidden,
					})
				)
			);
			const failed = targets.filter((_, i) => results[i].status === 'rejected');
			setTargets(failed);
			if (failed.length)
				setError(
					'Could not save ' +
						failed.length +
						' link(s). ' +
						(results.find((r) => r.status === 'rejected').reason?.message || 'Please retry.')
				);
			const count = targets.length - failed.length;
			if (count) setNotice(count === 1 ? 'Link added' : count + ' links added');
		} finally {
			setBusy(false);
			refresh();
		}
	}
	return (
		<div
			className='dm-link-add'
			onKeyDown={(e) => {
				if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
					e.preventDefault();
					save();
				}
			}}>
			<div className='dm-link-fields'>
				<EntitySearch disabled={busy} onSelect={select} keepFocus />
				<RelationshipType label='Relationship for new links' value={type} onChange={setType} disabled={busy} />
			</div>
			{targets.length > 0 && (
				<div className='dm-suggestions'>
					{targets.map((t) => (
						<button
							type='button'
							key={t.id}
							title={'Remove ' + t.name + ' from selection'}
							disabled={busy}
							onClick={() => setTargets(targets.filter((v) => v.id !== t.id))}>
							{t.name}
							<X size={14} />
						</button>
					))}
				</div>
			)}
			<div className='dm-link-settings'>
				<label>
					<input disabled={busy} type='checkbox' checked={both} onChange={(e) => setBoth(e.target.checked)} />
					Two-way
				</label>
				<label>
					<input disabled={busy} type='checkbox' checked={hidden} onChange={(e) => setHidden(e.target.checked)} />
					Hidden
				</label>
				<button
					type='button'
					className='dm-save'
					disabled={busy || !targets.length}
					onClick={save}
					title='Add selected links (Ctrl or Cmd + Enter)'>
					<Plus size={16} />
					{busy ? 'Adding...' : targets.length > 1 ? 'Add ' + targets.length + ' links' : 'Add link'}
				</button>
			</div>
			{error && (
				<p role='alert' className='text-destructive text-sm'>
					{error}
				</p>
			)}
			<span role='status' className='text-xs text-muted-foreground'>
				{notice || (targets.length ? 'Keep searching to add more, or press Ctrl / Cmd + Enter to save.' : '')}
			</span>
		</div>
	);
}

function LinkRow({ link, refresh, remove }) {
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState('');
	const name = link.target?.name || 'Unknown entry';
	const Direction = link.is_bidirectional ? ArrowRightLeft : ArrowRight;
	const Visibility = link.is_hidden ? EyeOff : Eye;
	async function change(patch) {
		setBusy(true);
		setError('');
		try {
			await updateRelationship(link.id, patch);
			await refresh();
		} catch (e) {
			setError(e.message);
		} finally {
			setBusy(false);
		}
	}
	return (
		<div className='dm-record dm-link-row'>
			<strong>{name}</strong>
			<RelationshipType
				label={'Relationship to ' + name}
				value={link.relationship_type || 'Generic'}
				disabled={busy}
				onChange={(relationship_type) => change({ relationship_type })}
			/>
			<div className='dm-link-tools'>
				<button
					type='button'
					className='dm-tool'
					aria-pressed={!!link.is_bidirectional}
					title={link.is_bidirectional ? 'Two-way. Make one-way' : 'One-way. Make two-way'}
					disabled={busy}
					onClick={() => change({ is_bidirectional: !link.is_bidirectional })}>
					<Direction size={17} />
				</button>
				<button
					type='button'
					className='dm-tool'
					aria-pressed={!!link.is_hidden}
					title={link.is_hidden ? 'Hidden. Show link' : 'Visible. Hide link'}
					disabled={busy}
					onClick={() => change({ is_hidden: !link.is_hidden })}>
					<Visibility size={17} />
				</button>
				<button
					type='button'
					className='dm-tool dm-remove'
					title={'Remove link to ' + name}
					disabled={busy}
					onClick={() => remove(link)}>
					<Trash2 size={16} />
				</button>
			</div>
			{error && (
				<p role='alert' className='text-destructive text-xs col-span-full'>
					{error}
				</p>
			)}
		</div>
	);
}
export default function RelationshipManager({ entityId }) {
	const refetch = useRefreshEntities();
	const {
		data: links = [],
		isLoading,
		isError,
	} = useQuery({
		queryKey: ['admin-relationships', entityId],
		queryFn: () => fetchRelationships(entityId),
		enabled: !!entityId,
	});
	const [term, setTerm] = useState('');
	const grouped = {};
	for (const link of links) {
		const type = link.target?.type?.toLowerCase();
		const group = Object.hasOwn(groups, type) ? type : 'other';
		if (
			![link.target?.name, readable(link.relationship_type), groups[group][0]].some((v) =>
				v?.toLowerCase().includes(term.trim().toLowerCase())
			)
		)
			continue;
		(grouped[group] ??= []).push(link);
	}
	async function remove(link) {
		if (!confirm('Remove the link to ' + (link.target?.name || 'this entry') + '?')) return;
		try {
			await deleteRelationship(link.id);
			refetch();
		} catch (e) {
			alert(e.message);
		}
	}
	return (
		<section className={ADMIN_SECTION_CLASS}>
			<div className={ADMIN_HEADER_CLASS}>
				<h2>
					Links <small>{links.length}</small>
				</h2>
				<span className='text-xs font-normal text-muted-foreground'>Links save immediately</span>
			</div>
			<AddLinks entityId={entityId} refresh={refetch} />
			{links.length > 0 && (
				<label className='dm-filter'>
					<Search size={16} />
					<input
						aria-label='Filter links'
						type='search'
						value={term}
						onChange={(e) => setTerm(e.target.value)}
						placeholder='Find by name, category or relationship'
					/>
				</label>
			)}
			{!Object.keys(grouped).length && (
				<p className='dm-records text-sm p-4 text-muted-foreground'>
					{isLoading
						? 'Loading links…'
						: isError
							? 'Could not load links.'
							: links.length
								? 'No matching links.'
								: 'No links yet. Connect this entry to another part of the campaign.'}
				</p>
			)}
			{Object.entries(groups).map(
				([key, [label, Icon]]) =>
					grouped[key] && (
						<section key={key} className='dm-group'>
							<h3>
								<Icon size={17} />
								{label}
								<small>{grouped[key].length}</small>
							</h3>
							<div className='dm-records'>
								{grouped[key].map((link) => (
									<LinkRow key={link.id} link={link} refresh={refetch} remove={remove} />
								))}
							</div>
						</section>
					)
			)}
		</section>
	);
}
