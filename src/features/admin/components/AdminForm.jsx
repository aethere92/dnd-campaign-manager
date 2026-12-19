import { useLocation, useNavigate } from 'react-router-dom';
import { routes } from '@/app/routes';
import { useEffect, useState } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { useQueryClient } from '@tanstack/react-query';
import { getStrategy } from '@/features/admin/config/adminStrategies';
import { getTabsForType } from '@/features/admin/config/adminTabs';
import { useCampaign } from '@/features/campaign/CampaignContext';

import { createEntity, fetchRawEntity, updateEntity } from '@/features/admin/api/adminService';
import { invalidateEntityData } from '@/features/admin/api/invalidateEntityData';
import Button from '@/shared/components/ui/Button';
import { Zap } from 'lucide-react';

import { ADMIN_INPUT_CLASS, ADMIN_LABEL_CLASS, ADMIN_SECTION_CLASS, ADMIN_HEADER_CLASS } from './AdminFormStyles';

import EditorWorkspace from './EditorWorkspace';
import MarkdownEditor from '@/features/admin/components/MarkdownEditor';
import SmartImageInput from '@/features/admin/components/SmartImageInput';
import CustomAttributes from './CustomAttributes';
import StoragePathInput from './inputs/StoragePathInput';

import SessionEventManager from './SessionEventManager';
import QuestObjectiveManager from '@/features/admin/components/QuestObjectiveManager';
import RelationshipManager from '@/features/admin/components/RelationshipManager';
import EncounterManager from './EncounterManager';
import EncounterNarrativeManager from './EncounterNarrativeManager';
import TacticalMapManager from './TacticalMapManager';
import NarrativeSuggestionPanel from './NarrativeSuggestionPanel';
import CharacterStatsModal, { AbilityScores } from './CharacterStatsModal';

export default function AdminForm({ type, id, nav, library, entries }) {
	const strategy = getStrategy(type);
	const { campaignId, setCampaignId } = useCampaign();
	const queryClient = useQueryClient();
	const [isLoading, setIsLoading] = useState(false);
	const [isSaving, setIsSaving] = useState(false);
	const [mapKeys, setMapKeys] = useState([]);
	const navigate = useNavigate();
	const { state } = useLocation();
	const eventId = type === 'session' && id ? state?.eventId : null;
	const [activeTab, setActiveTab] = useState(eventId ? 'events' : 'details');
	const returnToPage = () =>
		navigate(state.origin, { replace: true, state: { eventId, graphMode: state.graphMode, entryId: state.entryId } });
	const [showStatsModal, setShowStatsModal] = useState(false);

	const tabs = getTabsForType(type, id);

	const {
		register,
		control,
		handleSubmit,
		reset,
		watch,
		setValue: setFormValue,
		formState: { errors, isDirty },
	} = useForm({
		defaultValues: {
			attributes: {},
			customAttributes: [],
			timeline: [],
		},
	});
	const setValue = (path, value, options = {}) => setFormValue(path, value, { shouldDirty: true, ...options });
	const { fields, append, remove, update } = useFieldArray({ control, name: 'customAttributes' });

	useEffect(() => {
		let current = true;
		const loadEntity = async () => {
			setIsLoading(true);
			try {
				if (!id) {
					reset({ attributes: {}, customAttributes: [], timeline: [] });
					setIsLoading(false);
					return;
				}
				const rawData = await fetchRawEntity(type, id);
				if (!current) return;
				if (type !== 'campaign' && rawData.campaign_id) setCampaignId(rawData.campaign_id);

				const definedKeys = strategy.defaultAttributes.map((a) => a.key);
				const standardAttrs = {};
				const customAttrs = [];

				(rawData.attributesList || []).forEach((attr) => {
					const key = attr.name;
					let value = attr.value;
					let dataType = 'string';

					if (typeof value === 'boolean' || value === 'true' || value === 'false') {
						dataType = 'boolean';
						value = String(value);
					} else if (typeof value === 'number') {
						dataType = 'number';
					} else if (Array.isArray(value)) {
						const isSimpleList = value.every((item) => ['string', 'number'].includes(typeof item));
						if (isSimpleList) {
							dataType = 'list';
							value = JSON.stringify(value);
						} else {
							dataType = 'json';
							value = JSON.stringify(value, null, 2);
						}
					} else if (typeof value === 'object' && value !== null) {
						dataType = Object.values(value).every((v) => ['string', 'number'].includes(typeof v)) ? 'map' : 'json';
						value = JSON.stringify(value, null, 2);
					}

					if (definedKeys.includes(key)) {
						if (!standardAttrs[key]) standardAttrs[key] = value;
					} else {
						customAttrs.push({ key, value, type: dataType });
					}
				});

				if (type === 'encounter' && !standardAttrs.timeline_mode) {
					standardAttrs.timeline_mode = 'Legacy Combat Log';
				}

				reset({
					...rawData,
					attributes: standardAttrs,
					customAttributes: customAttrs,
					timeline: rawData.timeline || [],
				});
			} catch (err) {
				console.error(err);
				alert('Error loading entity.');
			} finally {
				setIsLoading(false);
			}
		};
		loadEntity();
		return () => {
			current = false;
		};
	}, [type, id, reset, strategy, setCampaignId]);

	useEffect(() => {
		if (type === 'map' && campaignId) {
			import('@/features/admin/api/adminService').then((mod) => {
				mod.fetchMapKeys(campaignId).then(setMapKeys);
			});
		}
	}, [type, campaignId]);

	const onSubmit = async (data, returnAfterSave = false) => {
		if (!campaignId && type !== 'campaign') {
			alert('No Campaign Selected!');
			return;
		}

		const attributesList = [];

		Object.entries(data.attributes).forEach(([key, value]) => {
			if (value && String(value).trim() !== '') {
				attributesList.push({ name: key, value });
			}
		});

		data.customAttributes.forEach((item) => {
			if (item.key && item.key.trim() !== '') {
				let finalValue = item.value;
				if (item.type === 'number') {
					finalValue = Number(item.value);
				} else if (item.type === 'boolean') {
					finalValue = String(item.value) === 'true';
				} else if (item.type === 'json' || item.type === 'list' || item.type === 'map') {
					try {
						finalValue = JSON.parse(item.value);
					} catch (e) {
						console.warn(`Failed to parse JSON for ${item.key}, saving as string.`);
					}
				}
				attributesList.push({ name: item.key, value: finalValue });
			}
		});

		const payload = { ...data, attributesList };
		delete payload.attributes;
		delete payload.customAttributes;

		setIsSaving(true);
		try {
			let created;
			if (id) {
				await updateEntity(type, id, payload);
				reset(data, { keepValues: true });
			} else {
				created = await createEntity(type, { ...payload, campaign_id: campaignId });
				if (!id) reset();
			}
			await invalidateEntityData(queryClient);
			if (returnAfterSave) returnToPage();
			else if (created?.id) navigate(routes.admin.manage(type, created.id), { replace: true, state });
		} catch (error) {
			alert(`Error: ${error.message}`);
		} finally {
			setIsSaving(false);
		}
	};

	if (isLoading) return <div className='p-8 text-center text-muted-foreground text-sm'>Loading editor...</div>;

	const mapImageUrl = watch('attributes.map_image') || watch('attributes.map');
	const customAttrs = watch('customAttributes') || [];

	// Apply values from CharacterStatsModal: update matching rows, append missing ones
	const handleApplyStats = (values) => {
		const STAT_KEYS = [
			'initiative',
			'proficiency',
			'skills',
			'languages',
			'saving throw',
			'ability score',
			'additional senses',
		];
		const current = watch('customAttributes') || [];
		const next = [...current];

		STAT_KEYS.forEach((key) => {
			if (values[key] === '' || values[key] === null || (Array.isArray(values[key]) && values[key].length === 0))
				return;
			const isList = Array.isArray(values[key]);
			const value = isList ? JSON.stringify(values[key]) : String(values[key]);
			const idx = next.findIndex((a) => a.key === key);
			if (idx !== -1) {
				setValue(`customAttributes.${idx}.value`, value, { shouldDirty: true });
				if (isList) setValue(`customAttributes.${idx}.type`, 'list', { shouldDirty: true });
			} else {
				next.push({ key, type: isList ? 'list' : 'string', value });
			}
		});

		// Append any newly added rows
		if (next.length > current.length) {
			next.slice(current.length).forEach((row) => append(row));
		}
	};
	const standardMarkers = watch('attributes.map_markers');
	const customMarkers = customAttrs.find((a) => a.key === 'map_markers')?.value;
	const activeMarkersValue = standardMarkers || customMarkers || '[]';

	const handleMarkersChange = (jsonValue) => {
		const customIdx = customAttrs.findIndex((a) => a.key === 'map_markers');
		if (customIdx >= 0) {
			setValue(`customAttributes.${customIdx}.value`, jsonValue);
			setValue(`customAttributes.${customIdx}.type`, 'json');
		} else {
			setValue('attributes.map_markers', jsonValue);
		}
	};

	return (
		<EditorWorkspace
			nav={nav}
			library={library}
			strategy={strategy}
			id={id}
			campaignId={campaignId}
			control={control}
			dirty={isDirty}
			saving={isSaving}
			save={handleSubmit(
				(data) => onSubmit(data),
				() => setActiveTab('details')
			)}
			saveAndReturn={
				state?.origin &&
				handleSubmit(
					(data) => onSubmit(data, true),
					() => setActiveTab('details')
				)
			}
			reset={() => reset()}
			tabs={tabs}
			activeTab={activeTab}
			onTab={setActiveTab}>
			{/* Tab Content */}
			<div className='space-y-5' hidden={activeTab !== 'details'}>
				{activeTab === 'details' && (
					<>
						<div className={ADMIN_SECTION_CLASS}>
							<h2 className={ADMIN_HEADER_CLASS}>{type === 'session' ? 'Session' : strategy.label} details</h2>
							<div className='dm-fields'>
								<div className='dm-name'>
									<label className={ADMIN_LABEL_CLASS}>{strategy.colMapping.name === 'title' ? 'Title' : 'Name'}</label>
									<input
										type='text'
										{...register('name', { required: true })}
										className={ADMIN_INPUT_CLASS}
										placeholder='Entity Name...'
									/>
									{errors.name && <span className='text-xs text-red-500 mt-1'>Required</span>}
								</div>

								{strategy.defaultAttributes
									.filter((attr) => attr.type !== 'image')
									.map((attr) => (
										<div key={attr.key}>
											<label className={ADMIN_LABEL_CLASS}>{attr.label}</label>
											{attr.type === 'select' ? (
												<select {...register(`attributes.${attr.key}`)} className={ADMIN_INPUT_CLASS}>
													<option value=''>Select...</option>
													{attr.options.map((opt) => (
														<option key={opt} value={opt}>
															{opt}
														</option>
													))}
												</select>
											) : attr.type === 'storage_path' ? (
												<StoragePathInput
													value={watch(`attributes.${attr.key}`)}
													onChange={(val) => setValue(`attributes.${attr.key}`, val)}
													placeholder={attr.placeholder}
												/>
											) : (
												<>
													<input
														type={attr.type === 'number' ? 'number' : 'text'}
														{...register(`attributes.${attr.key}`)}
														className={ADMIN_INPUT_CLASS}
														placeholder={attr.placeholder}
														list={attr.suggestions ? `${attr.key}-suggestions` : undefined}
													/>
													{attr.suggestions === 'map_keys' && mapKeys.length > 0 && (
														<datalist id={`${attr.key}-suggestions`}>
															{mapKeys.map((k) => (
																<option key={k} value={k} />
															))}
														</datalist>
													)}
												</>
											)}
										</div>
									))}
							</div>
						</div>

						{type === 'character' && (
							<section className={ADMIN_SECTION_CLASS}>
								<div className={ADMIN_HEADER_CLASS}>
									Ability scores{' '}
									<Button
										type='button'
										onClick={() => setShowStatsModal(true)}
										size='sm'
										variant='secondary'
										icon={Zap}>
										Quick Fill
									</Button>
								</div>
								<AbilityScores
									value={customAttrs.find((a) => a.key === 'ability score')?.value}
									onChange={(scores) => {
										const index = customAttrs.findIndex((a) => a.key === 'ability score');
										if (index < 0)
											append(
												{ key: 'ability score', type: 'list', value: JSON.stringify(scores) },
												{ shouldFocus: false }
											);
										else {
											setValue(`customAttributes.${index}.value`, JSON.stringify(scores));
											setValue(`customAttributes.${index}.type`, 'list');
										}
									}}
								/>
							</section>
						)}
					</>
				)}
				{activeTab === 'details' && strategy.hasNarrative && (
					<div className={ADMIN_SECTION_CLASS}>
						<MarkdownEditor
							label={type === 'session' ? 'Session recap' : type === 'character' ? 'Backstory' : 'Description'}
							rows={type === 'session' ? 16 : 8}
							value={watch('description') || ''}
							onChange={(e) => setValue('description', e.target.value)}
							placeholder='Write description using Markdown...'
						/>
					</div>
				)}
				{activeTab === 'details' && (
					<>
						{' '}
						{strategy.defaultAttributes.some((a) => a.type === 'image') && (
							<section className={ADMIN_SECTION_CLASS} data-art>
								<h2 className={ADMIN_HEADER_CLASS}>Artwork</h2>
								<div className='dm-fields'>
									{strategy.defaultAttributes
										.filter((a) => a.type === 'image')
										.map((attr) => (
											<div key={attr.key}>
												<label className={ADMIN_LABEL_CLASS}>{attr.label}</label>
												<SmartImageInput
													value={watch('attributes.' + attr.key)}
													onChange={(e) => setValue('attributes.' + attr.key, e.target.value)}
													placeholder='images/...'
												/>
											</div>
										))}
								</div>
							</section>
						)}
						{mapImageUrl && (
							<TacticalMapManager imageUrl={mapImageUrl} value={activeMarkersValue} onChange={handleMarkersChange} />
						)}
						<CustomAttributes
							rows={customAttrs}
							fields={fields}
							entries={entries}
							strategy={strategy}
							append={append}
							update={update}
							remove={remove}
						/>
					</>
				)}{' '}
			</div>

			{type === 'quest' && id && (
				<div hidden={activeTab !== 'objectives'}>
					<QuestObjectiveManager questId={id} />
				</div>
			)}
			{type === 'session' && id && (
				<div hidden={activeTab !== 'events'}>
					<SessionEventManager
						sessionId={id}
						eventId={eventId}
						onReturn={state?.origin && !isDirty ? returnToPage : undefined}
					/>
				</div>
			)}
			{type === 'character' && (
				<CharacterStatsModal
					open={showStatsModal}
					onClose={() => setShowStatsModal(false)}
					initialAttributes={Object.fromEntries(customAttrs.map((a) => [a.key, a.value]))}
					onApply={handleApplyStats}
				/>
			)}

			{/* Encounter Narrative Tab */}
			{activeTab === 'narrative' && id && type === 'encounter' && (
				<EncounterNarrativeManager
					timeline={watch('timeline') || []}
					onChange={(val) => setValue('timeline', val, { shouldDirty: true })}
				/>
			)}

			{/* Encounter Combat Log Tab */}
			{activeTab === 'combat' && id && type === 'encounter' && <EncounterManager encounterId={id} />}

			{/* Scanner Tab */}
			{activeTab === 'scanner' && id && type === 'session' && (
				<NarrativeSuggestionPanel sessionId={id} narrative={watch('description') || ''} />
			)}

			{/* Relationships Tab */}
			{activeTab === 'relationships' && id && <RelationshipManager entityId={id} />}
		</EditorWorkspace>
	);
}
