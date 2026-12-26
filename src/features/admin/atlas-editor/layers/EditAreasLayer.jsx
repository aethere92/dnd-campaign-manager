import { BorderLayer } from '../forms/BorrowBorder';
// --- FILE: features/admin/atlas-editor/layers/EditAreasLayer.jsx ---
import React, { useMemo, useState, useCallback, useRef } from 'react';
import { Polygon, Marker } from 'react-leaflet';
import L from 'leaflet';
import { useAtlasEditor } from '../AtlasEditorContext';
import { createHandleIcon, createMidpointIcon } from '@/features/atlas/utils/markerUtils';
import { createMoveHandleIcon } from '../components/VertexHandle';
import { getRoundedPath, getCentroid } from '@/features/atlas/utils/pathUtils';
import { PatternDefs } from '@/features/atlas/components/layers/PatternDefs';
import { useAreaDisplay } from '@/features/atlas/hooks/useAreaDisplay';

const getMidpoint = (p1, p2) => [
	(p1.coordinates[0] + p2.coordinates[0]) / 2,
	(p1.coordinates[1] + p2.coordinates[1]) / 2,
];

const useAreaIcons = () => {
	return useMemo(
		() => ({
			handleIcon: createHandleIcon(true),
			midpointIcon: createMidpointIcon(),
			moveIcon: createMoveHandleIcon(),
		}),
		[]
	);
};

const AreaItem = React.memo(
	({ area, isSelected, isInteractive, actions }) => {
		const [isHovered, setIsHovered] = useState(false);
		const { handleIcon, midpointIcon, moveIcon } = useAreaIcons();

		const polygonRef = useRef(null);
		const labelRef = useRef(null);
		const dragStartRef = useRef(null);

		const { positions, labelCenter, geometricCenter, labelIcon, pathOptions } = useAreaDisplay(
			area,
			isHovered,
			isSelected && isInteractive
		);

		// --- General Handlers ---
		const onAreaClick = useCallback(
			(e) => {
				if (!isInteractive) return;
				L.DomEvent.stopPropagation(e);
				actions.selectItem('area', area._id);
			},
			[isInteractive, area._id, actions]
		);

		const onCtxMenu = useCallback(
			(e) => {
				L.DomEvent.stopPropagation(e);
				e.originalEvent.preventDefault();
				actions.openContextMenu({
					type: 'entity',
					position: { x: e.originalEvent.clientX, y: e.originalEvent.clientY },
					target: { type: 'area', id: area._id, data: area },
				});
			},
			[area, actions]
		);

		const handleLabelDrag = useCallback(
			(e) => {
				const { lat, lng } = e.target.getLatLng();
				actions.updateArea(area._id, { labelPosition: [lat, lng] });
			},
			[area._id, actions]
		);

		// --- SHAPE MOVE HANDLERS (Whole Polygon) ---
		const onMoveStart = useCallback(
			(e) => {
				dragStartRef.current = {
					type: 'move',
					startLatLng: e.target.getLatLng(),
					initialVisualPoints: positions.map((p) => [...p]),
					initialLabelPos: [...labelCenter],
				};
			},
			[positions, labelCenter]
		);

		const onMoveDrag = useCallback((e) => {
			if (!dragStartRef.current || dragStartRef.current.type !== 'move' || !polygonRef.current) return;

			const currentLatLng = e.target.getLatLng();
			const start = dragStartRef.current.startLatLng;
			const latDiff = currentLatLng.lat - start.lat;
			const lngDiff = currentLatLng.lng - start.lng;

			const newVisualPoints = dragStartRef.current.initialVisualPoints.map((p) => [p[0] + latDiff, p[1] + lngDiff]);
			polygonRef.current.setLatLngs(newVisualPoints);

			if (labelRef.current) {
				const lStart = dragStartRef.current.initialLabelPos;
				labelRef.current.setLatLng([lStart[0] + latDiff, lStart[1] + lngDiff]);
			}
		}, []);

		const onMoveEnd = useCallback(
			(e) => {
				if (!dragStartRef.current || dragStartRef.current.type !== 'move') return;
				const endLatLng = e.target.getLatLng();
				const start = dragStartRef.current.startLatLng;
				const latDiff = endLatLng.lat - start.lat;
				const lngDiff = endLatLng.lng - start.lng;

				const newPoints = area.points.map((p) => ({
					...p,
					coordinates: [p.coordinates[0] + latDiff, p.coordinates[1] + lngDiff],
				}));

				const updates = { points: newPoints };
				if (area.labelPosition) {
					updates.labelPosition = [area.labelPosition[0] + latDiff, area.labelPosition[1] + lngDiff];
				}

				actions.updateArea(area._id, updates);
				dragStartRef.current = null;
			},
			[area._id, area.points, area.labelPosition, actions]
		);

		// --- VERTEX MOVE HANDLERS (Single Point) ---

		const onVertexDragStart = useCallback(() => {
			// Snapshot the raw control points
			dragStartRef.current = {
				type: 'vertex',
				rawPoints: area.points.map((p) => [...p.coordinates]),
			};
		}, [area.points]);

		const onVertexDrag = useCallback(
			(e, index) => {
				if (!dragStartRef.current || dragStartRef.current.type !== 'vertex' || !polygonRef.current) return;

				const latlng = e.target.getLatLng();

				// 1. Update the specific point in our temporary array
				const currentPoints = dragStartRef.current.rawPoints;
				currentPoints[index] = [latlng.lat, latlng.lng];

				// 2. Re-calculate Smoothing (if enabled)
				let visualPoints = currentPoints;
				if (area.curviness > 0) {
					visualPoints = getRoundedPath(currentPoints, area.curviness, true);
				}

				// 3. Imperative Update
				polygonRef.current.setLatLngs(visualPoints);

				// 4. Update Label Centroid (if dynamic)
				// If user hasn't manually pinned the label, it should move with the shape
				if (!area.labelPosition && labelRef.current) {
					const newCenter = getCentroid(currentPoints);
					labelRef.current.setLatLng(newCenter);
				}
			},
			[area.curviness, area.labelPosition]
		);

		const onVertexDragEnd = useCallback(
			(e, index) => {
				const latlng = e.target.getLatLng();
				actions.updateAreaPoint(area._id, index, [latlng.lat, latlng.lng]);
				dragStartRef.current = null;
			},
			[area._id, actions]
		);

		if (positions.length === 0) return null;

		return (
			<React.Fragment>
				<Polygon
					ref={polygonRef}
					interactive={isInteractive}
					positions={positions}
					pathOptions={pathOptions}
					eventHandlers={{
						click: onAreaClick,
						contextmenu: onCtxMenu,
						mouseover: () => setIsHovered(true),
						mouseout: () => setIsHovered(false),
					}}
				/>

				{labelIcon && (
					<Marker
						ref={labelRef}
						interactive={isInteractive}
						position={labelCenter}
						icon={labelIcon}
						draggable={isSelected && isInteractive}

						zIndexOffset={100}
						eventHandlers={{
							click: onAreaClick,
							dragend: handleLabelDrag,
						}}
					/>
				)}

				{isSelected && (
					<>
						<Marker
							position={geometricCenter}
							draggable={true}
							icon={moveIcon}
							zIndexOffset={1000}
							eventHandlers={{
								dragstart: onMoveStart,
								drag: onMoveDrag,
								dragend: onMoveEnd,
								click: (e) => L.DomEvent.stopPropagation(e),
							}}
						/>

						{area.points.map((pt, idx) => (
							<React.Fragment key={`v-${idx}`}>
								<Marker
									position={pt.coordinates}
									icon={handleIcon}
									draggable={true}
									eventHandlers={{
										dragstart: onVertexDragStart,
										drag: (e) => onVertexDrag(e, idx),
										dragend: (e) => onVertexDragEnd(e, idx),
										contextmenu: (e) => {
											L.DomEvent.stopPropagation(e);
											actions.deleteAreaPoint(area._id, idx);
										},
										click: (e) => L.DomEvent.stopPropagation(e),
									}}
								/>
								<Marker
									position={getMidpoint(pt, area.points[(idx + 1) % area.points.length])}
									icon={midpointIcon}
									eventHandlers={{
										click: (e) => {
											L.DomEvent.stopPropagation(e);
											actions.insertAreaPoint(
												area._id,
												idx,
												getMidpoint(pt, area.points[(idx + 1) % area.points.length])
											);
										},
									}}
								/>
							</React.Fragment>
						))}
					</>
				)}
			</React.Fragment>
		);
	},
	(prev, next) => {
		if (prev.area !== next.area) return false;
		if (prev.isInteractive !== next.isInteractive) return false;
		if (prev.isSelected !== next.isSelected) return false;
		return true;
	}
);

export default function EditAreasLayer() {
	const { state, actions } = useAtlasEditor();
	const { areas, selection, activeTool, visibility } = state;

	if (!visibility.areas) return null;

	const isInteractive = !state.border && state.mode !== 'draw' && (activeTool === 'areas' || activeTool === 'select');

	return (
		<>
			<PatternDefs areas={areas} />
			{state.border && <BorderLayer />}
			{areas.map((area) => (
				<AreaItem
					key={area._id + String(isInteractive)}
					area={area}
					isSelected={!state.border && selection?.type === 'area' && selection.id === area._id}
					isInteractive={isInteractive}
					actions={actions}
				/>
			))}
		</>
	);
}
