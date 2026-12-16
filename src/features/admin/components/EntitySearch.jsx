import { useState, useEffect, useRef } from 'react';
import { searchEntitiesByName } from '@/features/admin/api/adminService'; // <--- NEW IMPORT
import { useCampaign } from '@/features/campaign/CampaignContext';
import { Search, X, Loader2 } from 'lucide-react';

export default function EntitySearch({ onSelect, disabled = false, keepFocus = false }) {
	const { campaignId } = useCampaign();
	const [query, setQuery] = useState('');
	const [results, setResults] = useState([]);
	const [isOpen, setIsOpen] = useState(false);
	const [isLoading, setIsLoading] = useState(false);
	const wrapperRef = useRef(null);
	const inputRef = useRef(null);
	const [highlight, setHighlight] = useState(0);
	function search(text) {
		setQuery(text);
		setHighlight(0);
		setResults([]);
		setIsOpen(text.length >= 2);
		setIsLoading(text.length >= 2);
	}
	function navigateResults(e) {
		if (e.nativeEvent.isComposing || e.ctrlKey || e.metaKey || disabled) return;
		if (e.key === 'Escape') {
			setIsOpen(false);
			return;
		}
		if (!results.length || isLoading) return;
		if (e.key === 'Enter' && isOpen) {
			e.preventDefault();
			handleSelect(results[highlight]);
			return;
		}
		if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
		e.preventDefault();
		const next = isOpen ? (highlight + (e.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length : 0;
		setIsOpen(true);
		setHighlight(next);
		wrapperRef.current.querySelectorAll('[data-result]')[next]?.scrollIntoView({ block: 'nearest' });
	}

	// Close on click outside
	useEffect(() => {
		function handleClickOutside(event) {
			if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
				setIsOpen(false);
			}
		}
		document.addEventListener('mousedown', handleClickOutside);
		return () => document.removeEventListener('mousedown', handleClickOutside);
	}, [wrapperRef]);

	useEffect(() => {
		let cancelled = false;
		const doSearch = async () => {
			if (query.length < 2) {
				setResults([]);
				return;
			}
			setIsLoading(true);
			try {
				// <--- USE NEW SERVICE HERE
				const raw = await searchEntitiesByName(campaignId, query);

				// Deduplicate by entity id (sessions appear in both entities + sessions tables)
				const seen = new Set();
				const flat = raw.filter((item) => {
					if (seen.has(item.id)) return false;
					seen.add(item.id);
					return true;
				});

				// Client-side Sorting: Exact Match > Starts With > Includes
				flat.sort((a, b) => {
					const nameA = (a.name || '').toLowerCase();
					const nameB = (b.name || '').toLowerCase();
					const q = query.toLowerCase();

					// 1. Exact Match Priority
					if (nameA === q && nameB !== q) return -1;
					if (nameB === q && nameA !== q) return 1;

					// 2. Starts With Priority
					if (nameA.startsWith(q) && !nameB.startsWith(q)) return -1;
					if (nameB.startsWith(q) && !nameA.startsWith(q)) return 1;

					// 3. Shortest Name Priority (Less noise)
					return nameA.length - nameB.length;
				});

				if (!cancelled) setResults(flat);
			} catch (error) {
				console.error('Search failed', error);
			} finally {
				if (!cancelled) setIsLoading(false);
			}
		};

		const timeout = setTimeout(doSearch, 300);
		return () => {
			cancelled = true;
			clearTimeout(timeout);
		};
	}, [query, campaignId]);

	const handleSelect = (item) => {
		onSelect(item);
		search('');
		if (keepFocus) inputRef.current?.focus();
	};

	return (
		<div className='relative w-full' ref={wrapperRef}>
			{/* Label removed inside component for cleaner Bulk UI */}

			<div className='relative'>
				<input
					autoFocus
					ref={inputRef}
					aria-label='Search entries by name'
					onKeyDown={navigateResults}
					type='text'
					value={query}
					disabled={disabled && !keepFocus}
					readOnly={disabled}
					onChange={(e) => search(e.target.value)}
					placeholder='Search by name...'
					className='w-full pl-9 pr-8 py-2 bg-background border border-border rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-primary shadow-sm transition-shadow disabled:opacity-50 disabled:cursor-not-allowed'
				/>
				<Search className='absolute left-3 top-2.5 text-muted-foreground/60' size={14} />

				{query && (
					<button
						onClick={() => {
							search('');
							inputRef.current?.focus();
						}}
						className='absolute right-2 top-2 text-muted-foreground hover:text-foreground p-0.5 rounded'>
						<X size={14} />
					</button>
				)}
			</div>

			{/* Dropdown Results */}
			{isOpen && (results.length > 0 || isLoading) && (
				<div className='absolute z-50 w-full mt-1 bg-card border border-border rounded-lg shadow-xl max-h-60 overflow-y-auto overflow-x-hidden animate-in fade-in zoom-in-95 duration-100'>
					{isLoading ? (
						<div className='p-3 text-center text-xs text-muted-foreground flex items-center justify-center gap-2'>
							<Loader2 size={14} className='animate-spin' /> Searching...
						</div>
					) : (
						results.map((item, index) => (
							<button
								key={item.id}
								data-result=''
								data-highlight={highlight === index}
								disabled={disabled}
								type='button'
								onClick={() => handleSelect(item)}
								className='w-full text-left px-3 py-2 data-[highlight=true]:bg-primary/10 hover:bg-primary/5 border-b border-border/50 last:border-0 transition-colors group'>
								<div className='font-bold text-sm text-foreground group-hover:text-primary truncate'>{item.name}</div>
								<div className='flex items-center gap-2'>
									<span className='text-[10px] font-bold uppercase tracking-wider text-foreground bg-muted px-1.5 rounded group-hover:bg-primary/50'>
										{item.type}
									</span>
									{/* Description Snippet */}
									<span className='text-[10px] text-muted-foreground/60 truncate max-w-[200px]'>
										{item.description ? item.description.substring(0, 50) : ''}
									</span>
								</div>
							</button>
						))
					)}
				</div>
			)}

			{isOpen && !isLoading && results.length === 0 && query.length >= 2 && (
				<div className='absolute z-50 w-full mt-1 bg-card border border-border rounded-lg shadow-xl p-3 text-center text-xs text-muted-foreground'>
					No results for "{query}"
				</div>
			)}
		</div>
	);
}
