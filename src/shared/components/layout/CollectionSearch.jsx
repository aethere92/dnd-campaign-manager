import { Search } from 'lucide-react';
import './collections.css';

export default function CollectionSearch({ label, value, update }) {
	return (
		<label className='cp-find'>
			<Search size={16} />
			<input
				aria-label={label}
				type='search'
				placeholder={label}
				value={value}
				onChange={(e) => update(e.target.value)}
			/>
		</label>
	);
}
