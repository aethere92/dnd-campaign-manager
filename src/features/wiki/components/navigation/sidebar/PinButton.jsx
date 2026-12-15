import { Star } from 'lucide-react';
export function PinButton({ item, pins }) {
	const saved = pins.ids.includes(item.id);
	const label = (saved ? 'Unpin ' : 'Pin ') + item.name;
	return (
		<button
			aria-label={label}
			aria-pressed={saved}
			title={label}
			className='cn-icon cn-star'
			onClick={() => pins.toggle(item.id)}>
			<Star fill={saved ? 'currentColor' : 'none'} />
		</button>
	);
}
