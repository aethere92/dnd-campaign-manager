import { useEffect } from 'react';
import { useMap } from 'react-leaflet';

export function MapZoomHandler({ referenceZoom = 3 }) {
	const map = useMap();
	useEffect(() => {
		const update = () => {
			const ratio = 2 ** (map.getZoom() - referenceZoom);
			const container = map.getContainer();
			container.style.setProperty('--map-ratio', ratio);
			container.style.setProperty('--label-scale', Math.min(1, Math.max(0.1, ratio)));
			container.classList.toggle('atlas-overview', ratio < 0.53);
		};
		update();
		map.on('zoom zoomend', update);
		return () => {
			map.off('zoom zoomend', update);
		};
	}, [map, referenceZoom]);
	return null;
}
