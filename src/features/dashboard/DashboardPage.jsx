import { useCampaign } from '@/features/campaign/CampaignContext';
import { sessionLabel, sessionName } from '@/domain/entity/utils/sessionTitle';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
	ArrowRight,
	BookOpen,
	Calendar,
	ChevronDown,
	ChevronRight,
	Heart,
	Shield,
	Users,
	PanelRightClose,
	PanelRightOpen,
	Scroll,
	History,
	MapPin,
} from 'lucide-react';
import { useCampaignRoutes } from '@/app/hooks/useCampaignRoutes';
import { getDashboardData } from '@/features/dashboard/api/dashboardService';
import { getEntityConfig } from '@/domain/entity/config/entityConfig';
import { resolveImageUrl } from '@/shared/utils/imageUtils';
import { formatDate } from '@/shared/utils/textUtils';
import { PriorityIcon } from '@/features/wiki/components/navigation/sidebar/PriorityIcon';
import SmartMarkdown from '@/features/smart-text/SmartMarkdown';
import LoadingSpinner from '@/shared/components/ui/LoadingSpinner';
import './dashboard.css';

const image = (entity, kind = 'background') => resolveImageUrl(entity?.attributes, kind, entity?.id);
export default function DashboardPage() {
	const { campaignId, campaignRow } = useCampaign();
	const { data, isError, refetch } = useQuery({
		queryKey: ['dashboard_redesign', campaignId],
		queryFn: () => getDashboardData(campaignId),
		staleTime: 300000,
	});
	if (isError) return <button onClick={() => refetch()}>Retry loading the campaign</button>;
	if (!data || !campaignRow) return <LoadingSpinner text='Opening chronicle...' />;
	return (
		<div className='dp' key={campaignId}>
			<Party party={data.activeParty} recent={data.recentEntities} place={data.currentRegion} />
			<div className='dp-body custom-scrollbar'>
				<Chronicle data={data} campaign={campaignRow} />
				<Quests quests={data.activeThreads} />
				<div className='dp-mobile-discoveries'>
					<Discoveries recent={data.recentEntities} place={data.currentRegion} />
				</div>
			</div>
		</div>
	);
}

function Party({ party, recent, place }) {
	const r = useCampaignRoutes();
	const [closed, collapse] = useState(false);
	const [open, expand] = useState(false);
	const Toggle = closed ? PanelRightOpen : PanelRightClose;
	return (
		<aside className={'dp-side custom-scrollbar ' + (closed ? 'compact ' : '') + (open ? 'expanded' : '')}>
			<button
				className='dp-toggle'
				aria-expanded={!closed}
				aria-label='Toggle party sidebar'
				onClick={() => collapse(!closed)}>
				{!closed && (
					<>
						<Users size={18} color={getEntityConfig('character').color} />
						Party <small>{party.length}</small>
					</>
				)}
				<Toggle size={18} />
			</button>
			<button className='dp-mobile' aria-expanded={open} onClick={() => expand(!open)}>
				<Users size={17} color={getEntityConfig('character').color} />
				Party
				<span>
					{party.map((c) => (
						<Portrait key={c.id} c={c} />
					))}
				</span>
				<ChevronDown size={18} />
			</button>
			<div className='dp-index'>
				{party.map((c) => {
					const a = c.attributes || {};
					return (
						<Link key={c.id} to={r.wikiEntity('character', c.id)} className='dp-person'>
							<Portrait c={c} />
							<div>
								<b>{c.name}</b>
								<span>
									{c.level && 'Lv. ' + c.level + ' · '}
									{c.class || a.class}
								</span>
							</div>
							<span title='Hit points'>
								<Heart size={13} color='#ef6464' />
								{a['hit points'] ?? a.hp ?? '–'}
							</span>
							<span title='Armor class'>
								<Shield size={13} color='#829bc3' />
								{a['armor class'] ?? a.ac ?? '–'}
							</span>
						</Link>
					);
				})}
				<div className='dp-desktop-discoveries'>
					<Discoveries recent={recent} place={place} />
				</div>
			</div>
		</aside>
	);
}

function Discoveries({ recent, place }) {
	const r = useCampaignRoutes();
	return (
		<>
			{place && (
				<Link
					className='dp-location'
					to={r.wikiEntity('location', place.id)}
					style={{
						backgroundImage:
							'linear-gradient(transparent,#090909eb),' + (image(place) ? 'url(' + image(place) + ')' : 'none'),
					}}>
					<small>Latest location</small>
					<strong>
						<MapPin size={16} />
						{place.name}
						<ChevronRight size={16} />
					</strong>
				</Link>
			)}
			{!!recent.length && <h3>Recently added</h3>}
			{recent.map((e) => {
				const { icon: Icon, color } = getEntityConfig(e.type);
				return (
					<Link className='dp-recent' key={e.id} to={r.wikiEntity(e.type, e.id)}>
						<Icon color={color} size={16} />
						{e.name}
					</Link>
				);
			})}
		</>
	);
}

function Portrait({ c }) {
	const src = resolveImageUrl({ icon: c.icon }, 'icon', c.id) || image(c, 'icon') || image(c, 'any');
	return src ? <img src={src} alt='' /> : <i>{c.name[0]}</i>;
}

function Chronicle({ data, campaign }) {
	const r = useCampaignRoutes();
	const [index, select] = useState(0);
	const s = data.progression[index] ?? data.progression[0];
	const art = resolveImageUrl({ background_image: s?.image }, 'background', s?.id) || image(campaign);
	const narrative = s?.narrative || campaign.description || '';
	const lines = narrative
		.split(/\r?\n/)
		.map((x) => x.trim())
		.filter(Boolean);
	const heading = lines[0]?.match(/^#+\s+(.+)/)?.[1];
	const excerpt = lines.find((x) => !x.startsWith('#') && x.length > 40) || lines.find((x) => !x.startsWith('#'));
	const title = s?.title || campaign.name;
	return (
		<>
			<div
				className='dp-art'
				style={{
					backgroundImage: 'linear-gradient(0deg,#080808f2,transparent 95%),' + (art ? 'url(' + art + ')' : 'none'),
				}}>
				<div>
					<span className='dp-label'>
						<BookOpen size={15} />
						{s?.arc_title || campaign.name}
					</span>
					<h1>{sessionName(title)}</h1>
					{s && (
						<div className='dp-date'>
							<Calendar size={14} />
							{formatDate(s.session_date)}
							{!index && <span>Latest session</span>}
						</div>
					)}
				</div>
			</div>
			{!!s && (
				<div className='dp-track'>
					<div>
						<span>Sessions</span>
						{data.progression
							.slice(0, 5)
							.reverse()
							.map((entry, i, arr) => {
								const id = arr.length - i - 1;
								return (
									<button
										key={entry.id}
										title={entry.title}
										aria-label={entry.title}
										aria-pressed={index === id}
										onClick={() => select(id)}>
										{sessionLabel(entry.title, entry.session_number)}
									</button>
								);
							})}
						<Link to={r.wikiList('session')}>
							<History size={16} />
							All sessions
						</Link>
					</div>
				</div>
			)}
			<section className='dp-reading' aria-live='polite'>
				<h2>{heading || (s ? 'Recap' : 'Campaign overview')}</h2>
				<div className='dp-copy'>
					<SmartMarkdown inline>
						{excerpt || (s ? 'No recap recorded yet.' : 'No sessions recorded yet.')}
					</SmartMarkdown>
				</div>
				{s && (
					<Link className='dp-read' to={r.wikiEntity('session', s.id)}>
						Read full session <ArrowRight size={15} />
					</Link>
				)}
			</section>
		</>
	);
}

function Quests({ quests }) {
	const r = useCampaignRoutes();
	const [filter, set] = useState('All');
	const [all, showAll] = useState(false);
	const type = (q) => String(q.attributes?.['quest type'] || q.attributes?.type || 'Other').replace(/ quest$/i, '');
	const types = [...new Set(quests.map(type))];
	const matches = quests.filter((q) => filter === 'All' || type(q) === filter);
	return (
		<section className='dp-quests'>
			<div className='dp-heading'>
				<Scroll color={getEntityConfig('quest').color} size={21} />
				<h2>Active quests</h2>
				<small>{quests.length}</small>
				<Link to={r.wikiList('quest')}>
					View all <ChevronRight size={15} />
				</Link>
			</div>
			{!!types.length && (
				<div className='dp-filters'>
					{['All', ...types].map((t) => (
						<button
							key={t}
							aria-pressed={filter === t}
							onClick={() => {
								set(t);
								showAll(false);
							}}>
							{t}
						</button>
					))}
				</div>
			)}
			{(all ? matches : matches.slice(0, 3)).map((q) => {
				const obj = q.objectives?.find((o) => o.status === 'active');
				return (
					<Link key={q.id} className='dp-quest' to={r.wikiEntity('quest', q.id)}>
						<div>
							<b>{q.title || q.name}</b>
							<span>
								<PriorityIcon priority={q.attributes?.priority} />
								{q.attributes?.priority}
							</span>
						</div>
						<p>{obj?.objective_update || obj?.description || q.description}</p>
					</Link>
				);
			})}
			{!all && matches.length > 3 && (
				<button className='dp-read' onClick={() => showAll(true)}>
					Show {matches.length - 3} more <ChevronDown size={16} />
				</button>
			)}
			{!quests.length && <p>No active quests.</p>}
		</section>
	);
}
