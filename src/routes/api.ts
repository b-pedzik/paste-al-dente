import { Hono } from "hono";
import { Database } from "bun:sqlite";
import MarkdownIt from "markdown-it";
import { createPaste, deletePaste, getPaste, incrementViews } from "../db";
import { calcExpiresAt, generateId, generateToken } from "../utils";
import { isRateLimited } from "../ratelimit";
import { encryptContent, decryptContent } from "../crypto";
import { getBaseUrl } from "../config";

const md = new MarkdownIt({ html: false, linkify: true, typographer: true });

const MAX_SIZE = 1024 * 1024; // 1MB
const VALID_EXPIRES = new Set(["5min", "1hour", "1day", "1week", "1month", "never"]);
const VALID_FORMATS = new Set(["text", "markdown"]);

// 10 pastes per minute per IP
const RATE_LIMIT_CREATE = 10;
// 30 decrypt attempts per minute per IP (brute-force protection)
const RATE_LIMIT_DECRYPT = 30;
const RATE_WINDOW_MS = 60_000;

function getIp(c: { req: { header: (h: string) => string | undefined } }): string {
	return (
		c.req.header("x-forwarded-for")?.split(",")[0].trim() ??
		c.req.header("cf-connecting-ip") ??
		"unknown"
	);
}

export function createApiRoutes(db: Database): Hono {
	const app = new Hono();

	app.post("/api/paste", async (c) => {
		const ip = getIp(c);
		if (isRateLimited(ip, RATE_LIMIT_CREATE, RATE_WINDOW_MS)) {
			return c.json({ error: "Too many requests", retry_after: 60 }, 429);
		}

		let body: Record<string, unknown>;
		try {
			body = await c.req.json();
		} catch {
			return c.json({ error: "Invalid JSON" }, 400);
		}

		const content = body.content;
		if (typeof content !== "string" || content.length === 0) {
			return c.json({ error: "content is required" }, 400);
		}
		if (content.length > MAX_SIZE) {
			return c.json({ error: "content exceeds 1MB limit" }, 413);
		}

		const password =
			typeof body.password === "string" && body.password.length > 0 ? body.password : null;

		const title = typeof body.title === "string" ? body.title : null;
		const filename =
			typeof body.filename === "string" && body.filename.length > 0 ? body.filename : null;
		const lang = typeof body.lang === "string" ? body.lang : "plaintext";
		const format =
			typeof body.format === "string" && VALID_FORMATS.has(body.format) ? body.format : "text";
		const expire =
			typeof body.expire === "string" && VALID_EXPIRES.has(body.expire) ? body.expire : "1week";

		const now = Math.floor(Date.now() / 1000);
		const id = generateId();
		const delete_token = generateToken();
		const expires_at = calcExpiresAt(expire, now);

		const storedContent = password ? await encryptContent(content, password) : content;

		createPaste(db, {
			id,
			title,
			filename,
			content: storedContent,
			lang,
			format,
			created_at: now,
			expires_at,
			delete_token,
			is_encrypted: password ? 1 : 0,
		});

		const base = getBaseUrl(c.req.url);
		const url = password
			? `${base}/${id}?password=${encodeURIComponent(password)}`
			: `${base}/${id}`;
		const raw = password
			? `${base}/raw/${id}?password=${encodeURIComponent(password)}`
			: `${base}/raw/${id}`;

		return c.json(
			{
				id,
				url,
				raw,
				delete_token,
				encrypted: !!password,
				expires_at: expires_at ? new Date(expires_at * 1000).toISOString() : null,
			},
			201,
		);
	});

	app.get("/api/paste/:id", async (c) => {
		const paste = getPaste(db, c.req.param("id"));
		if (!paste) return c.json({ error: "Not found" }, 404);

		let content = paste.content;

		if (paste.is_encrypted) {
			const ip = getIp(c);
			if (isRateLimited(`decrypt:${ip}`, RATE_LIMIT_DECRYPT, RATE_WINDOW_MS)) {
				return c.json({ error: "Too many requests", retry_after: 60 }, 429);
			}

			const password = c.req.query("password");
			if (!password) {
				return c.json({ error: "Password required", encrypted: true }, 401);
			}

			const decrypted = await decryptContent(paste.content, password);
			if (decrypted === null) {
				return c.json({ error: "Wrong password" }, 403);
			}
			content = decrypted;
		}

		incrementViews(db, paste.id);

		const result: Record<string, unknown> = {
			id: paste.id,
			title: paste.title,
			filename: paste.filename,
			content,
			lang: paste.lang,
			format: paste.format,
			encrypted: !!paste.is_encrypted,
			views: paste.views + 1,
			created_at: new Date(paste.created_at * 1000).toISOString(),
			expires_at: paste.expires_at ? new Date(paste.expires_at * 1000).toISOString() : null,
		};

		if (paste.format === "markdown") {
			result.rendered = md.render(content);
		}

		return c.json(result);
	});

	app.delete("/api/paste/:id", (c) => {
		const token = c.req.query("token");
		if (!token) return c.json({ error: "token required" }, 400);

		const deleted = deletePaste(db, c.req.param("id"), token);
		if (!deleted) return c.json({ error: "Not found or wrong token" }, 404);

		return c.json({ deleted: true });
	});

	return app;
}
