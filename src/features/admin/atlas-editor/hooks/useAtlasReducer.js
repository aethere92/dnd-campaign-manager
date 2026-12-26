import { useReducer } from 'react';

const initialState = {
	markers: [],
	bulk: [],
	queue: [],
	border: null,
	paths: [],
	areas: [],
	overlays: [],
	selection: null, // { type, id, index? }
	mode: 'select', // 'select' | 'draw'
	activeTool: 'select',
	isSaving: false,
	visibility: {
		markers: true,
		paths: true,
		areas: true,
		overlays: true,
		fog: true,
	},
	contextMenu: null, // { type: 'map'|'entity', position: {x,y}, latlng: {lat,lng}, target: {type, id, ...data} }
	mapId: null,
	mapConfig: null,
	viewport: { center: [0, 0], zoom: 0 },
	fog: {
		enabled: false,
		opacity: 0.9,
		color: '#1a1d21', // Dark charcoal
		edgeSoftness: 20, // px
		invert: false, // false = Shroud (Cut holes), true = Cloud (Add patches)
		shapes: [], // { id, points: [[lat,lng],...] }
	},
};

const reducer = (state, action) => {
	switch (action.type) {
		// ==========================================
		// GLOBAL / UI STATE
		// ==========================================
		case 'INIT_DATA':
			return { ...state, ...action.payload, history: [], gesture: null };

		case 'SET_MODE':
			return {
				...state,
				mode: action.payload,
				contextMenu: null, // Close menu on mode change
			};

		case 'UPDATE_MAP_CONFIG':
			return {
				...state,
				mapConfig: {
					...state.mapConfig,
					...action.updates,
				},
			};

		case 'UPDATE_VIEWPORT':
			if (state.viewport.zoom === action.payload.zoom && action.payload.center.equals?.(state.viewport.center))
				return state;
			return { ...state, viewport: action.payload };

		case 'QUEUE':
			return { ...state, queue: action.items };
		case 'BORDER':
			return { ...state, border: action.value, mode: 'select' };
		case 'SET_BULK':
			return { ...state, bulk: action.ids };
		case 'TOGGLE_PIN':
			return {
				...state,
				bulk: state.bulk.includes(action.id) ? state.bulk.filter((id) => id !== action.id) : [...state.bulk, action.id],
			};
		case 'STYLE_PINS': {
			const ids = new Set(state.bulk);
			return { ...state, markers: state.markers.map((m) => (ids.has(m._id) ? { ...m, ...action.style } : m)) };
		}
		case 'SET_TOOL':
			return {
				...state,
				activeTool: action.payload,
				bulk: [],
				queue: [],
				border: null,
				visibility: {
					...state.visibility,
					...(['bulk', 'linked', 'markers', 'text'].includes(action.payload)
						? { markers: true }
						: ['areas', 'paths', 'overlays', 'fog'].includes(action.payload)
							? { [action.payload]: true }
							: {}),
				},
				selection: null,
				mode: 'select',
				contextMenu: null,
			};

		case 'SELECT_ITEM':
			return {
				...state,
				selection: action.payload,
				border: null,
				activeTool:
					action.payload &&
					!['select', action.payload.type + 's'].includes(state.activeTool) &&
					!(state.activeTool === 'fog' && action.payload.type === 'fog') &&
					!(state.activeTool === 'text' && action.payload.type === 'marker')
						? 'select'
						: state.activeTool,
				mode: 'select', // Reset draw mode on select
				contextMenu: null,
			};

		case 'TOGGLE_VISIBILITY':
			return {
				...state,
				visibility: {
					...state.visibility,
					[action.payload]: !state.visibility[action.payload],
				},
				contextMenu: null,
			};

		case 'SET_SAVING':
			return { ...state, isSaving: action.payload };

		// --- CONTEXT MENU ---
		case 'OPEN_CONTEXT_MENU':
			return { ...state, contextMenu: action.payload };

		case 'CLOSE_CONTEXT_MENU':
			return state.contextMenu ? { ...state, contextMenu: null } : state;

		// ==========================================
		// MARKERS
		// ==========================================
		case 'PLACE_LINK': {
			const [entry, ...queue] = state.queue;
			if (!entry) return state;
			return {
				...state,
				queue,
				markers: [...state.markers, { ...entry, ...action.point, _id: action.id, visibleOnLoad: true }],
			};
		}
		case 'ADD_MARKER':
			return {
				...state,
				markers: [...state.markers, action.payload],
				selection: { type: 'marker', id: action.payload._id },
				contextMenu: null,
			};
		case 'UPDATE_MARKER':
			return {
				...state,
				markers: state.markers.map((m) => (m._id === action.id ? { ...m, ...action.updates } : m)),
			};
		case 'DELETE_MARKER':
			return {
				...state,
				markers: state.markers.filter((m) => m._id !== action.id),
				selection: state.selection?.id === action.id ? null : state.selection,
				contextMenu: null,
			};

		// ==========================================
		// PATHS
		// ==========================================
		case 'ADD_PATH':
			return {
				...state,
				paths: [...state.paths, { ...action.payload, visibleOnLoad: false }],
				selection: { type: 'path', id: action.payload._id },
				mode: 'draw', // Auto enter draw mode
				contextMenu: null,
			};
		case 'UPDATE_PATH':
			return {
				...state,
				paths: state.paths.map((p) => (p._id === action.id ? { ...p, ...action.updates } : p)),
			};
		case 'DELETE_PATH':
			return {
				...state,
				paths: state.paths.filter((p) => p._id !== action.id),
				selection: state.selection?.id === action.id ? null : state.selection,
				contextMenu: null,
			};
		case 'UPDATE_PATH_POINT':
			return {
				...state,
				paths: state.paths.map((p) => {
					if (p._id !== action.id) return p;
					const newPoints = [...p.points];
					newPoints[action.index] = { ...newPoints[action.index], ...action.updates };
					return { ...p, points: newPoints };
				}),
			};
		case 'APPEND_PATH_POINT':
			return {
				...state,
				paths: state.paths.map((p) => {
					if (p._id !== action.id) return p;
					return { ...p, points: [...p.points, { coordinates: action.coordinates, text: '' }] };
				}),
			};
		case 'INSERT_PATH_POINT':
			return {
				...state,
				paths: state.paths.map((p) => {
					if (p._id !== action.id) return p;
					const newPoints = [...p.points];
					newPoints.splice(action.index, 0, { coordinates: action.coordinates, text: '' });
					return { ...p, points: newPoints };
				}),
			};
		case 'DELETE_PATH_POINT':
			return {
				...state,
				paths: state.paths.map((p) => {
					if (p._id !== action.id) return p;
					const newPoints = p.points.filter((_, i) => i !== action.index);
					return { ...p, points: newPoints };
				}),
			};

		// ==========================================
		// AREAS (REGIONS)
		// ==========================================
		case 'ADD_AREA': {
			const areaDefaults = {
				lineColor: '#d97706',
				weight: 2,
				borderStyle: 'solid',
				fillType: 'solid',
				interiorColor: '#ff0000',
				fillOpacity: 0.2,
				labelDisplay: 'always',
				labelColor: '#ffffff',
				fontSize: 16,
				paddingX: 8,
				paddingY: 4,
				labelBgColor: '#000000',
				labelBgOpacity: 0,
				labelRadius: 4,
				labelHasBorder: false,
				labelBorderColor: '#ffffff',
				visibleOnLoad: false,
			};

			return {
				...state,
				areas: [...state.areas, { ...areaDefaults, ...action.payload }],
				selection: { type: 'area', id: action.payload._id },
				mode: 'draw',
				contextMenu: null,
			};
		}
		case 'UPDATE_AREA':
			return {
				...state,
				areas: state.areas.map((a) => (a._id === action.id ? { ...a, ...action.updates } : a)),
			};
		case 'DELETE_AREA':
			return {
				...state,
				border: null,
				areas: state.areas.filter((a) => a._id !== action.id),
				selection: state.selection?.id === action.id ? null : state.selection,
				contextMenu: null,
			};
		case 'UPDATE_AREA_POINT':
			return {
				...state,
				areas: state.areas.map((a) => {
					if (a._id !== action.id) return a;
					const newPoints = [...a.points];
					newPoints[action.index] = { ...newPoints[action.index], coordinates: action.coordinates };
					return { ...a, points: newPoints };
				}),
			};
		case 'APPEND_AREA_POINT':
			return {
				...state,
				areas: state.areas.map((a) => {
					if (a._id !== action.id) return a;
					return { ...a, points: [...a.points, { coordinates: action.coordinates }] };
				}),
			};
		case 'INSERT_AREA_POINT':
			return {
				...state,
				areas: state.areas.map((a) => {
					if (a._id !== action.id) return a;
					const newPoints = [...a.points];
					newPoints.splice(action.index + 1, 0, { coordinates: action.coordinates });
					return { ...a, points: newPoints };
				}),
			};
		case 'DELETE_AREA_POINT':
			return {
				...state,
				areas: state.areas.map((a) => {
					if (a._id !== action.id) return a;
					return { ...a, points: a.points.filter((_, i) => i !== action.index) };
				}),
			};

		// ==========================================
		// OVERLAYS
		// ==========================================
		case 'ADD_OVERLAY':
			return {
				...state,
				overlays: [...state.overlays, { ...action.payload, visibleOnLoad: false }],
				selection: { type: 'overlay', id: action.payload._id },
				contextMenu: null,
			};
		case 'UPDATE_OVERLAY':
			return {
				...state,
				overlays: state.overlays.map((o) => (o._id === action.id ? { ...o, ...action.updates } : o)),
			};
		case 'DELETE_OVERLAY':
			return {
				...state,
				overlays: state.overlays.filter((o) => o._id !== action.id),
				selection: state.selection?.id === action.id ? null : state.selection,
				contextMenu: null,
			};

		// ===========================================
		// FOG OF WAR
		// ===========================================

		// --- FOG ACTIONS ---
		case 'UPDATE_FOG_CONFIG':
			return {
				...state,
				fog: { ...state.fog, ...action.updates },
			};
		case 'ADD_FOG_SHAPE':
			return {
				...state,
				fog: {
					...state.fog,
					shapes: [...state.fog.shapes, action.payload],
				},
				// Auto-select the new shape to allow immediate drawing
				selection: { type: 'fog', id: action.payload.id, data: action.payload },
				mode: 'draw',
			};
		case 'UPDATE_FOG_SHAPE':
			return {
				...state,
				fog: {
					...state.fog,
					shapes: state.fog.shapes.map((s) => (s.id === action.id ? { ...s, ...action.updates } : s)),
				},
				// Keep selection in sync so drawing continues smoothly
				selection:
					state.selection?.id === action.id
						? { ...state.selection, data: { ...state.selection.data, ...action.updates } }
						: state.selection,
			};
		case 'DELETE_FOG_SHAPE':
			return {
				...state,
				fog: {
					...state.fog,
					shapes: state.fog.shapes.filter((s) => s.id !== action.id),
				},
				selection: null,
			};

		default:
			return state;
	}
};

const dataKeys = ['markers', 'areas', 'paths', 'overlays', 'fog', 'mapConfig'];
const snapshot = (s) => Object.fromEntries(dataKeys.map((key) => [key, s[key]]));
export function withHistory(state, action) {
	const history = state.history ?? [];
	if (action.type === 'BEGIN_GESTURE') return { ...state, gesture: 'start' };
	if (action.type === 'END_GESTURE') return { ...state, gesture: null };
	if (action.type === 'UNDO') {
		if (!history.length) return state;
		return {
			...state,
			...history.at(-1),
			history: history.slice(0, -1),
			gesture: null,
			selection: null,
			mode: 'select',
			bulk: [],
			border: null,
			queue: [],
			contextMenu: null,
		};
	}
	const next = reducer(state, action);
	if (!dataKeys.some((key) => state[key] !== next[key]) || action.type === 'INIT_DATA') return next;
	if (state.gesture === 'moving') return next;
	return { ...next, gesture: state.gesture ? 'moving' : null, history: [...history.slice(-39), snapshot(state)] };
}

export const useAtlasReducer = (preloadedState) => {
	// Merge defaults with any loaded DB data
	const effectiveState = { ...initialState, ...preloadedState };

	const [state, dispatch] = useReducer(withHistory, effectiveState);
	return [state, dispatch];
};
