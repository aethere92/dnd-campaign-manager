import { useEffect, useState, useRef } from 'react';
import {
	MousePointer2,
	Link2,
	BoxSelect,
	Undo2,
	MapPin,
	Type,
	Hexagon,
	Waypoints,
	Save,
	Loader2,
	Image,
	Settings,
	CloudFog,
	Layers,
	ChevronDown,
	Check,
} from 'lucide-react';
import { useAtlasEditor } from '../AtlasEditorContext';
import './editor.css';

const tools = [
	['select', 'Select', MousePointer2, 'V'],
	['markers', 'Marker', MapPin, 'M'],
	['linked', 'Linked pins', Link2, null, 'Place linked entries'],
	['bulk', 'Bulk style', BoxSelect, null, 'Bulk pin style'],
	['text', 'Label', Type, 'T'],
	['paths', 'Path', Waypoints, 'P'],
	['areas', 'Region', Hexagon, 'R'],
	['overlays', 'Overlay', Image, 'O'],
	['fog', 'Fog', CloudFog, 'F'],
];
export default function EditorToolbar({ embedded, layers, toggleLayers }) {
	const { state, actions, saveMap } = useAtlasEditor();
	const { activeTool, selection, isSaving } = state;
	const [open, setOpen] = useState(false);
	const bar = useRef(null);
	const active = tools.find((t) => t[0] === activeTool) ?? tools[0];
	const Current = active[2];

	useEffect(() => {
		const outside = (e) => {
			if (!bar.current?.contains(e.target)) setOpen(false);
		};
		const key = (e) => {
			if (
				e.defaultPrevented ||
				e.altKey ||
				e.target.closest('input,textarea,select,[contenteditable=true],[role=dialog]')
			)
				return;
			if (embedded && !bar.current?.closest('.atlas-workspace')?.contains(e.target)) return;
			if (e.key === 'Escape') {
				if (open) setOpen(false);
				else if (state.border) actions.border(null);
				else actions.setTool('select');
				return;
			}
			if (e.ctrlKey || e.metaKey) {
				if (e.key === 'z' && state.history?.length) {
					e.preventDefault();
					actions.undo();
				}
				return;
			}
			const tool = tools.find((t) => t[3] === e.key.toUpperCase());
			if (tool) {
				actions.setTool(tool[0]);
				setOpen(false);
			}
		};
		document.addEventListener('pointerdown', outside);
		document.addEventListener('keydown', key);
		return () => {
			document.removeEventListener('pointerdown', outside);
			document.removeEventListener('keydown', key);
		};
	}, [actions, embedded, open, state.border, state.history]);
	return (
		<div className='atlas-bar' ref={bar} role='group' aria-label='Atlas tools'>
			<button
				type='button'
				title='Layers'
				aria-expanded={layers}
				onClick={() => {
					setOpen(false);
					toggleLayers();
				}}>
				<Layers size={17} />
				<span className='atlas-wide'>Layers</span>
			</button>
			<div className='atlas-divider' />
			<button type='button' className='atlas-menu' aria-expanded={open} onClick={() => setOpen(!open)}>
				<Current size={16} />
				{active[1]}
				<ChevronDown size={14} />
			</button>
			<div className='atlas-tools' data-open={open}>
				{tools.map(([id, label, Icon, k, title]) => (
					<button
						type='button'
						key={id}
						title={title || label + ' (' + k + ')'}
						aria-pressed={id === activeTool && selection?.type !== 'settings'}
						onClick={() => {
							actions.setTool(id);
							setOpen(false);
						}}>
						<Icon size={16} />
						{label}
						{k && <kbd>{k}</kbd>}
					</button>
				))}
			</div>
			<div className='flex-1' />
			<button type='button' title='Undo last edit' disabled={!state.history?.length} onClick={actions.undo}>
				<Undo2 size={17} />
			</button>
			{embedded ? (
				<span className='atlas-wide text-xs text-muted-foreground'>Save with entry</span>
			) : (
				<>
					<button
						type='button'
						title='Map Properties'
						aria-pressed={selection?.type === 'settings'}
						onClick={() => actions.selectItem('settings', 'global')}>
						<Settings size={17} />
					</button>
					<button type='button' title='Save Map' className='atlas-save' disabled={isSaving} onClick={saveMap}>
						{isSaving ? <Loader2 size={16} className='animate-spin' /> : <Save size={16} />}Save
					</button>
				</>
			)}
		</div>
	);
}

export function ToolHint() {
	const { state, actions } = useAtlasEditor();
	const { selection, activeTool, mode, queue, border } = state;
	const draw = mode === 'draw';
	const extend = selection && ['area', 'path'].includes(selection.type) && selection.index === undefined;
	const hint = border
		? border.replace && border.ends.length === 2
			? 'Select two blue points'
			: 'Select two gold points'
		: draw
			? 'Click to add points'
			: extend
				? 'Drag points to reshape'
				: activeTool === 'linked' && queue.length
					? 'Place ' + queue[0].label
					: !selection &&
						{
							markers: 'Click to place a marker',
							text: 'Click to place a label',
							paths: 'Click to start a path',
							areas: 'Click to start a region',
							overlays: 'Click to centre an overlay',
							fog: 'Click to draw fog',
							bulk: 'Drag a box or select pins',
						}[activeTool];
	if (!hint) return null;
	return (
		<div className='absolute top-3 left-1/2 -translate-x-1/2 z-[900] flex items-center bg-card text-xs border border-border rounded-lg shadow-md pl-3 pr-2 py-1 gap-2 max-w-[72%] pointer-events-none'>
			<span className='truncate'>{hint}</span>
			{!border && (draw || extend) && (
				<button
					type='button'
					className='text-primary font-semibold flex items-center gap-1 whitespace-nowrap p-1.5 pointer-events-auto'
					onClick={() => actions.setMode(draw ? 'select' : 'draw')}>
					{draw && <Check size={14} />}
					{draw ? 'Finish' : 'Add points'}
				</button>
			)}
		</div>
	);
}
