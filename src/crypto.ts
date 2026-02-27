const ITERATIONS = 100_000;
const SALT_LEN = 16;
const IV_LEN = 12;

async function deriveKey(
	password: string,
	salt: Uint8Array,
	usage: KeyUsage[],
): Promise<CryptoKey> {
	const keyMaterial = await crypto.subtle.importKey(
		"raw",
		new TextEncoder().encode(password),
		"PBKDF2",
		false,
		["deriveKey"],
	);
	return crypto.subtle.deriveKey(
		{ name: "PBKDF2", salt: salt as BufferSource, iterations: ITERATIONS, hash: "SHA-256" },
		keyMaterial,
		{ name: "AES-GCM", length: 256 },
		false,
		usage,
	);
}

export async function encryptContent(plaintext: string, password: string): Promise<string> {
	const salt = crypto.getRandomValues(new Uint8Array(SALT_LEN));
	const iv = crypto.getRandomValues(new Uint8Array(IV_LEN));
	const key = await deriveKey(password, salt, ["encrypt"]);

	const ciphertext = await crypto.subtle.encrypt(
		{ name: "AES-GCM", iv },
		key,
		new TextEncoder().encode(plaintext),
	);

	const out = new Uint8Array(SALT_LEN + IV_LEN + ciphertext.byteLength);
	out.set(salt, 0);
	out.set(iv, SALT_LEN);
	out.set(new Uint8Array(ciphertext), SALT_LEN + IV_LEN);
	return Buffer.from(out).toString("base64");
}

export async function decryptContent(encrypted: string, password: string): Promise<string | null> {
	try {
		const buf = Buffer.from(encrypted, "base64");
		const salt = buf.subarray(0, SALT_LEN);
		const iv = buf.subarray(SALT_LEN, SALT_LEN + IV_LEN);
		const ciphertext = buf.subarray(SALT_LEN + IV_LEN);
		const key = await deriveKey(password, salt, ["decrypt"]);
		const plaintext = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, ciphertext);
		return new TextDecoder().decode(plaintext);
	} catch {
		return null; // wrong password or corrupted data
	}
}
