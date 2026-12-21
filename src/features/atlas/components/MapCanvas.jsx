import { useEffect, useRef, useMemo } from 'react';
import { useMap, Pane } from 'react-leaflet';
import { MapSurface, FlyTo } from './MapSurface';
import { tileSource, targetView } from '../utils/mapSource';
import L from 'leaflet';

import { MapMarkers } from './layers/MapMarkers';
import { MapRecaps } from './layers/MapRecaps';
import { MapAreas } from './layers/MapAreas';
import { MapOverlays } from './layers/MapOverlays';
import { MapTools } from './MapTools';

import { useAtlas } from '../context/AtlasContext';
import LoadingSpinner from '@/shared/components/ui/LoadingSpinner';
import { useSearchParams } from 'react-router-dom';
import { MapFogLayer } from './layers/MapFogLayer';

function MapController({ config, bounds }) {
	const map = useMap();
	const [params] = useSearchParams();
	const { lat, lng, zoom } = config.initialView ?? {};
	const key = params.toString();
	useEffect(() => {
		const query = new URLSearchParams(key);
		const target = targetView(query.get('lat'), query.get('lng'), query.get('z')) ?? targetView(lat, lng, zoom);
		map.setMaxBounds(L.latLngBounds(bounds).pad(0.1));
		map.invalidateSize();
		if (target) map.setView([target.lat, target.lng], target.zoom, { animate: false });
		else map.fitBounds(bounds, { animate: false });
	}, [map, bounds, key, lat, lng, zoom]);
	return null;
}

export const MapCanvas = () => {
	const { mapData, isLoading, visibility, flyToTarget } = useAtlas();
	const wrapperRef = useRef(null);
	const source = useMemo(() => tileSource(mapData?.config), [mapData?.config]);

	if (isLoading || !mapData) {
		return (
			<div className='flex-1 flex items-center justify-center bg-[#1a1412]'>
				<LoadingSpinner text='Unrolling...' className='text-amber-500' />
			</div>
		);
	}

	const { config, markers, sessions, overlays, areas, fog } = mapData;
	const visibleMarkers = markers.filter((m) => visibility[m.id]);
	const visibleSessions = sessions.filter((s) => visibility[`session-${s.name}`]);
	const visibleOverlays = overlays.filter((o) => visibility[`overlay-${o.name}`]);
	const visibleAreas = areas.filter((a) => visibility[a.id]);

	if (!source)
		return (
			<p role='alert' className='p-6'>
				This map needs a tile path and valid image dimensions.
			</p>
		);
	const { bounds } = source;
	const showFog = fog && fog.enabled === true && visibility['fog'] === true;

	return (
		<div ref={wrapperRef} className='flex-1 relative h-full bg-dot-grid'>
			<MapSurface source={source}>
				<MapController config={config} bounds={bounds} />
				<FlyTo position={flyToTarget} zoom={source.maxZoom} />
				<MapOverlays overlays={visibleOverlays} />
				<MapAreas areas={visibleAreas} />
				<MapRecaps sessions={visibleSessions} />
				<MapMarkers markers={visibleMarkers} />
				<Pane name='fogPane' style={{ zIndex: 620, pointerEvents: 'none' }}>
					{showFog && <MapFogLayer fogConfig={fog} bounds={bounds} />}
				</Pane>
				<MapTools bounds={bounds} containerRef={wrapperRef} />
			</MapSurface>
		</div>
	);
};
