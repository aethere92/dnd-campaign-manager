import React, { useState } from 'react';
import { Polygon, Marker } from 'react-leaflet';
import { PatternDefs } from '@/features/atlas/components/layers/PatternDefs';
import { useAreaDisplay } from '@/features/atlas/hooks/useAreaDisplay';

const MapAreaItem = React.memo(function MapAreaItem({ area }) {
	const [isHovered, setIsHovered] = useState(false);

	const { positions, labelCenter, labelIcon, pathOptions } = useAreaDisplay(area, isHovered);
	if (!positions.length) return null;
	return (
		<React.Fragment>
			<Polygon
				positions={positions}
				pathOptions={pathOptions}
				eventHandlers={{
					mouseover: () => setIsHovered(true),
					mouseout: () => setIsHovered(false),
				}}
			/>
			{/* Text Label Marker */}
			{labelIcon && <Marker position={labelCenter} icon={labelIcon} interactive={false} />}
		</React.Fragment>
	);
});

export const MapAreas = ({ areas }) => {
	if (!areas || areas.length === 0) return null;

	return (
		<>
			{/* PatternDefs handles generating the SVG <defs> */}
			<PatternDefs areas={areas} />
			{areas.map((area) => (
				<MapAreaItem key={area.id} area={area} />
			))}
		</>
	);
};
