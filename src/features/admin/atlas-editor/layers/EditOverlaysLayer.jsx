import { useState } from 'react';
import { Polygon, Polyline, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { RotateCw, Move } from 'lucide-react';
import { renderToStaticMarkup } from 'react-dom/server';
import { OverlayImage } from '@/features/atlas/components/layers/MapOverlays';
import { useAtlasEditor } from '../AtlasEditorContext';
import { getMidpoint, overlayCorners, resizeBounds, scaleBounds, rotatePoint } from '../utils/geometryUtils';

function grip(Icon) {
	return L.divIcon({
		className: 'atlas-overlay-grip',
		iconSize: [32, 32],
		html: renderToStaticMarkup(<span className={Icon ? '' : 'corner'}>{Icon && <Icon size={16} />}</span>),
	});
}
const handles = { move: grip(Move), rotate: grip(RotateCw), resize: grip() };
function Sheet({ overlay, enabled, selected }) {
	const { actions } = useAtlasEditor();
	const [draft, setDraft] = useState(null);
	const [drag, setDrag] = useState(null);
	const map = useMapEvents({ zoomend: () => setZoom(map.getZoom()) });
	const [zoom, setZoom] = useState(map.getZoom());
	const sheet = draft ? { ...overlay, ...draft } : overlay;
	const corners = overlayCorners(sheet);
	const [a, b] = sheet.bounds;
	const center = getMidpoint(a, b);
	const top = [Math.max(a[0], b[0]), center[1]];
	const rotation = Number(sheet.rotation || 0);
	const turn = rotatePoint([top[0] + 42 / map.options.crs.scale(zoom), top[1]], center, rotation);
	function preview(e, kind, i) {
		const { lat, lng } = e.target.getLatLng();
		const point = [lat, lng];
		const origin = getMidpoint(...overlay.bounds);
		if (kind === 'move') return { bounds: overlay.bounds.map((p) => [p[0] + lat - origin[0], p[1] + lng - origin[1]]) };
		if (kind === 'rotate')
			return { rotation: Math.round((Math.atan2(lng - origin[1], lat - origin[0]) * 1800) / Math.PI) / 10 };
		const initial = overlayCorners(overlay);
		const fixed = initial[(i + 2) % 4];
		let bounds;
		if (overlay.lockAspect !== false) {
			const vector = initial[i].map((v, j) => v - fixed[j]);
			const length = vector[0] ** 2 + vector[1] ** 2;
			if (!length) return null;
			const factor = Math.max(0.001, vector.reduce((sum, v, j) => sum + v * (point[j] - fixed[j]), 0) / length);
			const scaled = scaleBounds(overlay.bounds, factor);
			bounds = scaled.map((p) => p.map((v, j) => v + (1 - factor) * (fixed[j] - origin[j])));
		} else bounds = resizeBounds(fixed, point, rotation);
		return bounds ? { bounds } : null;
	}
	function handle(kind, position, title, i) {
		const key = kind + (i ?? '');
		return (
			<Marker
				key={key}
				title={title}
				draggable
				zIndexOffset={kind === 'resize' ? 1100 : 1200}
				icon={handles[kind]}
				position={drag?.key === key ? drag.position : position}
				eventHandlers={{
					dragstart: () => {
						setDrag({ key, position });
					},
					drag: (e) => setDraft(preview(e, kind, i)),
					dragend: (e) => {
						const patch = preview(e, kind, i);
						setDrag(null);
						setDraft(null);
						if (patch)
							actions.updateOverlay(overlay._id, {
								referenceWidth: overlay.referenceWidth || Math.abs(overlay.bounds[1][1] - overlay.bounds[0][1]),
								...patch,
							});
					},
				}}
			/>
		);
	}
	return (
		<>
			<OverlayImage overlay={sheet} />
			{enabled && (
				<Polygon
					positions={corners}
					bubblingMouseEvents={false}
					pathOptions={{ color: selected ? '#f59e0b' : 'transparent', fillOpacity: 0, weight: 2, dashArray: '5 5' }}
					eventHandlers={{ click: () => actions.selectItem('overlay', overlay._id) }}
				/>
			)}
			{selected && (
				<>
					<Polyline
						interactive={false}
						positions={[rotatePoint(top, center, rotation), turn]}
						color='#f59e0b'
						weight={2}
					/>
					{(drag?.key.startsWith('resize') ||
						Math.min(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])) * map.options.crs.scale(zoom) > 44) &&
						corners.map((p, i) => handle('resize', p, 'Resize overlay', i))}
					{handle('move', center, 'Move overlay')}
					{handle('rotate', turn, 'Rotate overlay')}
				</>
			)}
		</>
	);
}
export default function EditOverlaysLayer() {
	const { state } = useAtlasEditor();
	if (!state.visibility.overlays) return null;
	const enabled = !state.border && state.mode !== 'draw' && ['select', 'overlays'].includes(state.activeTool);
	return state.overlays.map((o) => (
		<Sheet
			key={o._id}
			overlay={o}
			enabled={enabled}
			selected={enabled && state.selection?.type === 'overlay' && state.selection.id === o._id}
		/>
	));
}
