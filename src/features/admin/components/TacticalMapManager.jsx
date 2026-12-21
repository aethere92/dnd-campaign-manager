import { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { EditorCanvas } from '../atlas-editor/AtlasEditor';
import { useMapImage } from '@/features/atlas/hooks/useMapImage';
import { useAtlasEditor, AtlasEditorProvider } from '@/features/admin/atlas-editor/AtlasEditorContext';
import { serializeMapData, parseMapData } from '@/features/atlas/utils/atlasMapper';

import { Target, Maximize, Minimize } from 'lucide-react';
import { clsx } from 'clsx';

// ------------------------------------------------------------------
// 1. STATE SYNCER
// ------------------------------------------------------------------
// Sync only real content edits. Debouncing here used to lose the last edit
// when the user immediately switched tabs or saved the parent form.
const StateSyncer = ({ onChange, original }) => {
	const { state } = useAtlasEditor();
	const previous = useRef(state);
	useEffect(() => {
		if (['markers', 'paths', 'areas', 'overlays', 'fog'].every((key) => previous.current[key] === state[key])) return;
		previous.current = state;
		onChange(JSON.stringify(serializeMapData(state, original)));
	}, [state, onChange, original]);
	return null;
};

const TacticalEditorCanvas = ({ source }) => {
	const [isFullscreen, setIsFullscreen] = useState(false);

	const toggleFullscreen = (e) => {
		if (e) {
			e.preventDefault();
			e.stopPropagation();
		}
		setIsFullscreen(!isFullscreen);
	};

	useEffect(() => {
		const handleKeyDown = (e) => {
			if (e.key === 'Escape' && isFullscreen) setIsFullscreen(false);
		};
		window.addEventListener('keydown', handleKeyDown);
		return () => window.removeEventListener('keydown', handleKeyDown);
	}, [isFullscreen]);

	const content = (
		<div
			className={clsx(
				'flex w-full overflow-hidden bg-[#1a1412] border border-border shadow-inner transition-all duration-300',
				// We use !important styles to ensure we escape any parent container offsets
				isFullscreen
					? 'fixed !top-0 !left-0 !right-0 !bottom-0 !m-0 z-[5000] h-screen w-screen'
					: 'relative h-[600px] rounded-lg'
			)}>
			<EditorCanvas image={source}>
				<button
					type='button'
					onClick={toggleFullscreen}
					className='absolute top-4 right-4 z-[1000] p-2 bg-background/90 backdrop-blur border border-border shadow-md rounded-md hover:bg-primary hover:text-white transition-colors text-muted-foreground'
					title={isFullscreen ? 'Exit Fullscreen (ESC)' : 'Enter Fullscreen'}>
					{isFullscreen ? <Minimize size={20} /> : <Maximize size={20} />}
				</button>
			</EditorCanvas>
		</div>
	);

	return isFullscreen ? createPortal(content, document.body) : content;
};

// ------------------------------------------------------------------
// 4. MAIN MANAGER
// ------------------------------------------------------------------
export default function TacticalMapManager({ imageUrl, value, onChange }) {
	const source = useMapImage(imageUrl);
	const dimensions = source?.bounds;

	// Deliberately seeded once, from the value as it was on mount.
	//
	// `value` is intentionally omitted: the editor below is what *produces* new
	// values (via StateSyncer -> onChange), so recomputing this when `value` changes
	// would feed the editor's own output back in as fresh initial data and reset the
	// canvas mid-edit. The name says it — initial data, not current data.
	const initialData = useMemo(() => {
		return parseMapData(value);
		// The rule reports at the dependency array, so the directive belongs here.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	if (!imageUrl) return null;
	if (source?.error) return <p role='alert'>Could not load the tactical map. Check the image path.</p>;
	if (!dimensions) return <div className='p-4 text-xs text-muted-foreground'>Loading Map Image...</div>;

	return (
		<div className='space-y-2'>
			<div className='flex items-center justify-between px-1'>
				<span className='flex items-center gap-2 font-bold text-sm text-foreground'>
					<Target size={16} className='text-primary' /> Tactical Map Editor
				</span>
				<span className='text-[10px] text-muted-foreground uppercase tracking-widest'>
					{dimensions[1][1]} x {Math.abs(dimensions[0][0])}px
				</span>
			</div>

			<AtlasEditorProvider
				initialData={{
					data: initialData,
					config: {
						mapId: 'tactical_temp',
						sizes: {
							imageHeight: Math.abs(dimensions[0][0]),
							imageWidth: dimensions[1][1],
							maxZoom: 4,
						},
					},
				}}>
				<StateSyncer original={initialData} onChange={onChange} />
				<TacticalEditorCanvas source={source} />
			</AtlasEditorProvider>
		</div>
	);
}
