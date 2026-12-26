import L from 'leaflet';
import '../components/layers/engraved.css';

import { drawings } from './handDrawn';
const regions = new Set(['ridge', 'water', 'country', 'pass']);
let serial = 0;
function lettering(style, label) {
	if (style === 'pass') return '<span class="ink-pass">' + label + '</span>';
	const id = 'atlas-curve-' + ++serial;
	const curve =
		style === 'ridge'
			? 'M0 37 Q100 8 200 37 T400 37'
			: style === 'water'
				? 'M0 31 Q200 55 400 31'
				: 'M0 43 Q200 14 400 43';
	return `<svg viewBox="0 0 400 78" class="ink-curve" aria-label="${label}"><defs><path id="${id}" d="${curve}"/></defs><text><textPath href="#${id}" startOffset="50%" text-anchor="middle">${label}</textPath></text></svg>`;
}

export function engravedMarker(marker, label) {
	const style = marker.cartography;
	const region = regions.has(style);
	const link = style === 'atlas-link';
	if (!link && !region && !Object.hasOwn(drawings, style) && style !== 'place' && style !== 'waypoint') return null;
	const scale = Math.min(3, Math.max(0.25, Number(marker.scale) || 1));
	const angle = Number(marker.textRotation) || 0;
	const selected = marker.isSelected ? ' chosen' : '';
	const display = marker.labelDisplay === 'hover' ? ' hover-name' : '';
	const name =
		marker.labelDisplay === 'none' || style === 'compass' ? '' : '<span class="ink-name">' + label + '</span>';
	const body = link
		? '<span class="ink-link-text">' +
			(marker.returnToOrigin ? '&#8592; ' : '') +
			label +
			(marker.returnToOrigin ? '' : ' &#8594;') +
			'</span>'
		: region
			? lettering(style, label)
			: '<span class="ink-symbol"></span>' + name;
	return L.divIcon({
		className: 'engraved-marker',
		iconSize: [0, 0],
		iconAnchor: [0, 0],
		html: `<div class="ink-item ink-${style}${link && marker.returnToOrigin ? ' ink-return' : ''}${selected}${display}" style="--size:${scale};--angle:${angle}deg">${body}</div>`,
	});
}
