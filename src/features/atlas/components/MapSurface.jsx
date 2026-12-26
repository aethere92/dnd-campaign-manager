import { useEffect } from 'react';
import { MapContainer, TileLayer, ImageOverlay, useMap } from 'react-leaflet';
import L from 'leaflet';
import { MapZoomHandler } from './MapZoomHandler';

function ResizeMap({ bounds }) {
	const map = useMap();
	useEffect(() => {
		const observer = new ResizeObserver(([entry]) => {
			if (!entry.contentRect.width || !entry.contentRect.height) return;
			map.invalidateSize({ pan: false });
			if (bounds) map.fitBounds(bounds, { animate: false });
		});
		observer.observe(map.getContainer());
		return () => observer.disconnect();
	}, [map, bounds]);
	return null;
}

export function FlyTo({ position, zoom }) {
	const map = useMap();
	useEffect(() => {
		if (!position) return;
		map.invalidateSize();
		map.flyTo(position, zoom, { animate: true, duration: 1.5 });
	}, [map, position, zoom]);
	return null;
}

// A single image uses pixel coordinates. Tiled atlases use world coordinates at zoom 0.
export function MapSurface({ source, children }) {
	const { bounds, url, image, maxZoom } = source;
	return (
		<MapContainer
			key={url}
			bounds={bounds}
			crs={L.CRS.Simple}
			minZoom={image ? -5 : 0}
			maxZoom={maxZoom}
			zoomSnap={image ? 0 : (source.zoomSnap ?? 1)}
			attributionControl={false}
			zoomControl={false}
			style={{ height: '100%', width: '100%', background: 'transparent' }}>
			<ResizeMap bounds={image ? bounds : null} />
			<MapZoomHandler referenceZoom={image ? 1 : 3} />
			{image ? (
				<>
					<ImageOverlay url={url} bounds={bounds} />
				</>
			) : (
				<TileLayer url={url} noWrap bounds={bounds} maxNativeZoom={maxZoom} />
			)}
			{children}
		</MapContainer>
	);
}
