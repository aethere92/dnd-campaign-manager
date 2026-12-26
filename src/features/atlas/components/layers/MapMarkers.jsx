import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/shared/api/supabaseClient';
import { Marker, Popup, useMap } from 'react-leaflet';
import { ArrowRight, BookOpen, Map as MapIcon } from 'lucide-react';
import { useNavigate, useLocation, useParams } from 'react-router-dom';
import { routes } from '@/app/routes';
import { clsx } from 'clsx';
import { markerDestination } from '../../utils/mapSource';
import { memo, useMemo } from 'react';
import { resolveMarkerIcon } from '@/features/atlas/utils/markerUtils';
import { useEntityIndex } from '@/features/smart-text/hooks/useEntityIndex';
import { getEntityConfig } from '@/domain/entity/config/entityConfig';
import { resolveImageUrl } from '@/shared/utils/imageUtils';
import { parseAttributes } from '@/domain/entity/utils/attributeParser';
import { getAttributeValue } from '@/domain/entity/utils/attributeParser';

export const MapMarkers = ({ markers }) => {
	const { list } = useEntityIndex();
	const ids = markers
		.filter((m) => m.sourceCampaign && m.entityId)
		.map((m) => m.entityId)
		.sort();
	const { data: shared } = useQuery({
		queryKey: ['atlas', 'shared-entries', ids],
		enabled: ids.length > 0,
		staleTime: 300000,
		queryFn: async () => {
			const { data, error } = await supabase
				.from('entity_complete_view')
				.select('id,campaign_id,type,description,attributes')
				.in('id', ids);
			if (error) throw error;
			return Object.fromEntries(data.map((row) => [row.campaign_id + ':' + row.id, row]));
		},
	});
	const { byName, byId } = useMemo(() => {
		const lookup = new Map();
		for (const entity of list) {
			const key = entity.name?.toLowerCase();
			if (key && !lookup.has(key)) lookup.set(key, entity);
		}
		return { byName: lookup, byId: new Map(list.map((e) => [e.id, e])) };
	}, [list]);

	return markers.map((marker) => (
		<MapMarker
			key={marker.id}
			marker={marker}
			entityMatch={
				marker.sourceCampaign
					? marker.sourceType && marker.entityId
						? (shared?.[marker.sourceCampaign + ':' + marker.entityId] ?? {
								id: marker.entityId,
								type: marker.sourceType,
							})
						: null
					: marker.entityId === undefined
						? byName.get(marker.label?.toLowerCase())
						: byId.get(marker.entityId)
			}
		/>
	));
};

const MapMarker = memo(function MapMarker({ marker, entityMatch }) {
	const navigate = useNavigate();
	const map = useMap();
	const location = useLocation();

	const { campaignId, mapId } = useParams();
	const targetCampaign = marker.sourceCampaign || campaignId;
	const leafletIcon = useMemo(() => resolveMarkerIcon(marker), [marker]);
	const entityAttrs = entityMatch ? parseAttributes(entityMatch.attributes) : {};

	// Prepare Display Data (Merge Marker Data with Entity Data)
	const displayData = {
		title: marker.label,
		category:
			marker.category && marker.category !== 'default'
				? marker.category
				: entityMatch
					? entityMatch.type
					: 'Point of Interest',
		description: marker.description
			? marker.description
			: entityMatch
				? getAttributeValue(entityAttrs, ['summary', 'narrative']) || entityMatch.description
				: null,
		image: entityMatch ? resolveImageUrl(entityAttrs, 'background', entityMatch.id) : null,
	};

	const entityConfig = entityMatch ? getEntityConfig(entityMatch.type) : null;

	// --- Handlers ---

	const handleWikiNav = (e) => {
		e.stopPropagation();
		if (entityMatch) {
			navigate(routes.campaign.wikiEntity(targetCampaign, entityMatch.type, entityMatch.id));
		}
	};

	const handleMapNav = (e) => {
		e.stopPropagation();
		if (marker.mapLink) {
			navigate(markerDestination(routes.campaign.atlas(targetCampaign, marker.mapLink), marker));
		}
	};

	if (marker.cartography === 'atlas-link' && marker.mapLink) {
		const enter = () => {
			const origin = location.state?.atlasOrigin;
			if (marker.returnToOrigin && origin?.campaignId && origin.mapId) {
				navigate(routes.campaign.atlas(origin.campaignId, origin.mapId) + (origin.search || ''));
				return;
			}
			navigate(markerDestination(routes.campaign.atlas(targetCampaign, marker.mapLink), marker), {
				state: marker.returnToOrigin
					? null
					: {
							atlasOrigin: {
								campaignId,
								mapId,
								search:
									'?' + new URLSearchParams({ lat: map.getCenter().lat, lng: map.getCenter().lng, z: map.getZoom() }),
							},
						},
			});
		};
		return (
			<Marker
				position={marker.position}
				icon={leafletIcon}
				title={marker.description || marker.label}
				zIndexOffset={800}
				eventHandlers={{
					click: enter,
					keydown: (e) => {
						if (e.originalEvent.key === 'Enter' || e.originalEvent.key === ' ') {
							e.originalEvent.preventDefault();
							enter();
						}
					},
				}}
			/>
		);
	}
	return (
		<Marker position={marker.position} icon={leafletIcon}>
			<Popup className='custom-popup-clean' closeButton={false}>
				<div className='flex flex-col w-full font-sans bg-background rounded-lg overflow-hidden border border-border shadow-sm'>
					{/* Header Image */}
					{displayData.image && (
						<div className='h-24 w-full relative bg-muted'>
							<img src={displayData.image} alt={displayData.title} className='w-full h-full object-cover' />
							<div className='absolute inset-0 bg-gradient-to-t from-[var(--background)] via-[var(--background)]/80 via-30% to-transparent pointer-events-none' />
						</div>
					)}

					{/* Content Body */}
					<div className={clsx('px-4 pb-3', displayData.image ? 'pt-2 -mt-8 relative z-10' : 'pt-4')}>
						<div className='flex items-start justify-between gap-2'>
							<div>
								<span
									className={clsx(
										'text-[10px] font-bold uppercase tracking-wider block mb-0.5',
										entityConfig ? entityConfig.tailwind.text : 'text-muted-foreground'
									)}>
									{displayData.category}
								</span>
								<h3 className='font-serif font-bold text-lg leading-tight text-foreground drop-shadow-sm'>
									{displayData.title}
								</h3>
							</div>
							{entityConfig && (
								<div
									className={clsx(
										'p-1.5 rounded-md border shrink-0 bg-background/80 backdrop-blur-sm',
										entityConfig.tailwind.border,
										entityConfig.tailwind.text
									)}>
									<entityConfig.icon size={14} />
								</div>
							)}
						</div>

						{displayData.description && (
							<>
								<div className='h-px w-full bg-border/50 my-3' />
								<div className='text-xs text-muted-foreground leading-relaxed max-h-32 overflow-y-auto custom-scrollbar'>
									{displayData.description}
								</div>
							</>
						)}
					</div>

					{/* Actions Footer */}
					{(marker.mapLink || entityMatch) && (
						<div className='bg-muted/50 p-2 border-t border-border flex flex-col gap-1'>
							{/* Action: Enter Sub-Map */}
							{marker.mapLink && (
								<button
									onClick={handleMapNav}
									className='w-full flex items-center justify-between px-3 py-1.5 rounded hover:bg-primary/10 text-primary transition-colors text-xs font-bold uppercase tracking-wide group'>
									<span className='flex items-center gap-2'>
										<MapIcon size={12} /> Enter Location
									</span>
									<ArrowRight size={12} className='group-hover:translate-x-1 transition-transform' />
								</button>
							)}

							{/* Action: Open Wiki */}
							{entityMatch && (
								<button
									onClick={handleWikiNav}
									className='w-full flex items-center justify-between px-3 py-1.5 rounded hover:bg-background text-muted-foreground hover:text-foreground transition-colors text-xs font-semibold group'>
									<span className='flex items-center gap-2'>
										<BookOpen size={12} /> View Encyclopedia
									</span>
									<ArrowRight size={12} className='opacity-0 group-hover:opacity-100 transition-opacity' />
								</button>
							)}
						</div>
					)}
				</div>
			</Popup>
		</Marker>
	);
});
