import { lazy, Suspense, useState } from 'react';
import { Link } from 'react-router-dom';
import { routes } from '@/app/routes';
import { useQuery } from '@tanstack/react-query';
import { useCampaign } from '@/features/campaign/CampaignContext';
import { fetchCampaignMaps, fetchEditableMap } from '@/features/atlas/api/mapService';
import { Map as MapIcon, Loader2, Edit3, ArrowLeft } from 'lucide-react';
import Button from '@/shared/components/ui/Button';

import { ADMIN_HEADER_CLASS } from '@/features/admin/components/AdminFormStyles';

const AtlasEditor = lazy(() => import('../atlas-editor/AtlasEditor'));
export default function MapManagerPage() {
	const { campaignId } = useCampaign();
	return <CampaignMaps campaignId={campaignId} key={campaignId} />;
}
function CampaignMaps({ campaignId }) {
	const [selectedMap, setSelectedMap] = useState(null);
	// Opening a map fetches its full data on demand; that one-off load keeps its own
	// flag, separate from the list query below.
	const [isOpening, setIsOpening] = useState(false);

	// The map list is server state, so it lives in the query cache rather than in a
	// hand-rolled effect. Keyed by campaign; disabled until one is selected.
	const {
		data: maps = [],
		isLoading,
		error,
		refetch,
	} = useQuery({
		queryKey: ['campaign_maps', campaignId],
		queryFn: () => fetchCampaignMaps(campaignId),
		enabled: !!campaignId,
	});

	// Load full map details when selected. Left imperative: it is triggered by a
	// click on a specific row, not derived from render state.
	const handleSelect = async (mapSummary) => {
		setIsOpening(true);
		try {
			setSelectedMap(await fetchEditableMap(campaignId, mapSummary.id));
		} catch (e) {
			alert(e.message);
		} finally {
			setIsOpening(false);
		}
	};

	// --- RENDER: EDITOR MODE ---
	if (selectedMap) {
		return (
			<div className='h-[100vh] flex flex-col'>
				<div className='bg-background border-b border-border p-2 flex items-center gap-4'>
					<Button variant='ghost' size='sm' icon={ArrowLeft} onClick={() => setSelectedMap(null)}>
						Back to List
					</Button>
					<span className='font-bold font-serif text-lg'>{selectedMap.config?.label || selectedMap.key}</span>
				</div>
				<div className='flex-1 overflow-hidden relative'>
					<Suspense fallback={<p role='status'>Loading editor...</p>}>
						<AtlasEditor initialData={selectedMap} />
					</Suspense>
				</div>
			</div>
		);
	}

	// --- RENDER: LIST MODE ---
	return (
		<div className='max-w-5xl mx-auto p-4 sm:p-8 space-y-6'>
			<h1 className={ADMIN_HEADER_CLASS}>
				<span className='flex items-center gap-2'>
					<MapIcon className='text-primary' /> Atlas Manager
				</span>
			</h1>
			<div className='flex flex-wrap gap-3 justify-between items-center text-sm'>
				<p className='text-muted-foreground'>
					Select a world map to edit layers. Edit tactical maps inside their entries.
				</p>
				<Link
					className='rounded-md bg-primary text-primary-foreground px-3 py-2 font-semibold'
					to={routes.admin.manage('map')}>
					New map
				</Link>
			</div>

			{(isLoading || isOpening) && (
				<div className='text-center py-10'>
					<Loader2 className='animate-spin mx-auto' />
				</div>
			)}

			<div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'>
				{!isLoading &&
					maps.map((m) => (
						<article key={m.id} className='rounded-xl border border-border bg-card overflow-hidden'>
							<button
								disabled={isOpening}
								onClick={() => handleSelect(m)}
								className='group flex w-full flex-col items-start p-4 hover:bg-primary/5 hover:shadow-md transition-all text-left'>
								<div className='w-full flex justify-between items-start mb-2'>
									<span className='text-[10px] font-mono bg-muted px-2 py-1 rounded text-muted-foreground group-hover:text-primary transition-colors'>
										{m.key}
									</span>
									<Edit3 size={16} className='text-muted-foreground transition-opacity text-primary' />
								</div>
								<h3 className='font-bold text-lg'>{m.title}</h3>
							</button>
							<div className='flex justify-between px-4 py-3 border-t border-border text-sm text-primary'>
								<Link to={routes.campaign.atlas(campaignId, m.key)}>View map</Link>
								{m.local ? (
									<span className='text-muted-foreground'>Local edits only</span>
								) : (
									<Link to={routes.admin.manage('map', m.id)}>Map settings</Link>
								)}
							</div>
						</article>
					))}
			</div>

			{error && (
				<p role='alert'>
					Could not load maps. <button onClick={() => refetch()}>Retry</button>
				</p>
			)}
			{!error && !isLoading && maps.length === 0 && (
				<div className='text-center py-20 text-muted-foreground italic border-2 border-dashed border-border rounded-xl'>
					Create your first world map to start placing markers.
				</div>
			)}
			<details className='border-t border-border pt-4 text-sm text-muted-foreground'>
				<summary className='cursor-pointer'>Legacy import</summary>
				<p className='my-3'>Importing local files can overwrite existing maps.</p>
				<Link className='underline' to={routes.admin.migrationTool()}>
					Open migration tool
				</Link>
			</details>
		</div>
	);
}
