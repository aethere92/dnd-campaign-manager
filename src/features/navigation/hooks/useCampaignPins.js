import { useState } from 'react';
import { storage } from '@/shared/utils/storage';

export function useCampaignPins(campaignId) {
	const key = 'campaign-pins:' + campaignId;
	const [ids, setIds] = useState(() => {
		const saved = storage.getJSON(key, []);
		return Array.isArray(saved) ? saved : [];
	});
	function toggle(id) {
		const next = ids.includes(id) ? ids.filter((i) => i !== id) : [...ids, id];
		storage.setJSON(key, next);
		setIds(next);
	}
	return { ids, toggle };
}
