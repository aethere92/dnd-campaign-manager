import { useRef, useState } from 'react';
import { useWatch } from 'react-hook-form';
import Markdown from 'react-markdown';
import { Link } from 'react-router-dom';
import {
	Menu,
	List,
	PanelRightOpen,
	RotateCcw,
	Check,
	Copy,
	ExternalLink,
	Eye,
	BookOpen,
	ScrollText,
	UserRound,
	Feather,
	Image,
	Maximize2,
	Minimize2,
} from 'lucide-react';
import { routes } from '@/app/routes';
import { resolveImageUrl } from '@/shared/utils/imageUtils';
import useConsolePanel from '../hooks/useConsolePanel';
import ConsolePanel from './ConsolePanel';
import AdminTabBar from './AdminTabBar';

function Tool({ title, onClick, icon: Icon }) {
	return (
		<button type='button' className='dm-tool' title={title} aria-label={title} onClick={onClick}>
			<Icon size={17} />
		</button>
	);
}

export default function EditorWorkspace({
	nav,
	library,
	id,
	strategy,
	control,
	campaignId,
	tabs,
	activeTab,
	onTab,
	dirty,
	saving,
	save,
	saveAndReturn,
	reset,
	children,
}) {
	const inspector = useConsolePanel('(max-width: 1250px)');
	const [focus, setFocus] = useState(null);
	const scroller = useRef(null);
	const [name, description, attrs = {}, custom = []] = useWatch({
		control,
		name: ['name', 'description', 'attributes', 'customAttributes'],
	});
	const { type, label } = strategy;
	const title = name || 'New ' + (type === 'session' ? 'Session' : label);
	const image = resolveImageUrl(attrs, 'background');
	const icon = resolveImageUrl(attrs, 'icon');
	const portrait = custom.find((a) => a.key?.toLowerCase() === 'portrait')?.value;
	const preview = resolveImageUrl({ portrait }, 'icon') || image || icon;
	const Emblem = { session: BookOpen, quest: ScrollText, character: UserRound, npc: UserRound }[type] || Feather;
	const summary = [
		attrs.race,
		attrs.class,
		attrs.level && 'Level ' + attrs.level,
		attrs['quest type'],
		attrs.priority && attrs.priority + ' priority',
		attrs.session_number && 'Session ' + attrs.session_number,
		attrs.session_date,
		attrs.type,
	]
		.filter(Boolean)
		.join(' · ');
	const vitals = [
		['HP', attrs['hit points']],
		['AC', attrs['armor class']],
		['Speed', attrs.speed],
	].filter(([, v]) => v);
	function changeTab(tab) {
		onTab(tab);
		scroller.current.scrollTop = 0;
		inspector.dismiss();
	}
	function toggleFocus() {
		const panels = [nav, library, inspector];
		if (focus) {
			panels.forEach((p, i) => {
				if (!p.compact && focus[i]) p.open();
			});
			setFocus(null);
		} else {
			setFocus(panels.map((p) => p.visible));
			panels.forEach((p) => p.close());
		}
	}
	return (
		<>
			<div className='dm-editor'>
				<header className='dm-bar'>
					{!nav.visible && <Tool icon={Menu} title='Navigation' onClick={nav.open} />}
					{!library.visible && <Tool icon={List} title='Browse entries' onClick={library.open} />}
					<strong className='flex-1 truncate'>{title}</strong>
					{id && <Tool icon={Copy} title='Copy ID' onClick={() => navigator.clipboard.writeText(id)} />}
					{id && campaignId && (
						<Link
							className='dm-tool'
							title='View live'
							to={routes.campaign.wikiEntity(campaignId, type, id)}
							target='_blank'>
							<ExternalLink size={16} />
						</Link>
					)}
					<span className='dm-focus'>
						<Tool
							icon={focus ? Minimize2 : Maximize2}
							title={focus ? 'Restore panels' : 'Focus mode'}
							onClick={toggleFocus}
						/>
					</span>
					{!inspector.visible && <Tool icon={PanelRightOpen} title='Inspector' onClick={inspector.open} />}
					<div className='dm-actions'>
						{['events', 'objectives', 'combat'].includes(activeTab) ? (
							<span className='text-muted-foreground text-xs'>Save changes in the row you are editing</span>
						) : (
							<>
								<span aria-live='polite' className={dirty ? 'text-primary' : 'text-muted-foreground'}>
									{dirty ? 'Unsaved changes' : id ? 'Saved' : 'New entry'}
								</span>
								<Tool icon={RotateCcw} title='Reset changes' onClick={reset} />
								<button className='dm-save' type='button' onClick={save} disabled={saving}>
									<Check size={16} />
									{saving ? 'Saving…' : 'Save'}
								</button>
								{saveAndReturn && (
									<button className='dm-save' type='button' onClick={saveAndReturn} disabled={saving}>
										Save &amp; Return
									</button>
								)}
							</>
						)}
					</div>
				</header>
				<div ref={scroller} className='dm-scroll'>
					<div className='dm-hero'>
						{image && <img className='dm-art' src={image} alt='' />}
						<div className='dm-medallion'>{icon ? <img src={icon} alt='' /> : <Emblem size={30} />}</div>
						<div className='min-w-0'>
							<div className='dm-kicker'>
								{type === 'character' ? 'Player character' : type === 'session' ? 'Chronicle' : label}
								{attrs.status && <span>{attrs.status}</span>}
							</div>
							<h1>{title}</h1>
							{summary && <p>{summary}</p>}
						</div>
						{strategy.defaultAttributes.some((a) => a.type === 'image') && (
							<button
								type='button'
								className='dm-tool'
								title='Edit artwork'
								onClick={() => {
									changeTab('details');
									requestAnimationFrame(() => scroller.current?.querySelector('[data-art] input')?.focus());
								}}>
								<Image size={16} />
							</button>
						)}
					</div>
					{tabs.length > 1 && <AdminTabBar tabs={tabs} activeTab={activeTab} onChange={changeTab} />}
					<div className='dm-sheet'>{children}</div>
				</div>
			</div>
			<ConsolePanel panel={inspector} side='right' label='Inspector'>
				<div className='dm-heading'>
					<Eye size={16} /> Live preview
				</div>
				{inspector.visible && (
					<div className='p-4 overflow-auto text-[13px] [overflow-wrap:anywhere]'>
						<div className='dm-preview'>
							<div className='dm-scene'>
								{preview && <img className='dm-art' alt='' src={preview} />}
								<h2>{title}</h2>
							</div>
							<div className='p-4 space-y-3'>
								<p className='text-center text-muted-foreground'>{summary}</p>
								{!!vitals.length && (
									<div className='flex gap-2'>
										{vitals.map(([key, v]) => (
											<div key={key} className='flex-1 bg-card rounded-lg p-2 text-center'>
												<b className='block text-base'>{v}</b>
												<small>{key}</small>
											</div>
										))}
									</div>
								)}
								{description && (
									<div className='dm-prose'>
										<Markdown skipHtml components={{ img: () => null }}>
											{description}
										</Markdown>
									</div>
								)}
							</div>
						</div>
					</div>
				)}
			</ConsolePanel>
		</>
	);
}
