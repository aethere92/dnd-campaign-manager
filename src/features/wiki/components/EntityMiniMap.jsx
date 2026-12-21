/* --- FILE: features/wiki/components/EntityMiniMap.jsx --- */
import { useState, useRef, useMemo } from 'react';
import { MapSurface, FlyTo } from '@/features/atlas/components/MapSurface';
import { useMapImage } from '@/features/atlas/hooks/useMapImage';
import { Map as MapIcon, Maximize, Minimize, PanelLeftOpen, PanelLeftClose } from 'lucide-react';
import { clsx } from 'clsx';
import LoadingSpinner from '@/shared/components/ui/LoadingSpinner';
import { useFullscreen } from '@/shared/hooks/useFullscreen';

// REUSED ATLAS LOGIC
import { useMapCanvas } from '@/features/atlas/hooks/useMapCanvas';
import { parseMapData } from '@/features/atlas/utils/atlasMapper';

// REUSED ATLAS COMPONENTS
import { SidebarGroup } from '@/features/atlas/components/sidebar/SidebarGroup';
import { ReaderLayers } from '@/features/atlas/components/ReaderLayers';
import { SidebarItem } from '@/features/atlas/components/sidebar/SidebarItem';
const MiniSidebar = ({ isOpen, setIsOpen, viewModel, onFlyTo }) => {
	const {
		mapData: { sidebarGroups, fog },
		visibility,
		toggleItem,
		toggleGroup,
	} = viewModel;

	return (
		<div
			className={clsx(
				'absolute top-0 left-0 bottom-0 z-[500] flex flex-col transition-all duration-300 ease-in-out border-r border-border shadow-xl',
				isOpen ? 'w-64 bg-muted/95 backdrop-blur-sm' : 'w-0 overflow-hidden bg-transparent border-none'
			)}>
			{/* Header */}
			<div className='flex items-center justify-between p-3 border-b border-border/50 bg-muted shrink-0 h-12'>
				<span className='text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-2'>
					<MapIcon size={14} className='text-primary' />
					Map Layers
				</span>
				<button onClick={() => setIsOpen(false)} className='text-muted-foreground hover:text-foreground'>
					<PanelLeftClose size={16} />
				</button>
			</div>

			{/* Content */}
			<div className='flex-1 overflow-y-auto custom-scrollbar p-1 space-y-0.5'>
				{sidebarGroups.map((group) => (
					<SidebarGroup
						key={group.id}
						label={group.label}
						items={group.items}
						visibility={visibility}
						onToggleItem={toggleItem}
						onToggleGroup={toggleGroup}
						onFlyTo={onFlyTo}
					/>
				))}

				{fog.enabled && (
					<SidebarItem
						label='Fog of War'
						isVisible={visibility.fog}
						onToggle={() => toggleItem('fog')}
						onNavigate={() => {}}
					/>
				)}
				{!fog.enabled && sidebarGroups.length === 0 && (
					<div className='p-4 text-xs text-muted-foreground italic text-center'>No markers or paths found.</div>
				)}
			</div>
		</div>
	);
};

// ----------------------------------------------------------------------
// CONTENT WRAPPER
// ----------------------------------------------------------------------
const MiniMapContent = ({ data, bounds }) => {
	const [isSidebarOpen, setSidebarOpen] = useState(false); // Sidebar closed by default for minimap
	const [flyToTarget, setFlyToTarget] = useState(null);

	const vm = useMapCanvas(data, true);
	return (
		<>
			<FlyTo position={flyToTarget} zoom={3} />
			<ReaderLayers mapData={vm.mapData} visibility={vm.visibility} bounds={bounds} />
			{/* UI: Sidebar Toggle */}
			<div className='absolute top-3 left-3 z-[400]'>
				{!isSidebarOpen && (
					<button
						onClick={() => setSidebarOpen(true)}
						className='p-2 bg-background/90 backdrop-blur border border-border shadow-md rounded-md hover:bg-muted text-muted-foreground transition-colors'
						title='Open Layers'>
						<PanelLeftOpen size={18} />
					</button>
				)}
			</div>

			{/* UI: Sidebar */}
			<MiniSidebar
				isOpen={isSidebarOpen}
				setIsOpen={setSidebarOpen}
				viewModel={vm}
				onFlyTo={(pos) => pos && setFlyToTarget([...pos])}
			/>
		</>
	);
};

// ----------------------------------------------------------------------
// MAIN COMPONENT
// ----------------------------------------------------------------------
export const EntityMiniMap = ({ imageUrl, mapData }) => {
	const source = useMapImage(imageUrl);
	const containerRef = useRef(null);
	const { isFullscreen, toggle: toggleFullscreen } = useFullscreen(containerRef);

	// Normalize Data (parse string-or-object, then map to the render shape).
	const rawData = useMemo(() => parseMapData(mapData), [mapData]);

	if (!imageUrl) return null;
	const dimensions = source?.bounds;
	const aspectRatio = dimensions ? dimensions[1][1] / -dimensions[0][0] : 1.5;
	return (
		<div
			ref={containerRef}
			// CSS FIX:
			// 1. Removed "group" class -> Fixes hover ghosting
			// 2. Added "not-prose font-sans" -> Fixes styling interference
			className={clsx(
				'relative bg-background transition-all duration-300 not-prose font-sans text-foreground',
				isFullscreen ? 'h-screen w-screen p-0 m-0 fixed inset-0 z-[9999]' : 'mb-10'
			)}>
			{!isFullscreen && (
				<div className='flex items-center justify-between px-1'>
					<h3 className='font-serif text-lg mt-0 font-bold text-foreground mb-3 flex items-center gap-2'>
						<MapIcon size={16} className='text-primary' /> Tactical View
					</h3>
				</div>
			)}

			<div
				className={clsx(
					'relative overflow-hidden border border-border bg-dot-grid',
					isFullscreen ? 'h-full w-full rounded-none' : 'mx-auto w-full rounded-xl shadow-sm'
				)}
				style={isFullscreen ? undefined : { aspectRatio, maxWidth: `${85 * aspectRatio}svh` }}>
				{dimensions ? (
					<MapSurface source={source}>
						<MiniMapContent bounds={dimensions} data={rawData} />
					</MapSurface>
				) : (
					<div className='absolute inset-0 flex items-center justify-center text-muted-foreground'>
						{!source?.error ? <LoadingSpinner text='Loading Tactical Map...' /> : 'Error Loading Map'}
					</div>
				)}

				{/* Fullscreen Button */}
				<button
					onClick={toggleFullscreen}
					className='absolute top-4 right-4 z-[400] p-2.5 bg-background/90 backdrop-blur border border-border shadow-lg rounded-lg hover:bg-primary hover:text-white transition-colors text-foreground'
					title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}>
					{isFullscreen ? <Minimize size={20} /> : <Maximize size={20} />}
				</button>
			</div>
		</div>
	);
};
