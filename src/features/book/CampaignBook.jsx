import { sessionLabel, sessionName } from '@/domain/entity/utils/sessionTitle';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import Markdown from 'react-markdown';
import { ArrowLeft, ChevronDown, Printer, BookOpen } from 'lucide-react';
import { useCampaign } from '@/features/campaign/CampaignContext';
import { useCampaignRoutes } from '@/app/hooks/useCampaignRoutes';
import { getTimeline } from '@/features/timeline/api/timelineService';
import { getEntityIndex } from '@/domain/entity/api/entityService';
import { resolveImageUrl } from '@/shared/utils/imageUtils';
import '@fontsource/cinzel/latin-600.css';
import '@fontsource-variable/crimson-pro';
import '@fontsource-variable/crimson-pro/wght-italic.css';
import './book.css';

const title = (row) => sessionName(row.session_title);
const number = (row) => String(sessionLabel(row.session_title, row.session_number)).padStart(2, '0');

const jump = (id) => document.getElementById(id)?.scrollIntoView();

function Flourish() {
	return (
		<svg className='bk-flourish' viewBox='0 0 220 24' aria-hidden='true'>
			<path
				fill='currentColor'
				d='M0 12L84 11L92 8L100 12L92 16L84 13ZM220 12L136 11L128 8L120 12L128 16L136 13ZM106 12L110 6L114 12L110 18Z'
			/>
			<path stroke='currentColor' fill='none' d='M93 12Q105 10 110 1Q115 10 127 12Q115 14 110 23Q105 14 93 12Z' />
		</svg>
	);
}

function Chapter({ row, art }) {
	const level = row.attributes?.level_up || row.attributes?.['Level Up'];
	const banner = resolveImageUrl(row.attributes, 'background');
	return (
		<article id={row.session_id} className='bk-chapter'>
			<header>
				{banner && <img className='bk-landscape' src={banner} alt='' />}
				<div className='bk-rubric'>
					Session {number(row)} {row.arc_title && ' · ' + row.arc_title}
				</div>
				<h2>{title(row)}</h2>
				<Flourish />
			</header>
			<div className='bk-prose'>
				<Markdown
					components={{
						a: ({ href, children }) => {
							const id = href?.match(/^#entity\/([^/]+)/)?.[1];
							if (!id) return <a href={href}>{children}</a>;
							if (typeof children !== 'string' || !children.trim().startsWith('::')) return <em>{children}</em>;
							return (
								<span className='bk-plate'>
									{art.get(id) && <img src={art.get(id)} alt='' />}
									{children.replace(/::/g, '').trim()}
								</span>
							);
						},
					}}>
					{row.session_narrative?.trim() || '*This chapter has yet to be written.*'}
				</Markdown>
			</div>
			{level && (
				<footer className='bk-rubric text-center break-before-avoid'>The party has reached Level {level}.</footer>
			)}
			<Flourish />
		</article>
	);
}

export default function CampaignBook() {
	const { campaignRow, campaignId } = useCampaign();
	const { sessionId } = useParams();
	const routes = useCampaignRoutes();
	const [large, setLarge] = useState(false);
	const [printing, setPrinting] = useState(false);
	const {
		data = [],
		isPending,
		isError,
		refetch,
	} = useQuery({ queryKey: ['timeline', campaignId], queryFn: () => getTimeline(campaignId) });
	const rows = sessionId ? data.filter((row) => row.session_id === sessionId) : data;
	const { data: entities = [], isLoading } = useQuery({
		queryKey: ['book-art', campaignId],
		queryFn: () => getEntityIndex(campaignId),
		enabled: rows.some((row) => row.session_narrative?.includes('::')),
	});
	const art = new Map(entities.map((e) => [e.id, resolveImageUrl(e.attributes, 'background', e.id)]));
	const name = campaignRow.name;
	const cover =
		resolveImageUrl(campaignRow.attributes, 'background') || resolveImageUrl(rows[0]?.attributes, 'background');
	const label = sessionId && rows.length ? name + ' — ' + title(rows[0]) : name;
	useEffect(() => {
		const previous = document.title;
		document.title = label;
		return () => {
			document.title = previous;
		};
	}, [label]);

	async function print() {
		setPrinting(true);
		try {
			await document.fonts.ready;
			await Promise.allSettled(Array.from(document.querySelectorAll('.bk img'), (image) => image.decode()));
			window.print();
		} finally {
			setPrinting(false);
		}
	}

	return (
		<div key={sessionId || campaignId} className={'bk' + (large ? ' bk-large' : '')}>
			<nav className='bk-tools' aria-label='Book controls'>
				<Link to={sessionId ? routes.wikiEntity('session', sessionId) : routes.wikiList('session')} aria-label='Back'>
					<ArrowLeft size={18} />
					<span>{sessionId ? 'Session' : 'Chronicles'}</span>
				</Link>
				{sessionId ? (
					<Link to={routes.book()}>
						<BookOpen size={17} />
						Full book
					</Link>
				) : (
					<label>
						Chapters <ChevronDown size={15} />
						<select value='' aria-label='Jump to chapter' onChange={(e) => jump(e.target.value)}>
							<option value='' disabled>
								Jump to…
							</option>
							<option value='cover'>Cover</option>
							<option value='contents'>Contents</option>
							{rows.map((row) => (
								<option key={row.session_id} value={row.session_id}>
									{number(row)} · {title(row)}
								</option>
							))}
						</select>
					</label>
				)}
				<button aria-pressed={large} aria-label='Larger text' onClick={() => setLarge(!large)}>
					Aa
				</button>
				<button
					disabled={!rows.length || printing || isLoading}
					onClick={print}
					title='Choose Save as PDF in the print dialog'>
					<Printer size={16} />
					{printing ? 'Preparing…' : 'Save PDF'}
				</button>
			</nav>
			{!rows.length ? (
				<div className='bk-message'>
					{isPending ? (
						'Opening the book…'
					) : isError ? (
						<>
							Couldn’t load the book. <button onClick={() => refetch()}>Retry</button>
						</>
					) : sessionId ? (
						'Session unavailable.'
					) : (
						'There are no sessions yet.'
					)}
				</div>
			) : (
				<main className='bk-paper'>
					{!sessionId && (
						<>
							<header id='cover' className='bk-cover'>
								{cover && <img alt='' src={cover} />}
								<div className='bk-rubric'>Campaign chronicles</div>
								<h1>{name}</h1>
								<Flourish />
								<button onClick={() => jump('contents')}>
									Contents <ChevronDown size={16} />
								</button>
							</header>
							<section id='contents' className='bk-contents'>
								<h2>Contents</h2>
								<Flourish />
								{rows.map((row, i) => (
									<div key={row.session_id}>
										{row.arc_title && row.arc_title !== rows[i - 1]?.arc_title && <h3>{row.arc_title}</h3>}
										<a
											href={'#' + row.session_id}
											onClick={(event) => {
												event.preventDefault();
												jump(row.session_id);
											}}>
											<span>{number(row)}</span>
											{title(row)}
										</a>
									</div>
								))}
							</section>
						</>
					)}
					{rows.map((row) => (
						<Chapter key={row.session_id} row={row} art={art} />
					))}
				</main>
			)}
		</div>
	);
}
