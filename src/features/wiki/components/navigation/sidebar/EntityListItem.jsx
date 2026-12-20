import { Link } from 'react-router-dom';
import { resolveImageUrl } from '@/shared/utils/imageUtils';
import { resolveEntityIcon } from '@/domain/entity/config/entityIcons';
import { PriorityIcon } from './PriorityIcon';
import { StatusIcon } from './StatusIcon';
import { PinButton } from './PinButton';

export function EntityListItem({ item, controls }) {
	const { entityId, pins, routes, select } = controls;
	const image = resolveImageUrl(item.attributes, 'icon', item.id) || resolveImageUrl(item.attributes, 'any', item.id);
	const Icon = resolveEntityIcon(item);
	const status = item.affinity !== 'unknown' ? item.affinity : item.status;
	const showStatus = ['npc', 'faction', 'quest'].includes(item.type) && status !== 'unknown';
	const sub = showStatus ? status : item.heroSubtitle;
	return (
		<div className='cn-entry'>
			<Link
				to={routes.wikiEntity(item.type, item.id)}
				aria-current={entityId === item.id ? 'page' : undefined}
				onClick={select}>
				<span className='cn-thumb'>
					<Icon />
					{image && (
						<img
							key={image}
							alt=''
							loading='lazy'
							src={image}
							onError={(e) => {
								e.currentTarget.hidden = true;
							}}
						/>
					)}
				</span>
				<span className='cn-label'>
					<span>{item.name}</span>
					{sub && (
						<small title={String(sub)}>
							{showStatus && <StatusIcon entity={item} />}
							<span>{String(sub)}</span>
						</small>
					)}
				</span>
				{item.type === 'quest' && item.meta.priority && <PriorityIcon priority={item.meta.priority} />}
			</Link>
			<PinButton item={item} pins={pins} />
		</div>
	);
}
