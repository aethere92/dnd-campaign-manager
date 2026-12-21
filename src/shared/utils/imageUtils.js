import artwork from '@/domain/entity/config/entityArtwork.json';

/**
 * Centralized image URL resolution
 * Used by: EntityViewModel, EntityIndex, TooltipCard
 */

const IMAGE_KEYS = {
	background: ['background_image', 'background', 'Background', 'Background_image'],
	icon: ['icon', 'Icon', 'token', 'Token', 'portrait', 'Portrait'],
	any: ['background_image', 'background', 'image', 'Image', 'portrait', 'Portrait', 'icon', 'Icon'],
};

/**
 * Extract value from nested attribute structure
 */
const extractValue = (val) => {
	if (!val) return null;
	if (typeof val === 'string') return val;
	if (Array.isArray(val)) return val[0]?.value || val[0];
	if (typeof val === 'object' && val.value) return val.value;
	return null;
};

/**
 * Resolve image URL from attributes object
 * @param {Object} attributes - Entity attributes
 * @param {'background' | 'icon' | 'any'} type - Type of image to find
 * @param {string} [entityId] - Entity whose artwork is being displayed
 * @returns {string|null} - Resolved URL or null
 */
export const resolveImageUrl = (attributes, type = 'any', entityId) => {
	// Prefer a saved custom image over bundled art. Generic icons are placeholders.
	const fallback = type === 'any' ? artwork.background[entityId] || artwork.icon[entityId] : artwork[type]?.[entityId];
	const keys = IMAGE_KEYS[type] || IMAGE_KEYS.any;

	for (const key of keys) {
		const val = attributes?.[key] || attributes?.[key.toLowerCase()];
		const rawUrl = extractValue(val);

		if (typeof rawUrl === 'string' && rawUrl.trim()) {
			if (/^https?:\/\//i.test(rawUrl.trim())) return rawUrl.trim();
			if (import.meta.env.BASE_URL !== '/' && rawUrl.trim().startsWith(import.meta.env.BASE_URL)) return rawUrl.trim();
			// Clean path and prepend base URL
			const cleanPath = rawUrl
				.trim()
				.replace(/(\.\.\/)+/g, '')
				.replace(/^\//, '');

			if (fallback && cleanPath.startsWith('images/global/icons/')) continue;
			return `${import.meta.env.BASE_URL}${cleanPath}`;
		}
	}

	return fallback ? import.meta.env.BASE_URL + fallback : null;
};

// NOTE: parseAttributes used to live here as a second, weaker implementation
// that returned {} for array-shaped attributes — silently dropping DB rows of
// the form [{ name, value }]. The canonical version lives in
// @/domain/entity/utils/attributeParser and handles that shape correctly.
