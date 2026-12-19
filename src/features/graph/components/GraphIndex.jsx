import { DmEditLink } from '@/shared/components/ui/DmAccess';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useOutletContext } from 'react-router-dom';
import { ArrowUpRight, ChevronRight, PanelRightClose, PanelRightOpen, Network, X, ListFilter } from 'lucide-react';
import { getEntityConfig } from '@/domain/entity/config/entityConfig';
import { NavigationDrawer } from '@/features/navigation/components/NavigationDrawer';

export function Face({ node }) {
	const { icon: Icon, color } = getEntityConfig(node.type);
	const [failed, setFailed] = useState([]);
	const image = [node.portrait, node.cover].find((src) => src && !failed.includes(src));
	return (
		<i style={{ '--tone': color }}>
			{image ? (
				<img src={image} alt='' loading='lazy' onError={() => setFailed((previous) => [...previous, image])} />
			) : (
				<Icon />
			)}
		</i>
	);
}

export function GraphIndex({
	focus,
	entry,
	near,
	related,
	visible,
	edgesById,
	filter,
	changeFilter,
	visit,
	highlight,
	mark,
}) {
	const { indexSlot } = useOutletContext();
	const [mobile, setMobile] = useState(false);
	const [collapsed, setCollapsed] = useState(false);
	const { label, color } = getEntityConfig(focus.type);
	const close = () => (mobile ? setMobile(false) : setCollapsed(true));
	const Close = mobile ? X : PanelRightClose;
	const action = mobile ? 'Close connections' : 'Collapse connections';
	const shown = new Set(visible.map((n) => n.id));
	const section = (title, items) =>
		items.length > 0 && (
			<section>
				<div className='gi-group'>
					{title}
					<span>{items.length}</span>
				</div>
				{items.map((n) => {
					const edge = edgesById.get(n.id);
					const role = edge.relationship?.replaceAll('_', ' ').toLowerCase();
					const type = getEntityConfig(n.type);
					const description = role
						? (edge.source === focus.id ? focus.label + ' → ' + n.label : n.label + ' → ' + focus.label) + ' · ' + role
						: n.label;
					return (
						<button
							key={n.id}
							title={description}
							className='gi-row'
							data-lit={highlight === n.id}
							onFocus={() => mark(n.id)}
							onBlur={() => mark(null)}
							onMouseEnter={() => mark(n.id)}
							onMouseLeave={() => mark(null)}
							onClick={() => {
								setMobile(false);
								visit(n);
							}}>
							<Face node={n} />
							<span>
								<strong>{n.label}</strong>
								<small>
									<b style={{ background: type.color }} />
									{type.label}
									{role && role !== type.label.toLowerCase() && ' · ' + role}
								</small>
							</span>
							<ChevronRight size={15} />
						</button>
					);
				})}
			</section>
		);
	const panel = (
		<div className='cn-panel cn-index gi-panel' style={{ '--cn-tone': color }}>
			<div className='cn-heading'>
				<Network />
				Connections<span className='cn-count'>{near.length}</span>
				<button className='cn-icon' aria-label={action} title={action} onClick={close}>
					<Close />
				</button>
			</div>
			<Link to={entry} className='gi-hero' onClick={() => setMobile(false)}>
				{focus.cover && (
					<img
						src={focus.cover}
						alt=''
						onError={(e) => {
							e.currentTarget.hidden = true;
						}}
					/>
				)}
				<Face node={focus} />
				<span>
					<small>{label}</small>
					<strong>{focus.label}</strong>
				</span>
				<ArrowUpRight size={17} />
			</Link>
			<DmEditLink type={focus.type} id={focus.id} graphMode='focus' className='min-h-10 mx-3' />
			<label className='cn-search'>
				<ListFilter />
				<select aria-label='Connection type' value={filter} onChange={(e) => changeFilter(e.target.value)}>
					<option value=''>All types</option>
					{[...new Set(near.map((n) => n.type))].sort().map((t) => (
						<option key={t} value={t}>
							{getEntityConfig(t).labelPlural} ({near.filter((n) => n.type === t).length})
						</option>
					))}
				</select>
			</label>
			<div key={focus.id + filter + visible[0]?.id} className='cn-scroll custom-scrollbar gi-list'>
				{section('On the graph', visible)}
				{section(
					'Other connections',
					related.filter((n) => !shown.has(n.id))
				)}
			</div>
		</div>
	);
	return (
		<>
			{indexSlot &&
				createPortal(
					<button className='cn-browse' style={{ '--cn-tone': color }} onClick={() => setMobile(true)}>
						<Network size={16} />
						Connections
					</button>,
					indexSlot
				)}
			{mobile ? (
				<NavigationDrawer side='right' label='Connections' onClose={() => setMobile(false)}>
					{panel}
				</NavigationDrawer>
			) : (
				<aside className='cn-desktop cn-collection' aria-label='Connections'>
					{collapsed ? (
						<div className='cn-rail'>
							<button className='cn-reopen' onClick={() => setCollapsed(false)} title='Expand connections'>
								<PanelRightOpen />
								<span>Connections</span>
							</button>
						</div>
					) : (
						panel
					)}
				</aside>
			)}
		</>
	);
}
