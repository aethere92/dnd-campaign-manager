import { Pane } from 'react-leaflet';
import { MapMarkers } from './layers/MapMarkers';
import { MapRecaps } from './layers/MapRecaps';
import { MapAreas } from './layers/MapAreas';
import { MapOverlays } from './layers/MapOverlays';
import { MapFogLayer } from './layers/MapFogLayer';
import { memo } from 'react';
export const ReaderLayers = memo(function ReaderLayers({ mapData, visibility, bounds }) {
	const visible = (item) => visibility[item.id];
	return (
		<>
			<MapOverlays overlays={mapData.overlays.filter(visible)} />
			<MapAreas areas={mapData.areas.filter(visible)} />
			<MapRecaps sessions={mapData.sessions.filter(visible)} />
			<MapMarkers markers={mapData.markers.filter(visible)} />
			<Pane name='fogPane' style={{ zIndex: 620, pointerEvents: 'none' }}>
				{visibility.fog && mapData.fog.enabled && <MapFogLayer fogConfig={mapData.fog} bounds={bounds} />}
			</Pane>
		</>
	);
});
