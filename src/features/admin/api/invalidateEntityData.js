// All current query families except storage-listing are derived from campaign data.
// Include inactive queries so the next mount (even a tooltip) refreshes stale data.
export function invalidateEntityData(queryClient) {
	return queryClient.invalidateQueries({ predicate: ({ queryKey }) => queryKey[0] !== 'storage-listing' });
}
