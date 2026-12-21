import { useEffect } from 'react';
import { useMap } from 'react-leaflet';

export function MapZoomHandler({ referenceZoom = 3 }) {
	const map = useMap();
	useEffect(() => {
		const update = () =>
			map
				.getContainer()
				.style.setProperty('--label-scale', Math.min(1, Math.max(0.1, 2 ** (map.getZoom() - referenceZoom))));
		update();
		map.on('zoom zoomend', update);
		return () => {
			map.off('zoom zoomend', update);
		};
	}, [map, referenceZoom]);
	return null;
}
