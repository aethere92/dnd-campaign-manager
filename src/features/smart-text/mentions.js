import { escapeRegex } from '../../shared/utils/textUtils.js';

// Build once per campaign index. Longest names take priority over shorter aliases.
export function compileNames(tokens) {
	return tokens
		.filter(({ term }) => typeof term === 'string' && term.trim())
		.sort((a, b) => b.term.length - a.term.length)
		.map((token) => ({
			...token,
			lower: token.term.toLowerCase(),
			pattern: new RegExp('(?<![\\p{L}\\p{M}\\p{N}_])' + escapeRegex(token.term) + '(?![\\p{L}\\p{M}\\p{N}_])', 'giu'),
		}));
}

export function findEntityMatches(text, searchTokens, entityMap) {
	const lower = text.toLowerCase();
	const matches = [];
	for (const { entityId, lower: name, pattern } of searchTokens) {
		if (!lower.includes(name)) continue;
		const entity = entityMap.get(entityId);
		if (!entity) continue;
		for (const match of text.matchAll(pattern)) {
			const start = match.index,
				end = start + match[0].length;
			if (!matches.some((range) => start < range.end && end > range.start))
				matches.push({ start, end, text: match[0], entity });
		}
	}
	return matches.sort((a, b) => a.start - b.start);
}

const replaceMatches = (text, matches) => {
	if (matches.length === 0) return text;
	let result = '';
	let lastIndex = 0;
	for (const match of matches) {
		result += text.slice(lastIndex, match.start);
		result += `[${match.text}](#entity/${match.entity.id}/${match.entity.type})`;
		lastIndex = match.end;
	}
	result += text.slice(lastIndex);
	return result;
};

// Leave authored links, image destinations and inline code alone.
export function linkMentions(text, tokens, map) {
	if (typeof text !== 'string' || text.length < 3 || !tokens.length) return text ?? '';
	return text
		.split(/(\[[^\]\n]*\]\((?:[^()\n]|\([^()\n]*\))*\)|`[^`\n]*`)/g)
		.map((part, i) => (i % 2 || part.length < 3 ? part : replaceMatches(part, findEntityMatches(part, tokens, map))))
		.join('');
}
