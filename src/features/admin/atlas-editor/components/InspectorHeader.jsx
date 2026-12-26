import { Trash2, X, MapPin, Image, Waypoints, Hexagon, Type } from 'lucide-react';
export default function InspectorHeader({ title, onDelete, onClose }) {
	const Icon = { Marker: MapPin, Label: Type, Region: Hexagon, Path: Waypoints, Overlay: Image }[title] || MapPin;
	return (
		<div className='shrink-0 flex gap-2 items-center px-4 py-2 border-b border-border bg-card'>
			<Icon size={16} className='text-primary' />
			<h2 className='flex-1 text-sm font-semibold'>{title}</h2>
			{onDelete && (
				<button
					type='button'
					className='p-2 rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive'
					title={'Delete ' + title}
					onClick={onDelete}>
					<Trash2 size={16} />
				</button>
			)}
			<button
				type='button'
				onClick={onClose}
				className='p-2 rounded-md hover:bg-muted text-muted-foreground'
				title='Close'>
				<X size={17} />
			</button>
		</div>
	);
}
