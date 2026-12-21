import { createContext, useCallback, useContext, useMemo, useRef } from 'react';
import { useAtlasReducer } from './hooks/useAtlasReducer';
import { useAtlasActions } from './hooks/useAtlasActions';
import { normalizeMapData, serializeMapData } from '@/features/atlas/utils/atlasMapper';
import { updateMapData } from '@/features/atlas/api/mapService';

const AtlasEditorContext = createContext(null);

export const AtlasEditorProvider = ({ initialData, onSave, children }) => {
	const revision = useRef(initialData.updated_at);
	const normalizedInitialState = useMemo(() => {
		return {
			...normalizeMapData(initialData.data),
			mapId: initialData.id,
			mapConfig: initialData.config || {},
		};
	}, [initialData]);

	const [state, dispatch] = useAtlasReducer(normalizedInitialState);
	const actions = useAtlasActions(dispatch);

	// useCallback keyed on the state it serializes. Previously this was a plain
	// function excluded from the context value's useMemo deps, so consumers could
	// hold a saveMap closed over an older `state` and persist stale map data.
	const saveMap = useCallback(async () => {
		dispatch({ type: 'SET_SAVING', payload: true });
		try {
			const payload = serializeMapData(state, initialData.data);

			const configPayload = state.mapConfig;

			if (onSave) {
				await onSave(payload, configPayload);
			} else {
				revision.current = await updateMapData(state.mapId, payload, configPayload, revision.current);
				alert('Map saved successfully.');
			}
		} catch (e) {
			console.error(e);
			alert('Save failed: ' + e.message);
		} finally {
			dispatch({ type: 'SET_SAVING', payload: false });
		}
	}, [state, onSave, dispatch, initialData.data]);

	const value = useMemo(() => ({ state, dispatch, actions, saveMap }), [state, dispatch, actions, saveMap]);

	return <AtlasEditorContext.Provider value={value}>{children}</AtlasEditorContext.Provider>;
};

export const useAtlasEditor = () => {
	const ctx = useContext(AtlasEditorContext);
	if (!ctx) throw new Error('useAtlasEditor must be used within AtlasEditorProvider');
	return ctx;
};
