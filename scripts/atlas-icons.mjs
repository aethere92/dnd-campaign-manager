import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as lucide from 'lucide-react';

// Leaflet takes SVG strings. Render once in Vite instead of shipping React's
// server renderer and thousands of components to each map reader.
export function atlasIcons() {
	const id = 'virtual:atlas-icons';
	let source;
	return {
		name: 'atlas-icons',
		resolveId(name) {
			if (name === id) return '\0' + id;
		},
		load(name) {
			if (name !== '\0' + id) return;
			if (source) return source;
			const glyphs = {},
				aliases = {};
			for (const [key, icon] of Object.entries(lucide)) {
				const canonical = icon.displayName;
				if (!canonical) continue;
				if (!glyphs[canonical]) {
					const svg = renderToStaticMarkup(createElement(icon));
					glyphs[canonical] = svg.slice(svg.indexOf('>') + 1, svg.lastIndexOf('</svg>'));
				}
				// Retain legacy spellings, including LucideFoo and FooIcon.
				if (key !== canonical && key !== 'Lucide' + canonical && key !== canonical + 'Icon') aliases[key] = canonical;
			}
			source = 'export const glyphs=' + JSON.stringify(glyphs) + ';export const aliases=' + JSON.stringify(aliases);
			return source;
		},
	};
}
