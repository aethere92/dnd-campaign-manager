import SmartColorPicker from '../../components/SmartColorPicker';
import { useState } from 'react';
import { useCampaignIndex } from '@/features/smart-text/hooks/useEntityIndex';
import { useAtlasEditor } from '../AtlasEditorContext';
import { ADMIN_INPUT_CLASS } from '../../components/AdminFormStyles';

const btn =
	'rounded-md border border-border bg-muted/40 py-2 px-2 text-xs font-medium hover:bg-primary/10 hover:text-primary disabled:opacity-40';
function Search({ list, choose, selected = [] }) {
	const [term, set] = useState('');
	const matches = list.filter((e) => e.name.toLowerCase().includes(term.trim().toLowerCase()));
	return (
		<div className='space-y-2'>
			<input
				className={ADMIN_INPUT_CLASS}
				placeholder='Find campaign entry'
				value={term}
				onChange={(e) => set(e.target.value)}
			/>
			<div className='max-h-72 overflow-auto custom-scrollbar'>
				{matches.slice(0, 40).map((e) => (
					<button
						type='button'
						className='flex items-center justify-between w-full p-2 text-left text-[13px] hover:bg-muted'
						key={e.id}
						onClick={() => choose(e)}>
						<span>
							{selected.includes(e.id) ? '\u2713 ' : ''}
							{e.name}
						</span>
						<small className='text-muted-foreground'>{e.type}</small>
					</button>
				))}
				{!matches.length && <p>No matching entries</p>}
				{matches.length > 40 && <small>Type to narrow {matches.length} results.</small>}
			</div>
		</div>
	);
}
export function EntryPicker({ data, onChange }) {
	const { index } = useCampaignIndex(true);
	const [open, set] = useState(false);
	const entity =
		data.entityId === undefined
			? index.list.find((e) => e.name.toLowerCase() === data.label?.toLowerCase())
			: index.map.get(data.entityId);
	return (
		<div className='space-y-2 text-[13px] border-t border-border pt-3'>
			<div className='font-medium text-muted-foreground'>Linked entry</div>
			<div>
				{entity?.name ?? (data.entityId ? 'Unavailable entry' : 'No match')}{' '}
				{data.entityId === undefined ? ' (by name)' : ''}
			</div>
			<button type='button' className={btn} onClick={() => set(!open)}>
				{open ? 'Cancel' : 'Choose entry'}
			</button>
			{data.entityId !== null && (
				<button type='button' className={btn} onClick={() => onChange('entityId', null)}>
					Unlink
				</button>
			)}
			{open && (
				<Search
					list={index.list}
					choose={(e) => {
						onChange('entityId', e.id);
						set(false);
					}}
				/>
			)}
		</div>
	);
}
export function PinTools() {
	const { state, actions } = useAtlasEditor();
	const { queue, bulk, markers } = state;
	const [color, setColor] = useState('#d97706');
	const linked = state.activeTool === 'linked';
	const { index, isLoading } = useCampaignIndex(linked);
	const [term, set] = useState('');
	if (linked) {
		function toggle(e) {
			if (queue.some((m) => m.entityId === e.id)) return actions.queue(queue.filter((m) => m.entityId !== e.id));
			const [icon, color] = {
				location: ['landmark', '#059669'],
				encounter: ['skull', '#dc2626'],
				npc: ['user', '#d97706'],
				character: ['user', '#dc2626'],
				faction: ['flag', '#9333ea'],
			}[e.type] ?? ['MapPin', '#d97706'];
			actions.queue([
				...queue,
				{
					entityId: e.id,
					category:
						{ npc: 'npcs', location: 'locations', encounter: 'encounters', quest: 'quests' }[e.type] || 'default',
					label: e.name,
					icon,
					color,
					variant: 'large',
					shape: 'pin',
					scale: 1,
				},
			]);
		}
		return (
			<>
				<p className='text-[13px] leading-relaxed text-muted-foreground'>
					Select entries in order, then click the map once for each pin.
				</p>
				{queue.length > 0 && (
					<div className='text-primary text-sm'>
						<ol className='space-y-1 mb-2'>
							{queue.map((pin, i) => (
								<li className='flex items-center gap-2 text-[13px]' key={pin.entityId}>
									<span className='size-5 text-xs rounded-full bg-primary/10 grid place-items-center'>{i + 1}</span>
									<button
										type='button'
										title='Remove from queue'
										className='flex-1 flex justify-between text-left'
										onClick={() => actions.queue(queue.filter((p) => p !== pin))}>
										{pin.label}
										<span>&times;</span>
									</button>
								</li>
							))}
						</ol>
						<button type='button' className={btn} onClick={() => actions.queue([])}>
							Clear
						</button>
					</div>
				)}
				{isLoading ? (
					'Loading...'
				) : (
					<Search list={index.list} choose={toggle} selected={queue.map((e) => e.entityId)} />
				)}
			</>
		);
	}
	const rows = markers.filter((m) => m.variant !== 'text' && m.label?.toLowerCase().includes(term.toLowerCase()));
	return (
		<>
			<p className='text-[13px] leading-relaxed text-muted-foreground'>
				Click pins or drag a selection box. Hold Shift to add to the selection. Use the list to select by name.
			</p>
			<div className='flex items-center justify-between text-sm font-medium'>
				{bulk.length} selected{' '}
				<button type='button' className={btn} onClick={() => actions.setBulk([])}>
					Clear
				</button>
			</div>
			<fieldset disabled={!bulk.length} className='space-y-3 disabled:opacity-50'>
				<div className='space-y-2'>
					<p className='text-xs font-medium text-muted-foreground'>Marker colour</p>
					<div className='flex gap-2'>
						<SmartColorPicker className='flex-1' value={color} onChange={setColor} />
						<button type='button' className={btn} onClick={() => actions.stylePins({ color })}>
							Apply
						</button>
					</div>
				</div>
				<p className='text-xs font-medium text-muted-foreground'>Set size</p>
				<div className='grid grid-cols-5 gap-1'>
					{[0.6, 0.8, 1, 1.25, 1.5].map((scale) => (
						<button type='button' key={scale} className={btn} onClick={() => actions.stylePins({ scale })}>
							{scale * 100}%
						</button>
					))}
				</div>
			</fieldset>
			<input
				className={ADMIN_INPUT_CLASS}
				value={term}
				onChange={(e) => set(e.target.value)}
				placeholder='Filter pins'
			/>
			<button type='button' className={btn} onClick={() => actions.setBulk(rows.map((m) => m._id))}>
				Select all shown ({rows.length})
			</button>
			{rows.map((m) => (
				<label key={m._id} className='flex items-center gap-2 text-[13px] cursor-pointer hover:text-primary'>
					<span className='size-2 rounded-full' style={{ background: m.color }} />
					<input
						type='checkbox'
						className='size-4 accent-primary'
						checked={bulk.includes(m._id)}
						onChange={() => actions.togglePin(m._id)}
					/>
					{m.label}
				</label>
			))}
		</>
	);
}
