import { useParams } from 'react-router-dom';
// features/atlas/MapPage.jsx
import { AtlasProvider } from './context/AtlasContext';
import { MapCanvas } from './components/MapCanvas';
import { AtlasSidebar } from './components/AtlasSidebar';

export default function MapPage() {
	const { campaignId, mapId } = useParams();
	return (
		<AtlasProvider key={campaignId + '/' + mapId}>
			<div className='flex h-full w-full relative overflow-hidden bg-background'>
				<MapCanvas />
				<AtlasSidebar />
			</div>
		</AtlasProvider>
	);
}
