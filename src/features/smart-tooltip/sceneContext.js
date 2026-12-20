import { createContext } from 'react';
import { stripMarkdown } from '@/shared/utils/textUtils';

export const SessionEvents = createContext(null);

const common = new Set(
	'with from this that they their them into while which when then have were party could would there what about before after'.split(
		' '
	)
);
function words(text) {
	return new Set(
		text
			.toLowerCase()
			.match(/\p{L}{4,}/gu)
			?.filter((w) => !common.has(w))
	);
}

// Estimate where each timeline sentence belongs using uncommon words in
// three-paragraph windows. Compare later passages too to reduce early reveals.
function indexChapter(blocks, events) {
	const tokens = blocks.map((b) => words(b.textContent));
	const frequency = new Map();
	for (const set of tokens) for (const w of set) frequency.set(w, (frequency.get(w) || 0) + 1);
	const results = [];
	for (const event of events) {
		const text = stripMarkdown(event.description || '', { collapseWhitespace: true });
		for (const sentence of text.split(/(?<=[.!?])\s+/)) {
			const terms = [...words(sentence)].filter(
				(w) => frequency.has(w) && frequency.get(w) <= Math.max(4, blocks.length * 0.12)
			);
			if (terms.length < 3) continue;
			let best = 0,
				end = -1;
			for (let i = 0; i < blocks.length; i++) {
				const matches = terms.filter((w) => tokens[i].has(w) || tokens[i - 1]?.has(w) || tokens[i - 2]?.has(w));
				if (matches.length < 3 || matches.length < terms.length * 0.55) continue;
				const score = matches.reduce((s, w) => s + 1 / Math.sqrt(frequency.get(w)), 0);
				if (score >= best) {
					best = score;
					end = i;
				}
			}
			if (end >= 0) results.push({ end, sentence, title: event.title });
		}
	}
	return results.sort((a, b) => b.end - a.end);
}

const chapters = new WeakMap();
export function readPassage(anchor, events, name) {
	const story = anchor.closest('[data-session-prose]');
	const paragraph = anchor.closest('p,li');
	if (!story || !paragraph || !events) return {};
	let chapter = chapters.get(story);
	if (!chapter || chapter.events !== events || !chapter.blocks.includes(paragraph)) {
		const blocks = Array.from(story.querySelectorAll('p,li'));
		chapter = { blocks, events, notes: indexChapter(blocks, events) };
		chapters.set(story, chapter);
	}
	const index = chapter.blocks.indexOf(paragraph);
	const previous = chapter.blocks
		.slice(0, index)
		.reverse()
		.find((block) => Array.from(block.querySelectorAll('a[href]')).some((a) => a.href === anchor.href));
	const names = [name, anchor.textContent]
		.filter(Boolean)
		.map((s) => s.trim().toLowerCase())
		.filter((s) => s.length >= 3);
	const note =
		previous &&
		chapter.notes.find(
			({ end, sentence }) =>
				end < index &&
				names.some((n) =>
					(' ' + sentence.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ') + ' ').includes(
						' ' + n.replace(/[^\p{L}\p{N}]+/gu, ' ') + ' '
					)
				) &&
				!paragraph.textContent.includes(sentence)
		);
	return { scene: note, earlier: previous?.textContent };
}
