import { useState } from 'react';
import { ChevronDown, Star } from 'lucide-react';
import { getEntityConfig } from '@/domain/entity/config/entityConfig';

function Section({ title, children }) {
	const [open, setOpen] = useState(true);
	return (
		<section>
			<button className='cn-cap' aria-expanded={open} onClick={() => setOpen(!open)}>
				{title}
				<ChevronDown />
			</button>
			{open && children}
		</section>
	);
}

export function SidebarNav({ items, bookmarks, togglePin, onNavigate }) {
	const row = ({ key, path, Icon, active, label, count }) => (
		<button key={key} className='cn-row' aria-current={active ? 'page' : undefined} onClick={() => onNavigate(path)}>
			<Icon />
			{label}
			{count != null && <span className='cn-count'>{count}</span>}
		</button>
	);
	return (
		<nav className='cn-scroll cn-nav custom-scrollbar'>
			<Section title='Campaign'>{items.filter((i) => !i.isWiki).map(row)}</Section>
			<Section title='Wiki'>{items.filter((i) => i.isWiki).map(row)}</Section>
			<Section title='Pinned'>
				{!bookmarks.length && <p className='cn-hint'>Star an entry in the wiki index to pin it here.</p>}
				{bookmarks.map((item) => {
					const { icon: Icon } = getEntityConfig(item.type);
					return (
						<div key={item.id} className='cn-bookmark'>
							<button
								className='cn-row'
								title={item.name}
								aria-current={item.active ? 'page' : undefined}
								onClick={() => onNavigate(item.path)}>
								<Icon />
								<span className='truncate'>{item.name}</span>
							</button>
							<button
								className='cn-icon cn-unpin'
								aria-label={'Unpin ' + item.name}
								title='Unpin'
								onClick={() => togglePin(item.id)}>
								<Star fill='currentColor' />
							</button>
						</div>
					);
				})}
			</Section>
		</nav>
	);
}
