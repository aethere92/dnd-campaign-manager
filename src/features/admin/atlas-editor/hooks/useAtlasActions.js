import { useMemo } from 'react';

export const useAtlasActions = (dispatch) => {
	return useMemo(
		() => ({
			// --- SELECTION & MODES ---
			selectItem: (type, id, index) => dispatch({ type: 'SELECT_ITEM', payload: { type, id, index } }),

			deselect: () => dispatch({ type: 'SELECT_ITEM', payload: null }),

			setTool: (tool) => dispatch({ type: 'SET_TOOL', payload: tool }),

			setMode: (mode) => dispatch({ type: 'SET_MODE', payload: mode }),

			toggleVisibility: (layer) => dispatch({ type: 'TOGGLE_VISIBILITY', payload: layer }),

			togglePin: (id) => dispatch({ type: 'TOGGLE_PIN', id }),
			setBulk: (ids) => dispatch({ type: 'SET_BULK', ids }),
			stylePins: (style) => dispatch({ type: 'STYLE_PINS', style }),
			queue: (items) => dispatch({ type: 'QUEUE', items }),
			placeLink: (point) => dispatch({ type: 'PLACE_LINK', point, id: crypto.randomUUID() }),
			border: (value) => dispatch({ type: 'BORDER', value }),
			undo: () => dispatch({ type: 'UNDO' }),

			addMarker: (marker) => dispatch({ type: 'ADD_MARKER', payload: marker }),

			updateMarker: (id, updates) => dispatch({ type: 'UPDATE_MARKER', id, updates }),

			deleteMarker: (id) => dispatch({ type: 'DELETE_MARKER', id }),

			// --- PATHS ---
			addPath: (path) => dispatch({ type: 'ADD_PATH', payload: path }),

			updatePath: (id, updates) => dispatch({ type: 'UPDATE_PATH', id, updates }),

			deletePath: (id) => dispatch({ type: 'DELETE_PATH', id }),

			// Path Points
			updatePathPoint: (id, index, updates) => dispatch({ type: 'UPDATE_PATH_POINT', id, index, updates }),

			appendPathPoint: (id, coordinates) => dispatch({ type: 'APPEND_PATH_POINT', id, coordinates }),

			insertPathPoint: (id, index, coordinates) => dispatch({ type: 'INSERT_PATH_POINT', id, index, coordinates }),

			deletePathPoint: (id, index) => dispatch({ type: 'DELETE_PATH_POINT', id, index }),

			// --- AREAS ---
			addArea: (area) => dispatch({ type: 'ADD_AREA', payload: area }),

			updateArea: (id, updates) => dispatch({ type: 'UPDATE_AREA', id, updates }),

			deleteArea: (id) => dispatch({ type: 'DELETE_AREA', id }),

			// Area Vertices
			updateAreaPoint: (id, index, coordinates) => dispatch({ type: 'UPDATE_AREA_POINT', id, index, coordinates }),

			appendAreaPoint: (id, coordinates) => dispatch({ type: 'APPEND_AREA_POINT', id, coordinates }),

			insertAreaPoint: (id, index, coordinates) => dispatch({ type: 'INSERT_AREA_POINT', id, index, coordinates }),

			deleteAreaPoint: (id, index) => dispatch({ type: 'DELETE_AREA_POINT', id, index }),

			// --- OVERLAYS (The Complex Logic) ---
			addOverlay: (overlay) => dispatch({ type: 'ADD_OVERLAY', payload: overlay }),

			updateOverlay: (id, updates) => dispatch({ type: 'UPDATE_OVERLAY', id, updates }),

			deleteOverlay: (id) => dispatch({ type: 'DELETE_OVERLAY', id }),
			openContextMenu: (payload) => dispatch({ type: 'OPEN_CONTEXT_MENU', payload }),
			closeContextMenu: () => dispatch({ type: 'CLOSE_CONTEXT_MENU' }),

			updateMapConfig: (updates) => dispatch({ type: 'UPDATE_MAP_CONFIG', updates }),
			updateViewport: (center, zoom) => dispatch({ type: 'UPDATE_VIEWPORT', payload: { center, zoom } }),

			updateFogConfig: (updates) => dispatch({ type: 'UPDATE_FOG_CONFIG', updates }),
			addFogShape: (shape) => dispatch({ type: 'ADD_FOG_SHAPE', payload: shape }),
			updateFogShape: (id, updates) => dispatch({ type: 'UPDATE_FOG_SHAPE', id, updates }),
			deleteFogShape: (id) => dispatch({ type: 'DELETE_FOG_SHAPE', id }),
		}),
		[dispatch]
	);
};
