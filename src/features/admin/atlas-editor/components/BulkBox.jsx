import { useEffect } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import { useAtlasEditor } from '../AtlasEditorContext';
export default function BulkBox() {
	const map = useMap();
	const {
		state: { markers, bulk },
		actions,
	} = useAtlasEditor();
	useEffect(() => {
		const node = map.getContainer();
		const box = L.DomUtil.create('div', 'leaflet-zoom-box');
		let start;
		function down(e) {
			if (e.button !== 0 || !e.isPrimary || e.target.closest('.leaflet-marker-icon,.leaflet-control')) return;
			start = map.mouseEventToContainerPoint(e);
			node.setPointerCapture(e.pointerId);
			node.append(box);
			box.style.cssText =
				'pointer-events:none;position:absolute;z-index:900;background:#efab3822;border:1px solid #efab38';
			move(e);
		}
		function move(e) {
			if (!start) return;
			const bounds = L.bounds(start, map.mouseEventToContainerPoint(e));
			L.DomUtil.setPosition(box, bounds.min);
			box.style.width = bounds.getSize().x + 'px';
			box.style.height = bounds.getSize().y + 'px';
		}
		function cancel() {
			box.remove();
			start = null;
		}
		function up(e) {
			if (!start) return;
			const bounds = L.bounds(start, map.mouseEventToContainerPoint(e));
			cancel();
			const ids = markers
				.filter((m) => m.variant !== 'text' && bounds.contains(map.latLngToContainerPoint([m.lat, m.lng])))
				.map((m) => m._id);
			actions.setBulk(e.shiftKey ? [...new Set([...bulk, ...ids])] : ids);
		}
		const events = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: cancel };
		const disabled = [map.dragging, map.boxZoom].filter((h) => h.enabled());
		disabled.forEach((h) => h.disable());
		for (const [k, v] of Object.entries(events)) node.addEventListener(k, v);
		return () => {
			cancel();
			disabled.forEach((h) => h.enable());
			for (const [k, v] of Object.entries(events)) node.removeEventListener(k, v);
		};
	}, [map, actions, markers, bulk]);
	return null;
}
