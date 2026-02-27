const store = new Map<string, number[]>();

// Cleanup entries older than the window every 5 minutes
setInterval(
	() => {
		const cutoff = Date.now() - 60_000;
		for (const [ip, timestamps] of store) {
			if (timestamps.every((t) => t < cutoff)) store.delete(ip);
		}
	},
	5 * 60 * 1000,
);

export function isRateLimited(ip: string, limit: number, windowMs: number): boolean {
	const now = Date.now();
	const cutoff = now - windowMs;

	const timestamps = (store.get(ip) ?? []).filter((t) => t > cutoff);

	if (timestamps.length >= limit) {
		store.set(ip, timestamps);
		return true;
	}

	timestamps.push(now);
	store.set(ip, timestamps);
	return false;
}
