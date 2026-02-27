import { nanoid } from "nanoid";

const EXPIRY_SECONDS: Record<string, number> = {
	"5min": 300,
	"1hour": 3600,
	"1day": 86400,
	"1week": 604800,
	"1month": 2592000,
};

export function generateId(): string {
	return nanoid(8);
}

export function generateToken(): string {
	return nanoid(32);
}

export function calcExpiresAt(expire: string, now: number): number | null {
	if (expire === "never") return null;
	const seconds = EXPIRY_SECONDS[expire] ?? EXPIRY_SECONDS["1week"];
	return now + seconds;
}
