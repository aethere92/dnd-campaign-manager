import { useState } from 'react';
import {
	CheckCircle2,
	Circle,
	XCircle,
	Target,
	Calendar,
	ChevronDown,
	ChevronRight,
	CornerDownRight,
} from 'lucide-react';
import { clsx } from 'clsx';
import SmartMarkdown from '@/features/smart-text/SmartMarkdown';
import { getStatusColors } from '@/domain/entity/utils/statusUtils';

const QuestObjectiveItem = ({ obj }) => {
	const [isOpen, setIsOpen] = useState(false);

	const isCompleted = obj.status === 'completed';
	const isFailed = obj.status === 'failed';

	// Row tint from the shared palette; only completed/failed rows are tinted, so
	// pending stays neutral exactly as before.
	const rowTint = isCompleted || isFailed ? getStatusColors(obj.status).bg : 'hover:bg-muted/30';

	const hasUpdate = !!obj.objective_update;
	const hasSession = isCompleted && obj.completed_session_number != null;
	const hasContent = hasUpdate || (hasSession && obj.completed_session_title);

	const toggle = () => hasContent && setIsOpen(!isOpen);

	return (
		<div className={clsx('transition-colors border-b border-border/40 last:border-0', rowTint)}>
			{/* --- MAIN ROW --- */}
			<div
				className={clsx(
					'flex items-start gap-3 px-4 py-3 group',
					hasContent ? 'cursor-pointer hover:bg-black/5' : 'cursor-default'
				)}
				onClick={toggle}>
				{/* Status Icon */}
				<div className='mt-1 shrink-0'>
					{isCompleted ? (
						<CheckCircle2 size={16} className='text-emerald-600' />
					) : isFailed ? (
						<XCircle size={16} className='text-red-500' />
					) : (
						<Circle size={16} className='text-muted-foreground/40' strokeWidth={2} />
					)}
				</div>

				{/* Text Content */}
				<div className='flex-1 min-w-0'>
					<div className='flex items-center flex-wrap gap-x-2 gap-y-1 mb-1 empty:hidden'>
						{obj.objective_name && (
							<div className='text-sm leading-5 font-semibold text-foreground'>{obj.objective_name}</div>
						)}

						{/* Session Indicator Badge (Inline) */}
						{hasSession && (
							<div
								className='ml-auto inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-medium bg-muted text-muted-foreground border border-border/60'
								title={`Completed in Session ${obj.completed_session_number}`}>
								<Calendar size={13} />
								Session {obj.completed_session_number}
							</div>
						)}
					</div>

					<div
						className={clsx('text-sm leading-relaxed font-normal', isFailed ? 'text-red-500' : 'text-foreground/80')}>
						<SmartMarkdown components={{ p: 'span' }}>{obj.description}</SmartMarkdown>
					</div>
				</div>

				{/* Toggle Chevron */}
				{hasContent && (
					<button
						aria-expanded={isOpen}
						aria-label={obj.objective_name || 'Objective details'}
						className={clsx(
							'shrink-0 text-muted-foreground group-hover:text-foreground transition-colors mt-1',
							isOpen && 'text-foreground'
						)}>
						{isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
					</button>
				)}
			</div>

			{/* --- DROPDOWN CONTENT --- */}
			{isOpen && hasContent && (
				<div className='pl-11 pr-4 pb-3 -mt-1 animate-in slide-in-from-top-1 fade-in duration-200'>
					<div className='flex flex-col gap-1.5'>
						{/* Update Text */}
						{hasUpdate && (
							<div className='flex gap-2 items-start'>
								<CornerDownRight size={12} className='shrink-0 mt-1 text-primary opacity-60' />
								<span className='text-sm text-muted-foreground leading-relaxed'>
									<SmartMarkdown>{obj.objective_update}</SmartMarkdown>
								</span>
							</div>
						)}
					</div>
				</div>
			)}
		</div>
	);
};

export const QuestObjectives = ({ objectives }) => {
	if (!objectives || objectives.length === 0) return null;

	return (
		<div className='mb-8 not-prose border border-border rounded-lg overflow-hidden bg-muted/20'>
			<div className='px-4 py-3 border-b border-border bg-muted/50 flex items-center gap-2'>
				<h3 className='text-base leading-6 font-semibold text-foreground flex items-center gap-2 m-0'>
					<Target size={17} className='text-primary' /> Quest Objectives
				</h3>
				<span className='ml-auto text-xs tabular-nums font-semibold bg-muted/80 px-2 py-0.5 rounded text-muted-foreground'>
					{objectives.filter((o) => o.status === 'completed').length} / {objectives.length}
				</span>
			</div>

			<div className='bg-background'>
				{objectives.map((obj, idx) => (
					<QuestObjectiveItem key={obj.id || idx} obj={obj} />
				))}
			</div>
		</div>
	);
};
