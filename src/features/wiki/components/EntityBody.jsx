import { lazy, Suspense } from 'react';
import { History, Diamond } from 'lucide-react';
import SmartMarkdown from '@/features/smart-text/SmartMarkdown';
import { EntityHistory } from './EntityHistory';
import { QuestObjectives } from './QuestObjectives';
import { SectionDivider } from '@/shared/components/ui/SectionDivider';
import { EncounterTimeline } from './EncounterTimeline';
import { EncounterNarrativeTimeline } from './EncounterNarrativeTimeline'; // NEW
const EntityMiniMap = lazy(() =>
	import('@/features/wiki/components/EntityMiniMap').then((module) => ({ default: module.EntityMiniMap }))
);

export { EntityHistory } from './EntityHistory';

const LevelUpBanner = ({ level }) => {
	// ... (unchanged)
	const logoPath = `${import.meta.env.BASE_URL}logo_detailed.png`;
	return (
		<div className='mt-4 mb-6 w-full'>
			<div className='flex items-center h-16 bg-muted/60 border-y border-r border-border border-l-2 border-l-primary rounded-lg shadow-sm w-full overflow-hidden'>
				<div className='shrink-0 h-full flex items-center px-5 bg-amber-500/10 border-r border-border/40'>
					<img src={logoPath} alt='Campaign Logo' className='h-12 w-auto object-contain opacity-80 drop-shadow-sm' />
				</div>
				<div className='flex-1 flex flex-col justify-center px-4'>
					<h3 className='text-xs font-serif font-bold text-primary uppercase tracking-[0.15em] leading-none m-0! p-0!'>
						Level Up
					</h3>
					<p className='font-serif text-sm text-card-foreground leading-none p-0! m-0!'>
						The party has reached <span className='font-bold text-foreground'>Level {level}</span>.
					</p>
				</div>
			</div>
		</div>
	);
};

export const EntityBody = ({
	summary,
	sections,
	history,
	objectives,
	combatRounds,
	narrativeTimeline,
	timelineMode,
	levelUp,
	mapImageUrl,
	mapMarkers,
}) => {
	// Determine which timeline to show based on Admin Setting
	const hasNarrative = narrativeTimeline && Object.keys(narrativeTimeline).length > 0;
	const hasLegacy = combatRounds && Object.keys(combatRounds).length > 0;

	// If "Narrative Timeline" is strictly set, show it. Otherwise, show it ONLY if legacy is empty.
	const showNarrative = timelineMode === 'Narrative Timeline' ? hasNarrative : !hasLegacy && hasNarrative;
	// Vice versa for Legacy
	const showLegacy = timelineMode !== 'Narrative Timeline' ? hasLegacy : !hasNarrative && hasLegacy;

	return (
		<div className='prose max-w-none prose-headings:font-serif prose-headings:font-bold prose-headings:text-foreground prose-p:text-[11pt] prose-p:leading-relaxed prose-p:my-2 prose-strong:text-foreground prose-strong:font-bold prose-li:marker:text-amber-600 prose-li:text-sm prose-li:my-0.5 prose-p:text-justify'>
			{summary && (
				<div className='mb-4 text-muted-foreground'>
					<SmartMarkdown>{summary}</SmartMarkdown>
				</div>
			)}

			{objectives && objectives.length > 0 && (
				<>
					<SectionDivider />
					<QuestObjectives objectives={objectives} />
				</>
			)}

			{mapImageUrl && mapImageUrl.length > 0 && (
				<>
					<SectionDivider />
					<Suspense
						fallback={
							<div role='status' className='p-4 text-muted-foreground'>
								Loading map...
							</div>
						}>
						<EntityMiniMap imageUrl={mapImageUrl} mapData={mapMarkers} />
					</Suspense>
				</>
			)}

			{/* ENCOUNTER RENDERING LOGIC */}
			{showNarrative && (
				<>
					<SectionDivider />
					<EncounterNarrativeTimeline timeline={narrativeTimeline} />
				</>
			)}
			{showLegacy && (
				<>
					<SectionDivider />
					<EncounterTimeline rounds={combatRounds} />
				</>
			)}

			{sections.map((prop) => {
				if (prop.displayType === 'list' && Array.isArray(prop.value)) {
					return (
						<div key={prop.key}>
							<SectionDivider />
							<h3 className='capitalize text-lg mt-0 font-serif text-amber-900 dark:text-foreground mb-2 font-bold'>
								{prop.key}
							</h3>
							<ul className='grid grid-cols-1 gap-1.5 pl-1 list-none my-0'>
								{prop.value.map((item, idx) => (
									<li key={idx} className='flex items-start gap-3 m-0 p-0 text-foreground group'>
										<div className='mt-[0.45rem] shrink-0 text-accent/60 group-hover:text-accent transition-colors'>
											<Diamond size={8} fill='currentColor' />
										</div>
										<span className='text-[11pt] leading-snug'>
											<SmartMarkdown components={{ p: 'span' }}>{item}</SmartMarkdown>
										</span>
									</li>
								))}
							</ul>
						</div>
					);
				}
				return (
					<div key={prop.key}>
						<SectionDivider />
						<h3 className='capitalize text-lg font-serif text-amber-900 dark:text-foreground mb-1 mt-0 inline-block pb-0.5'>
							{prop.key}
						</h3>
						<div className='mt-0.5'>
							<SmartMarkdown>{prop.value}</SmartMarkdown>
						</div>
					</div>
				);
			})}

			{history && history.length > 0 && (
				<div className='mt-2'>
					<SectionDivider />
					<h3 className='font-serif text-lg mt-0 font-bold text-foreground mb-3 flex items-center gap-2'>
						<History size={16} className='text-amber-900/70 dark:text-muted-foreground' /> Events
					</h3>
					<EntityHistory events={history} fullHeight />
				</div>
			)}

			{levelUp && <LevelUpBanner level={levelUp} />}
		</div>
	);
};
