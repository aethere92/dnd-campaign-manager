import { mapImageUrl } from '@/features/atlas/utils/mapSource';
import { ImageOverlay } from 'react-leaflet';

export const MapOverlays = ({ overlays }) => {
	if (!overlays || overlays.length === 0) return null;

	return (
		<>
			{overlays.map((overlay) => {
				const url = mapImageUrl(overlay.image);
				if (!url) return null;

				return <ImageOverlay key={overlay.id} url={url} bounds={overlay.bounds} opacity={1} />;
			})}
		</>
	);
};
