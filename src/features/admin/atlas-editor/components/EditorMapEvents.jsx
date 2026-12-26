import { getMidpoint, overlayCorners } from '../utils/geometryUtils';
import { useRef, useCallback, useEffect } from 'react';
import { useMapEvents, useMap } from 'react-leaflet';
import { useAtlasEditor } from '../AtlasEditorContext';
export default function EditorMapEvents({ focus }) {
	const { state, actions } = useAtlasEditor();
	const { mode, selection, activeTool } = state;
	const map = useMap();
	const lastFocus = useRef(null);
	const previous = useRef(null);
	useEffect(() => {
		if (!selection) {
			previous.current = null;
			return;
		}
		if (previous.current === selection.id) return;
		previous.current = selection.id;
		if (focus?.id === selection.id && lastFocus.current !== focus) return;
		const item = state[selection.type + 's']?.find((i) => i._id === selection.id);
		if (!item) return;
		const point = item.bounds ? getMidpoint(...item.bounds) : (item.points?.[0]?.coordinates ?? [item.lat, item.lng]);
		if (!point.every((v) => Number.isFinite(Number(v)))) return;
		map.invalidateSize({ pan: false });
		map.panInside(point, { padding: [48, 55], animate: false });
	}, [selection, state, focus, map]);
	useEffect(() => {
		if (!focus || lastFocus.current === focus) return;

		const item = state[focus.type + 's']?.find((i) => i._id === focus.id);
		if (!item) return;
		const frame = requestAnimationFrame(() => {
			lastFocus.current = focus;
			map.invalidateSize();
			if (focus.type === 'marker') map.panTo([item.lat, item.lng], { animate: false });
			else {
				const points = item.bounds ? overlayCorners(item) : item.points?.map((p) => p.coordinates);
				if (points?.length)
					map.fitBounds(points, {
						padding: [50, 64],
						maxZoom: focus.zoom ? map.getMaxZoom() : map.getZoom(),
						animate: false,
					});
			}
		});
		return () => {
			cancelAnimationFrame(frame);
		};
	}, [focus, map, state]);

	// HELPER: Measure the DOM to find the truth.
	// useCallback so the effect below can depend on it. `actions` is memoised by
	// AtlasEditorProvider and `map` is stable for the map's lifetime, so this
	// identity only changes when it genuinely needs to.
	const updateVisualViewport = useCallback(() => {
		const targetEl = document.getElementById('viewport-target');
		let centerPoint;

		if (targetEl) {
			const rect = targetEl.getBoundingClientRect();
			const centerX = rect.left + rect.width / 2;
			const centerY = rect.top + rect.height / 2;
			const containerPoint = map.mouseEventToContainerPoint({ clientX: centerX, clientY: centerY });
			centerPoint = map.containerPointToLatLng(containerPoint);
		} else {
			centerPoint = map.getCenter();
		}

		actions.updateViewport(centerPoint, map.getZoom());
	}, [map, actions]);

	// Force update when selection changes
	useEffect(() => {
		const handle = requestAnimationFrame(updateVisualViewport);
		return () => cancelAnimationFrame(handle);
	}, [selection, updateVisualViewport]);

	useMapEvents({
		moveend: updateVisualViewport,
		zoomend: updateVisualViewport,

		click(e) {
			actions.closeContextMenu();
			const pos = [e.latlng.lat, e.latlng.lng];
			if (activeTool === 'linked') {
				actions.placeLink({ lat: pos[0], lng: pos[1] });
				return;
			}
			if (activeTool === 'bulk' || state.border) return;

			// 1. Handle Settings Selection (Safe check)
			if (selection && selection.type === 'settings') {
				actions.deselect();
				return;
			}

			// 2. DRAWING MODE (Appending points to existing shape)
			if (mode === 'draw' && selection) {
				if (selection.type === 'path') {
					actions.appendPathPoint(selection.id, pos);
				} else if (selection.type === 'area') {
					actions.appendAreaPoint(selection.id, pos);
				} else if (selection.type === 'fog') {
					// Append point to Fog Shape
					// selection.data might be stale, so we rely on the reducer to handle the append logic usually,
					// or we pass the new array.
					const currentPoints = selection.data?.points || [];
					actions.updateFogShape(selection.id, {
						points: [...currentPoints, pos],
					});
				}
				return; // Stop here if we processed a draw event
			}

			// 3. CREATION MODE (Starting new shapes)
			// Only runs if we are NOT selecting something (selection is null)
			if (!selection) {
				if (activeTool === 'markers') {
					actions.addMarker({
						_id: crypto.randomUUID(),
						label: 'New Marker',
						lat: pos[0],
						lng: pos[1],
						category: 'default',
						color: '#d97706',
						scale: 1,
						variant: 'large',
						shape: 'pin',
					});
				} else if (activeTool === 'text') {
					actions.addMarker({
						_id: crypto.randomUUID(),
						label: 'New Label',
						lat: pos[0],
						lng: pos[1],
						category: 'default',
						color: '#ffffff',
						scale: 1.5,
						variant: 'text',
						shape: 'pin',
					});
				} else if (activeTool === 'areas') {
					actions.addArea({
						_id: crypto.randomUUID(),
						name: 'New Region',
						interiorColor: '#ff0000',
						points: [{ coordinates: pos }],
					});
				} else if (activeTool === 'paths') {
					actions.addPath({
						_id: crypto.randomUUID(),
						name: 'New Path',
						color: '#d97706',
						points: [{ coordinates: pos, text: '' }],
					});
				} else if (activeTool === 'overlays') {
					const size = (Math.min(map.getSize().x, map.getSize().y) * 0.22) / map.options.crs.scale(map.getZoom());
					actions.addOverlay({
						_id: crypto.randomUUID(),
						name: 'New Overlay',
						fitOnLoad: true,
						image: '',
						bounds: [
							[pos[0] + size, pos[1] - size],
							[pos[0] - size, pos[1] + size],
						],
					});
				} else if (activeTool === 'fog') {
					// START FOG SHAPE
					const newId = crypto.randomUUID();
					actions.addFogShape({
						id: newId,
						points: [pos],
					});
					// Note: addFogShape in reducer automatically sets mode='draw' and selection
				} else {
					// If no tool is active and we clicked empty space, deselect
					actions.deselect();
				}
			} else {
				// If we have a selection but mode is NOT draw (e.g. selected a marker), clicking map deselects
				actions.deselect();
			}
		},

		contextmenu(e) {
			e.originalEvent.preventDefault();
			actions.openContextMenu({
				type: 'map',
				position: { x: e.originalEvent.clientX, y: e.originalEvent.clientY },
				latlng: { lat: e.latlng.lat, lng: e.latlng.lng },
			});
		},
	});
	return null;
}
