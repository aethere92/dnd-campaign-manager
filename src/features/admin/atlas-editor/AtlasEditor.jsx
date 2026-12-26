import { useState, useRef, useEffect } from 'react';
import BulkBox from './components/BulkBox';
import { Pane } from 'react-leaflet';
import { MapSurface } from '@/features/atlas/components/MapSurface';
import { tileSource } from '@/features/atlas/utils/mapSource';
import { AtlasEditorProvider, useAtlasEditor } from './AtlasEditorContext';

import AtlasContextMenu from './components/EditorContextMenu';

// UI
import EditorToolbar, { ToolHint } from './components/EditorToolbar';
import EditorSidebar from './components/EditorSidebar';
import EditorLayerList from './components/EditorLayerList';
import EditorMapEvents from './components/EditorMapEvents';
import CoordinatesDisplay from './components/CoordinatesDisplay';

// Layers
import EditMarkersLayer from './layers/EditMarkersLayer';
import EditPathsLayer from './layers/EditPathsLayer';
import EditAreasLayer from './layers/EditAreasLayer';
import EditOverlaysLayer from './layers/EditOverlaysLayer';
import { MapFogLayer } from '@/features/atlas/components/layers/MapFogLayer';
import { EditFogLayer } from './layers/EditFogLayer';

export function EditorCanvas({ image, children }) {
	const { state, actions } = useAtlasEditor();
	const [layers, setLayers] = useState(true);
	const [compact, setCompact] = useState(false);
	useEffect(() => {
		const observer = new ResizeObserver(([entry]) => setCompact(entry.contentRect.width < 1000));
		if (workspace.current) observer.observe(workspace.current);
		return () => observer.disconnect();
	}, []);
	const workspace = useRef(null);
	const [mobileList, setMobileList] = useState(false);
	const [focus, setFocus] = useState(null);
	const { mapConfig, fog, visibility } = state;
	const source = image ?? tileSource(mapConfig);
	if (!source)
		return (
			<p role='alert' className='p-6'>
				This map needs a tile path and valid image dimensions.
			</p>
		);
	const { bounds } = source;
	return (
		<div ref={workspace} className='atlas-workspace flex flex-col w-full min-w-0 h-full bg-background'>
			<EditorToolbar
				embedded={!!image}
				layers={compact ? mobileList : layers}
				toggleLayers={() => {
					if (compact) setMobileList(!mobileList);
					else setLayers(!layers);
				}}
			/>
			<div className='atlas-body relative flex flex-1 min-h-0'>
				<div className='atlas-index' data-visible={layers} data-mobile={compact && mobileList}>
					<EditorLayerList
						onPick={(type, id) => {
							if (
								state.activeTool === 'bulk' &&
								type === 'marker' &&
								state.markers.find((m) => m._id === id)?.variant !== 'text'
							)
								actions.togglePin(id);
							else {
								actions.selectItem(type, id);
								setFocus({ type, id });
							}
							setMobileList(false);
						}}
					/>
				</div>
				<div className='flex-1 min-h-0 min-w-0 relative z-0'>
					{compact && mobileList && (
						<button
							type='button'
							className='absolute inset-0 z-[1050] bg-black/20'
							aria-label='Close layers'
							onClick={() => setMobileList(false)}
						/>
					)}
					<ToolHint />
					{children}
					<MapSurface source={source}>
						<EditorMapEvents focus={focus} />
						{state.activeTool === 'bulk' && <BulkBox />}

						{/* Standard Content */}
						<EditOverlaysLayer />
						<EditAreasLayer />
						<EditPathsLayer />
						<EditMarkersLayer />

						{/* FOG LAYER (Above Markers) */}
						<Pane name='fogPane' style={{ zIndex: 620, pointerEvents: 'none' }}>
							{visibility.fog && <MapFogLayer fogConfig={fog} bounds={bounds} />}
						</Pane>

						{/* FOG EDIT HANDLES (Above Fog) */}
						{/* We need these visible even if they are 'in the fog' so you can edit them */}
						<Pane name='fogEditPane' style={{ zIndex: 630 }}>
							{visibility.fog && <EditFogLayer />}
						</Pane>

						{!image && <CoordinatesDisplay />}
					</MapSurface>
					<AtlasContextMenu />
				</div>

				<EditorSidebar onLocate={(id) => setFocus({ type: 'overlay', id, zoom: true })} />
			</div>
		</div>
	);
}

export default function AtlasEditor({ initialData }) {
	return (
		<AtlasEditorProvider initialData={initialData}>
			<div className='flex h-full w-full relative overflow-hidden bg-dot-grid'>
				<EditorCanvas />
			</div>
		</AtlasEditorProvider>
	);
}
