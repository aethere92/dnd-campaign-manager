import { Pane } from 'react-leaflet';
import { MapSurface } from '@/features/atlas/components/MapSurface';
import { tileSource } from '@/features/atlas/utils/mapSource';
import { AtlasEditorProvider, useAtlasEditor } from './AtlasEditorContext';

import AtlasContextMenu from './components/EditorContextMenu';

// UI
import EditorToolbar from './components/EditorToolbar';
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
	const { state } = useAtlasEditor();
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
		<>
			<div className='hidden lg:block shrink-0 relative z-[500]'>
				<EditorLayerList />
			</div>

			<div className='flex-1 h-full relative z-0'>
				<EditorToolbar embedded={!!image} />
				{children}
				<MapSurface source={source}>
					<EditorMapEvents />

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

			<EditorSidebar />
		</>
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
