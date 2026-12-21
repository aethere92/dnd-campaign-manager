// The stored number orders rows. A campaign may start with a playable Session 00.
const prefix = /^(\d+)\s*[-\u2013\u2014]\s*/;
export function sessionLabel(title, fallback) {
	return title?.match(prefix)?.[1] ?? fallback;
}
export function sessionName(title) {
	return title.replace(prefix, '');
}
export function sessionNumber({ title, attributes }) {
	const value = sessionLabel(title, attributes?.session_number ?? attributes?.session);
	if (value == null || !/^\d+$/.test(String(value))) return null;
	return Number(value);
}
