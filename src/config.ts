export const BASE_URL = (process.env.PASTE_AL_DENTE_URL ?? "").replace(/\/$/, "");

export function getBaseUrl(requestUrl: string): string {
	return BASE_URL || new URL(requestUrl).origin;
}
