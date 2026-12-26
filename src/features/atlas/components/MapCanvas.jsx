import { ReaderLayers } from './ReaderLayers';
import { useEffect, useRef, useMemo } from 'react';
import { useMap } from 'react-leaflet';
import { MapSurface, FlyTo } from './MapSurface';
import { tileSource, targetView } from '../utils/mapSource';
import L from 'leaflet';

import { MapTools } from './MapTools';

import { useAtlas } from '../context/AtlasContext';
import LoadingSpinner from '@/shared/components/ui/LoadingSpinner';
import { useCampaignRoutes } from '@/app/hooks/useCampaignRoutes';
import { MoveLeft, MoveRight } from 'lucide-react';
import './layers/engraved.css';
import { Link, useSearchParams } from 'react-router-dom';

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
	const { mapData, isLoading, error, refetch, visibility, flyToTarget } = useAtlas();
	const routes = useCampaignRoutes();
	const wrapperRef = useRef(null);
	const source = useMemo(() => tileSource(mapData?.config), [mapData?.config]);

	if (isLoading) {
		return (
			<div className='flex-1 flex items-center justify-center bg-[#1a1412]'>
				<LoadingSpinner text='Unrolling...' className='text-amber-500' />
			</div>
		);
	}

	if (!mapData)
		return (
			<div role='alert' className='p-6'>
				{error ? 'Could not load the map.' : 'Map not found.'}{' '}
				<button className='underline' onClick={() => refetch()}>
					Retry
				</button>
			</div>
		);
	const { config } = mapData;
	if (!source)
		return (
			<p role='alert' className='p-6'>
				This map needs a tile path and valid image dimensions.
			</p>
		);
	const { bounds } = source;
	const destination = config.returnMap ?? config.destinationMap;
	return (
		<div ref={wrapperRef} className='flex-1 relative h-full bg-dot-grid'>
			<MapSurface source={source}>
				<MapController config={config} bounds={bounds} />
				<FlyTo position={flyToTarget} zoom={source.maxZoom} />
				<ReaderLayers mapData={mapData} visibility={visibility} bounds={bounds} />
				<MapTools belowLink={!!destination?.key} bounds={bounds} containerRef={wrapperRef} />
			</MapSurface>
			{destination?.key && (
				<Link to={routes.atlas(destination.key)} className='atlas-map-link'>
					{config.returnMap ? (
						<>
							<MoveLeft size={22} />
							Back to {destination.label}
						</>
					) : (
						<>
							{destination.label}
							<MoveRight size={22} />
						</>
					)}
				</Link>
			)}
		</div>
	);
};
