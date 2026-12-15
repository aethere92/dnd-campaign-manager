import { ChevronRight, ChevronDown } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PinButton } from './PinButton';

export function CollapsibleGroup({ node, controls, children }) {
	const { closed, toggle, routes, entityId, pins, select } = controls;
	const { item, id, title } = node;
	const open = !closed.has(id);
	const chevron = open ? <ChevronDown /> : <ChevronRight />;
	const count = <span className='cn-count'>{node.children.length}</span>;
	return (
		<>
			{item ? (
				<div className='cn-group cn-parent'>
					<button aria-expanded={open} aria-label={(open ? 'Collapse ' : 'Expand ') + title} onClick={() => toggle(id)}>
						{chevron}
					</button>
					<Link
						to={routes.wikiEntity(item.type, id)}
						title={title}
						aria-current={entityId === id ? 'page' : undefined}
						onClick={select}>
						<span className='cn-group-title'>{title}</span>
					</Link>
					{count}
					<PinButton item={item} pins={pins} />
				</div>
			) : (
				<button className='cn-group' aria-expanded={open} onClick={() => toggle(id)}>
					{chevron}
					<span className='cn-group-title'>{title}</span>
					{count}
				</button>
			)}
			{open && <div className='cn-branch'>{children}</div>}
		</>
	);
}
