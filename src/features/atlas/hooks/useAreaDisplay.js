import { useMemo } from 'react';
import { createLabelIcon } from '@/features/atlas/utils/markerUtils';
import { getRoundedPath, getCentroid } from '@/features/atlas/utils/pathUtils';
import { getAreaPatternId, isPatternFill } from '@/features/atlas/utils/areaPattern';
export function useAreaDisplay(area, isHovered, isSelected = false) {
	const geometry = useMemo(() => {
		const raw = area.points.map((p) => p.coordinates);
		const geometricCenter = getCentroid(raw);
		const positions = raw.length >= 3 && area.curviness > 0 ? getRoundedPath(raw, area.curviness, true) : raw;
		return { positions, geometricCenter, labelCenter: area.labelPosition || geometricCenter };
	}, [area.points, area.curviness, area.labelPosition]);
	const pathOptions = useMemo(() => {
		const pattern = isPatternFill(area);
		const fillColor = pattern ? 'url(#' + getAreaPatternId(area).id + ')' : area.interiorColor || '#ff0000';
		const fillOpacity = pattern ? 1 : (area.fillOpacity ?? 0.3);
		return {
			color: area.borderStyle === 'none' ? 'transparent' : area.lineColor || '#d97706',
			fillColor,
			fillOpacity,
			weight: area.weight || 2,
			dashArray: area.borderStyle === 'dashed' ? '10, 10' : area.borderStyle === 'dotted' ? '2, 6' : null,
			lineJoin: 'round',
		};
	}, [area]);
	const mode = area.labelDisplay || 'always';
	const showLabel = !!area.name && (isSelected || mode === 'always' || (mode === 'hover' && isHovered));
	const labelIcon = useMemo(
		() =>
			showLabel
				? createLabelIcon(area.name, {
						color: area.labelColor || '#ffffff',
						fontSize: area.fontSize || 16,
						rotation: area.textRotation || 0,
						bgColor: area.labelBgColor || 'transparent',
						bgOpacity: area.labelBgOpacity || 0,
						hasBorder: area.labelHasBorder,
						borderRadius: area.labelRadius,
						borderColor: area.labelBorderColor,
						paddingX: area.paddingX,
						paddingY: area.paddingY,
						isSelected,
					})
				: null,
		[area, isSelected, showLabel]
	);
	return { ...geometry, pathOptions, labelIcon };
}
