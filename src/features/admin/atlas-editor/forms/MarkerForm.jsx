import { useState } from 'react';
import { drawings } from '@/features/atlas/utils/handDrawn';
import { useAtlasEditor } from '../AtlasEditorContext';
import Header from '../components/InspectorHeader';
import { useQuery } from '@tanstack/react-query';
import { EntryPicker } from './PinTools';
import {
	MapPin,
	Circle,
	Image as ImageIcon,
	Type,
	Minus,
	Plus,
	Tag,
	Palette,
	RotateCw,
	ExternalLink,
	Clipboard,
} from 'lucide-react';
import { ADMIN_INPUT_CLASS } from '@/features/admin/components/AdminFormStyles';
import SmartColorPicker from '@/features/admin/components/SmartColorPicker';
import ShapeSelector from '../components/ShapeSelector';
import VisualIconPicker from '../components/VisualIconPicker';
import TileSelector from '../components/TileSelector';
import { useCampaign } from '@/features/campaign/CampaignContext';
import { fetchCampaignMaps } from '@/features/atlas/api/mapService';
import clsx from 'clsx';

const LABEL_CLASS = 'text-xs font-medium text-muted-foreground mb-1.5 block tracking-wide';

export default function MarkerForm({ data, onChange, onDelete, onClose }) {
	const drawn = Object.hasOwn(drawings, data.cartography);
	const [filter, setFilter] = useState('');
	const {
		state: { mapId },
	} = useAtlasEditor();
	const [tab, setTab] = useState('Details');
	const { campaignId } = useCampaign();
	const { data: mapOptions = [] } = useQuery({
		queryKey: ['campaign_maps', data.sourceCampaign || campaignId],
		queryFn: () => fetchCampaignMaps(data.sourceCampaign || campaignId),
		enabled: !!campaignId,
		staleTime: 60000,
	});

	const safeData = {
		label: '',
		color: '#d97706',
		variant: 'large',
		shape: 'pin',
		icon: 'MapPin',
		category: 'default',
		labelDisplay: 'hover',
		scale: 1,
		mapLink: '',
		// Text Specifics
		labelBgColor: '#000000',
		labelBgOpacity: 0,
		labelRadius: 4,
		labelHasBorder: false,
		labelBorderColor: '#ffffff',
		textRotation: 0,
		paddingX: 8,
		paddingY: 4,
		targetLat: 0,
		targetLng: 0,
		targetZoom: 2,
		...data,
	};

	// Helper to handle coordinate pasting
	const handlePasteCoords = async () => {
		try {
			const text = await navigator.clipboard.readText();
			// Matches formats like "-123.45, 67.89" or "Lat: -123.45 Lng: 67.89"
			const matches = text.match(/([-+]?\d*\.?\d+)/g);
			if (matches && matches.length >= 2) {
				onChange('targetLat', parseFloat(matches[0]));
				onChange('targetLng', parseFloat(matches[1]));
			} else {
				alert('Could not parse coordinates from clipboard. Expected format: "Lat, Lng"');
			}
		} catch (err) {
			console.error('Failed to read clipboard', err);
		}
	};

	// Helper for inputs to allow typing negatives without NaN issues
	const handleNumInput = (field, val) => {
		// Pass raw value to state to allow "-" character while typing
		onChange(field, val);
	};

	const handleNumBlur = (field, val) => {
		// On blur, sanitize to number
		const num = parseFloat(val);
		onChange(field, isNaN(num) ? 0 : num);
	};

	return (
		<div className='flex flex-col h-full bg-muted/10 w-full'>
			<Header title={safeData.variant === 'text' ? 'Label' : 'Marker'} onDelete={onDelete} onClose={onClose} />

			<div className='p-4 space-y-3 shrink-0'>
				<div className='flex items-center gap-2'>
					<span className='w-3 h-3 shrink-0 rounded-full' style={{ backgroundColor: safeData.color }} />
					<input
						className='w-full bg-card border border-border rounded-lg px-3 py-2 text-sm font-bold focus:outline-none focus:ring-1 focus:ring-primary'
						value={safeData.label}
						onChange={(e) => onChange('label', e.target.value)}
						placeholder='Marker Name...'
					/>
				</div>
				<div className='atlas-tabs'>
					{['Details', 'Style', 'Destination'].map((name) => (
						<button type='button' key={name} aria-pressed={tab === name} onClick={() => setTab(name)}>
							{name}
						</button>
					))}
				</div>
			</div>
			<div key={tab} className='px-4 pb-5 flex-1 overflow-y-auto custom-scrollbar space-y-4'>
				{tab === 'Details' && (
					<>
						<div>
							<label className={LABEL_CLASS}>Category</label>
							<div className='flex items-center gap-2 px-3 py-1.5 bg-card border border-border rounded-lg'>
								<Tag size={12} className='text-muted-foreground' />
								<select
									className='bg-transparent text-xs w-full focus:outline-none text-muted-foreground font-medium'
									value={safeData.category}
									onChange={(e) => onChange('category', e.target.value)}>
									<option value='default'>Default</option>
									<option value='locations'>Locations</option>
									<option value='cities'>Cities</option>
									<option value='npcs'>NPCs</option>
									<option value='shops'>Shops</option>
									<option value='pois'>Points of Interest</option>
									<option value='quests'>Quests</option>
									<option value='encounters'>Encounters</option>
								</select>
							</div>
						</div>
						{safeData.variant !== 'text' && (
							<>
								<div className='space-y-2'>
									<label className={LABEL_CLASS}>Label Display</label>
									<select
										className={ADMIN_INPUT_CLASS}
										value={safeData.labelDisplay}
										onChange={(e) => onChange('labelDisplay', e.target.value)}>
										<option value='always'>Always Visible</option>
										<option value='hover'>On Hover</option>
										<option value='none'>Hidden</option>
									</select>
								</div>
								<EntryPicker data={data} onChange={onChange} />
							</>
						)}
						<label className='flex justify-between items-center py-3 border-t border-border text-sm'>
							Show on load
							<input
								className='accent-primary size-4'
								type='checkbox'
								checked={data.visibleOnLoad ?? true}
								onChange={(e) => onChange('visibleOnLoad', e.target.checked)}
							/>
						</label>
					</>
				)}
				{tab === 'Style' && (
					<>
						<div className='space-y-2'>
							<div className='flex justify-between'>
								<label className={LABEL_CLASS}>Size / Scale</label>
								<span className='text-[10px] font-mono text-muted-foreground'>
									{Number(safeData.scale).toFixed(2)}x
								</span>
							</div>
							<div className='flex items-center gap-3 bg-muted/30 p-2 rounded-lg border border-border'>
								<button
									type='button'
									onClick={() => onChange('scale', Math.max(0.5, safeData.scale - 0.1))}
									className='p-1 hover:text-primary'>
									<Minus size={14} />
								</button>
								<input
									type='range'
									min='0.5'
									max='2.0'
									step='0.05'
									value={safeData.scale}
									onChange={(e) => onChange('scale', parseFloat(e.target.value))}
									className='flex-1 h-1.5 bg-muted rounded-lg appearance-none cursor-pointer accent-primary'
								/>
								<button
									type='button'
									onClick={() => onChange('scale', Math.min(2.0, safeData.scale + 0.1))}
									className='p-1 hover:text-primary'>
									<Plus size={14} />
								</button>
							</div>
						</div>

						<div className='space-y-2'>
							<label className={LABEL_CLASS}>Map style</label>
							<select
								aria-label='Map style'
								className={ADMIN_INPUT_CLASS}
								value={drawn ? 'handdrawn' : data.cartography || ''}
								onChange={(e) => {
									setFilter('');
									onChange('cartography', e.target.value === 'handdrawn' ? Object.keys(drawings)[0] : e.target.value);
								}}>
								<option value=''>Standard</option>
								{safeData.variant === 'text' ? (
									<>
										<option value='atlas-link'>Atlas button</option>
										<option value='ridge'>Mountain range</option>
										<option value='country'>Region</option>
										<option value='water'>Sea</option>
										<option value='pass'>Passage</option>
									</>
								) : (
									<>
										<option value='place'>Settlement</option>
										<option value='waypoint'>Waypoint</option>
										<option value='handdrawn'>Hand-drawn</option>
									</>
								)}
							</select>
						</div>
						{drawn && (
							<div className='space-y-2'>
								<label className={LABEL_CLASS}>Hand-drawn landmarks</label>
								{Object.keys(drawings).length > 6 && (
									<input
										type='search'
										aria-label='Search landmarks'
										className={ADMIN_INPUT_CLASS}
										placeholder='Search landmarks'
										value={filter}
										onChange={(e) => setFilter(e.target.value)}
									/>
								)}
								<div
									className='grid grid-cols-2 gap-2 max-h-72 overflow-y-auto'
									role='group'
									aria-label='Hand-drawn landmarks'>
									{Object.entries(drawings)
										.filter(([, label]) => label.toLowerCase().includes(filter.trim().toLowerCase()))
										.map(([id, label]) => (
											<button
												key={id}
												type='button'
												aria-pressed={data.cartography === id}
												onClick={() => onChange('cartography', id)}
												className={clsx(
													'flex flex-col items-center gap-1 rounded-lg border p-2 text-xs font-medium transition-colors',
													data.cartography === id
														? 'border-primary bg-primary/10 text-primary'
														: 'border-border bg-card hover:bg-muted'
												)}>
												<span className={'ink-' + id}>
													<span className='ink-symbol size-14' />
												</span>
												{label}
											</button>
										))}
								</div>
							</div>
						)}
						{data.cartography && safeData.variant === 'text' && (
							<label className='flex items-center gap-3 text-xs'>
								Rotation
								<input
									type='range'
									min='-180'
									max='180'
									value={safeData.textRotation}
									onChange={(e) => onChange('textRotation', e.target.valueAsNumber)}
								/>
								{safeData.textRotation}&deg;
							</label>
						)}
						{!data.cartography && (
							<>
								<div className='space-y-2'>
									<label className={LABEL_CLASS}>Appearance</label>
									<TileSelector
										value={safeData.variant}
										onChange={(v) => onChange('variant', v)}
										options={[
											{ value: 'large', label: 'Large', icon: MapPin },
											{ value: 'small', label: 'Small', icon: Circle },
											{ value: 'icon', label: 'Icon', icon: ImageIcon },
											{ value: 'text', label: 'Text', icon: Type },
										]}
									/>
								</div>

								{/* VISUAL SETTINGS */}

								{/* 1. SHAPE VARIANTS */}
								{['large', 'small'].includes(safeData.variant) && (
									<div className='space-y-4 bg-card p-4 rounded-xl border border-border'>
										<div className='space-y-2'>
											<label className={LABEL_CLASS}>Shape</label>
											<ShapeSelector
												value={safeData.shape}
												onChange={(v) => onChange('shape', v)}
												color={safeData.color}
											/>
										</div>
										<div className='h-px bg-border/50' />
										<div className='grid grid-cols-1 gap-4'>
											<div className='space-y-2'>
												<label className={LABEL_CLASS}>Color</label>
												<SmartColorPicker value={safeData.color} onChange={(v) => onChange('color', v)} />
											</div>
											{safeData.variant === 'large' && (
												<div className='space-y-2'>
													<label className={LABEL_CLASS}>Icon</label>
													<VisualIconPicker value={safeData.icon} onChange={(v) => onChange('icon', v)} />
												</div>
											)}
										</div>
									</div>
								)}

								{/* 2. ICON VARIANT */}
								{safeData.variant === 'icon' && (
									<div className='space-y-4 bg-card p-4 rounded-xl border border-border'>
										<div className='space-y-2'>
											<label className={LABEL_CLASS}>Select Icon</label>
											<VisualIconPicker value={safeData.icon} onChange={(v) => onChange('icon', v)} />
										</div>
										<div className='space-y-2'>
											<label className={LABEL_CLASS}>Tint Color</label>
											<SmartColorPicker value={safeData.color} onChange={(v) => onChange('color', v)} />
										</div>
									</div>
								)}

								{/* 3. TEXT VARIANT (RICH) */}
								{safeData.variant === 'text' && (
									<div className='space-y-4 bg-card p-4 rounded-xl border border-border'>
										<div className='space-y-2'>
											<div className='flex items-center gap-2 mb-2'>
												<Palette size={14} className='text-muted-foreground' />
												<label className={LABEL_CLASS} style={{ marginBottom: 0 }}>
													Text Color
												</label>
											</div>
											<SmartColorPicker value={safeData.color} onChange={(v) => onChange('color', v)} />
										</div>

										<div className='h-px bg-border/50' />

										{/* Padding Controls */}
										<div className='space-y-2'>
											<div className='flex justify-between items-center'>
												<span className='text-[10px] font-medium text-muted-foreground'>Padding</span>
											</div>
											<div className='flex gap-4 w-full flex-wrap'>
												<div className='flex-1 flex items-center gap-2'>
													<span className='text-[9px] text-muted-foreground font-bold'>HORZ</span>
													<input
														type='range'
														min='0'
														max='32'
														step='1'
														value={safeData.paddingX}
														onChange={(e) => onChange('paddingX', parseInt(e.target.value))}
														className='flex-1 h-1.5 bg-muted rounded-lg appearance-none cursor-pointer accent-primary'
													/>
												</div>
												<div className='flex-1 flex items-center gap-2'>
													<span className='text-[9px] text-muted-foreground font-bold'>VERT</span>
													<input
														type='range'
														min='0'
														max='32'
														step='1'
														value={safeData.paddingY}
														onChange={(e) => onChange('paddingY', parseInt(e.target.value))}
														className='flex-1 h-1.5 bg-muted rounded-lg appearance-none cursor-pointer accent-primary'
													/>
												</div>
											</div>
										</div>

										<div className='space-y-3'>
											<div className='flex justify-between items-center'>
												<span className='text-[10px] font-medium text-muted-foreground'>Background</span>
												<SmartColorPicker
													value={safeData.labelBgColor || '#000000'}
													onChange={(v) => onChange('labelBgColor', v)}
												/>
											</div>
											<div className='flex items-center gap-3'>
												<span className='text-[10px] font-medium text-muted-foreground w-12'>Opacity</span>
												<input
													type='range'
													min='0'
													max='1'
													step='0.1'
													value={safeData.labelBgOpacity ?? 0}
													onChange={(e) => onChange('labelBgOpacity', parseFloat(e.target.value))}
													className='flex-1 h-1.5 bg-muted rounded-lg appearance-none cursor-pointer accent-primary'
												/>
											</div>
										</div>

										<div className='h-px bg-border/50' />

										<div className='space-y-3'>
											<div className='flex items-center justify-between'>
												<span className='text-[10px] font-medium text-muted-foreground'>Border</span>
												<div className='flex items-center gap-2'>
													{safeData.labelHasBorder && (
														<SmartColorPicker
															value={safeData.labelBorderColor || safeData.color}
															onChange={(v) => onChange('labelBorderColor', v)}
														/>
													)}
													<button
														type='button'
														onClick={() => onChange('labelHasBorder', !safeData.labelHasBorder)}
														className={clsx(
															'w-8 h-4 rounded-full transition-colors relative border',
															safeData.labelHasBorder ? 'bg-primary border-primary' : 'bg-muted border-border'
														)}>
														<div
															className={clsx(
																'absolute top-0.5 bottom-0.5 w-3 bg-white rounded-full transition-all shadow-sm',
																safeData.labelHasBorder ? 'right-0.5' : 'left-0.5'
															)}
														/>
													</button>
												</div>
											</div>

											<div className='flex items-center gap-3'>
												<span className='text-[10px] font-medium text-muted-foreground w-12'>Radius</span>
												<input
													type='range'
													min='0'
													max='20'
													step='1'
													value={safeData.labelRadius ?? 4}
													onChange={(e) => onChange('labelRadius', parseInt(e.target.value))}
													className='flex-1 h-1.5 bg-muted rounded-lg appearance-none cursor-pointer accent-primary'
												/>
											</div>
										</div>

										<div className='h-px bg-border/50' />

										<div className='flex items-center gap-3'>
											<RotateCw size={14} className='text-muted-foreground' />
											<input
												type='range'
												min='0'
												max='360'
												step='5'
												value={safeData.textRotation ?? 0}
												onChange={(e) => onChange('textRotation', parseInt(e.target.value))}
												className='flex-1 h-1.5 bg-muted rounded-lg appearance-none cursor-pointer accent-primary'
											/>
											<span className='text-[10px] font-mono text-muted-foreground'>{safeData.textRotation}°</span>
										</div>
									</div>
								)}
							</>
						)}
					</>
				)}
				{tab === 'Destination' && (
					<>
						<div className='space-y-4'>
							<div className='space-y-2'>
								<label className={LABEL_CLASS}>Link to Map</label>
								<select
									className={ADMIN_INPUT_CLASS}
									value={safeData.mapLink || ''}
									onChange={(e) => onChange('mapLink', e.target.value)}>
									<option value=''>-- None --</option>
									{mapOptions
										.filter((m) => !m.local || m.replaceLocal || mapId?.startsWith('local-atlas:'))
										.map((m) => (
											<option key={m.key} value={m.key}>
												{m.title}
											</option>
										))}
								</select>
							</div>

							{/* TARGET VIEW */}
							{safeData.mapLink && (
								<div className='bg-background border border-border rounded-lg p-3 space-y-3'>
									<div className='flex items-center justify-between'>
										<div className='flex items-center gap-2 text-xs font-bold text-muted-foreground uppercase'>
											<ExternalLink size={12} /> Target Entry Point
										</div>
										<button
											type='button'
											onClick={handlePasteCoords}
											className='flex items-center gap-1 text-[9px] bg-primary/10 hover:bg-primary/20 text-primary px-2 py-1 rounded transition-colors uppercase font-bold'
											title='Paste [Lat, Lng] from clipboard'>
											<Clipboard size={10} /> Paste
										</button>
									</div>

									<div className='grid grid-cols-3 gap-2'>
										<div>
											<label className='text-[9px] text-muted-foreground block mb-0.5'>Lat</label>
											<input
												type='number'
												step='any'
												className={ADMIN_INPUT_CLASS}
												value={safeData.targetLat}
												onChange={(e) => handleNumInput('targetLat', e.target.value)}
												onBlur={(e) => handleNumBlur('targetLat', e.target.value)}
											/>
										</div>
										<div>
											<label className='text-[9px] text-muted-foreground block mb-0.5'>Lng</label>
											<input
												type='number'
												step='any'
												className={ADMIN_INPUT_CLASS}
												value={safeData.targetLng}
												onChange={(e) => handleNumInput('targetLng', e.target.value)}
												onBlur={(e) => handleNumBlur('targetLng', e.target.value)}
											/>
										</div>
										<div>
											<label className='text-[9px] text-muted-foreground block mb-0.5'>Zoom</label>
											<input
												type='number'
												step='1'
												max='8'
												className={ADMIN_INPUT_CLASS}
												value={safeData.targetZoom}
												onChange={(e) => onChange('targetZoom', parseInt(e.target.value) || 0)}
											/>
										</div>
									</div>
									<p className='text-[10px] text-muted-foreground'>
										Coordinates on the destination map where the camera will focus.
									</p>
								</div>
							)}
						</div>
					</>
				)}
			</div>
		</div>
	);
}
