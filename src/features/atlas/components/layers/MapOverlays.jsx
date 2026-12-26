import { useMemo } from 'react';
import { latLngBounds } from 'leaflet';
import { SVGOverlay } from 'react-leaflet';
import { mapImageUrl } from '../../utils/mapSource';

export function OverlayImage({ overlay }) {
	const { image, bounds, rotation = 0, feather = 0, opacity = 1 } = overlay;
	const url = mapImageUrl(image);
	// React Leaflet only updates mounted media layers for LatLngBounds instances.
	const extent = useMemo(() => (bounds?.[0] && bounds[1] ? latLngBounds(bounds) : null), [bounds]);
	if (!url || !extent) return null;
	const edge = Math.min(50, Math.max(0, feather));
	const fade = 'transparent,black ' + edge + '%,black ' + (100 - edge) + '%,transparent';
	// Rotate the contents, leaving Leaflet's positioning transform intact.
	return (
		<SVGOverlay bounds={extent} attributes={{ style: 'overflow:visible;pointer-events:none' }}>
			<foreignObject
				width='100%'
				height='100%'
				style={{ transformOrigin: 'center', transform: 'rotate(' + rotation + 'deg)' }}>
				<img
					alt=''
					draggable={false}
					src={url}
					style={{
						width: '100%',
						height: '100%',
						maxWidth: 'none',
						opacity,
						maskImage: edge
							? 'linear-gradient(to right,' + fade + '),linear-gradient(to bottom,' + fade + ')'
							: undefined,
						maskComposite: 'intersect',
					}}
				/>
			</foreignObject>
		</SVGOverlay>
	);
}
export const MapOverlays = ({ overlays }) => overlays?.map((o) => <OverlayImage key={o.id} overlay={o} />);
