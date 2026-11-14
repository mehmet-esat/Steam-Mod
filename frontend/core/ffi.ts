// Millennium's FFI JSON-parses string return values that look like JSON or numbers,
// so backend results are normalized back to text here.

export function asText(v: unknown): string {
	if (v === null || v === undefined) return '';
	if (typeof v === 'string') return v;
	if (typeof v === 'object') return JSON.stringify(v);
	return String(v);
}

/** Decodes the backend's "<status>\n<body>" http_get response. */
export function parseHttp(v: unknown): { status: number; body: string } {
	const text = asText(v);
	const nl = text.indexOf('\n');
	const head = nl === -1 ? text : text.slice(0, nl);
	const status = /^\d+$/.test(head.trim()) ? Number(head.trim()) : 0;
	if (status === 0) return { status: 0, body: '' };
	return { status, body: nl === -1 ? '' : text.slice(nl + 1) };
}
