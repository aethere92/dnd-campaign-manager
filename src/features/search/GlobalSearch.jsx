import { useRef } from 'react';
import { SearchModal } from './components/SearchModal';
import { useGlobalSearch } from '@/features/search/hooks/useGlobalSearch';

export default function GlobalSearch() {
	const vm = useGlobalSearch();
	const inputRef = useRef(null);

	if (!vm.isOpen) return null;

	return <SearchModal vm={vm} inputRef={inputRef} />;
}
