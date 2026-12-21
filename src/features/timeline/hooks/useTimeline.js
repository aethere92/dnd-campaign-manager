import { useMemo, useState, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getTimeline } from '@/features/timeline/api/timelineService';
import { useCampaign } from '@/features/campaign/CampaignContext';
import { getEventStyle } from '@/features/timeline/utils/eventStyles';

export function useTimeline() {
	const { campaignId } = useCampaign();
	const [searchQuery, setSearchQuery] = useState('');
	const [collapsedSessions, setCollapsedSessions] = useState(new Set());

	const { data, isLoading, error, refetch } = useQuery({
		queryKey: ['timeline', campaignId],
		queryFn: () => getTimeline(campaignId),
		enabled: !!campaignId,
	});

	// --- Actions ---

	const toggleSession = useCallback((sessionId) => {
		setCollapsedSessions((prev) => {
			const next = new Set(prev);
			if (next.has(sessionId)) {
				next.delete(sessionId);
			} else {
				next.add(sessionId);
			}
			return next;
		});
	}, []);

	const collapseAll = useCallback(() => {
		if (!data) return;
		const allIds = data.map((s) => s.session_id);
		setCollapsedSessions(new Set(allIds));
	}, [data]);

	const expandAll = useCallback(() => {
		setCollapsedSessions(new Set());
	}, []);

	// --- Filtering & Processing ---

	const query = searchQuery.toLowerCase().trim();
	const timelineItems = useMemo(() => {
		if (!data) return [];

		const items = [];
		let currentArcId = null;

		const isSearching = query.length > 0;
		// Process each session from the DB
		data.forEach((session) => {
			const sessionMatches = session.session_title?.toLowerCase().includes(query);
			const matches = (value) => value?.toLowerCase().includes(query);
			const events = session.events ?? [];
			const matchingEvents =
				!isSearching || sessionMatches
					? events
					: events.filter(
							(event) =>
								matches(event.title) || matches(event.description) || event.tags?.some((tag) => matches(tag?.name))
						);
			if (isSearching && !sessionMatches && !matchingEvents.length) return;

			// 2. Arc Logic (Only add Arc header if we are adding a session under it)
			if (session.arc_id && session.arc_id !== currentArcId) {
				items.push({
					type: 'arc_header',
					id: `arc-${session.arc_id}`,
					title: session.arc_title,
					description: session.arc_description,
					color: session.arc_attributes?.color || 'amber',
				});
				currentArcId = session.arc_id;
			} else if (!session.arc_id && currentArcId !== null) {
				currentArcId = null;
			}

			items.push({
				type: 'session',
				id: session.session_id,
				number: session.session_number ?? 999,
				dateLabel: session.session_date || 'Unknown Date',
				title: session.session_title,
				events: matchingEvents.map((event) => ({
					id: event.id,
					title: event.title ?? '',
					typeLabel: event.type?.replace(/_/g, ' ') || 'Event',
					description: event.description,
					tags: event.tags?.filter((tag) => tag && !tag.is_hidden) ?? [],
					style: getEventStyle(event.type),
				})),
				synopsis: session?.attributes?.synopsis || null,
				hasActiveSearch: isSearching, // Pass this down to disable toggles during search if desired
			});
		});

		return items;
	}, [data, query]);

	return {
		timelineItems,
		collapsedSessions,
		error,
		refetch,
		isLoading,
		searchQuery,
		setSearchQuery,
		toggleSession,
		expandAll,
		collapseAll,
	};
}
