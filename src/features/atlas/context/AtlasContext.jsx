import { createContext, useContext, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { fetchMapByKey } from '../api/mapService';
import { useMapCanvas } from '../hooks/useMapCanvas';

const AtlasContext = createContext(null);

export function AtlasProvider({ children }) {
	const { campaignId, mapId } = useParams();
	const { data, isLoading, error, refetch } = useQuery({
		queryKey: ['atlas', campaignId, mapId],
		queryFn: () => fetchMapByKey(campaignId, mapId),
	});
	const layers = useMapCanvas(data);
	const [activeTab, setActiveTab] = useState('locations');
	const [flyToTarget, setTarget] = useState(null);
	const flyTo = (position) => {
		if (position) setTarget([...position]);
	};
	return (
		<AtlasContext.Provider
			value={{ ...layers, isLoading, error, refetch, activeTab, setActiveTab, flyTo, flyToTarget }}>
			{children}
		</AtlasContext.Provider>
	);
}

export function useAtlas() {
	const context = useContext(AtlasContext);
	if (!context) throw new Error('useAtlas must be used within AtlasProvider');
	return context;
}
