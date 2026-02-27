import { Hono } from "hono";
import { serveStatic } from "hono/bun";
import { Database } from "bun:sqlite";
import MarkdownIt from "markdown-it";
import { getPaste, incrementViews } from "../db";
import { decryptContent } from "../crypto";
import { isRateLimited } from "../ratelimit";
import { renderView } from "../templates/view";
import { renderIndex } from "../templates/index";
import { renderLocked } from "../templates/locked";
import { getBaseUrl } from "../config";

const md = new MarkdownIt({ html: false, linkify: true, typographer: true });

// 30 decrypt attempts per minute per IP
const RATE_LIMIT_DECRYPT = 30;
const RATE_WINDOW_MS = 60_000;

function getIp(c: { req: { header: (h: string) => string | undefined } }): string {
	return (
		c.req.header("x-forwarded-for")?.split(",")[0].trim() ??
		c.req.header("cf-connecting-ip") ??
		"unknown"
	);
}

export function createWebRoutes(db: Database): Hono {
	const app = new Hono();

	app.use("/style.css", serveStatic({ path: "./public/style.css" }));
	app.use("/robots.txt", serveStatic({ path: "./public/robots.txt" }));
	app.use("/cli.sh", serveStatic({ path: "./cli.sh" }));
	app.use("/skill.md", serveStatic({ path: "./skill.md" }));

	app.get("/", (c) => {
		const base = getBaseUrl(c.req.url);
		return c.html(renderIndex(base));
	});

	app.get("/raw/:id", async (c) => {
		const paste = getPaste(db, c.req.param("id"));
		if (!paste) return c.notFound();

		let content = paste.content;

		if (paste.is_encrypted) {
			const ip = getIp(c);
			if (isRateLimited(`decrypt:${ip}`, RATE_LIMIT_DECRYPT, RATE_WINDOW_MS)) {
				return c.text("Too many requests", 429);
			}

			const password = c.req.query("password");
			if (!password) return c.text("Password required", 401);

			const decrypted = await decryptContent(paste.content, password);
			if (decrypted === null) return c.text("Wrong password", 403);
			content = decrypted;
		}

		incrementViews(db, paste.id);
		if (paste.filename) {
			c.header("Content-Disposition", `attachment; filename="${paste.filename}"`);
		}
		return c.text(content);
	});

	app.get("/:id", async (c) => {
		const id = c.req.param("id");
		if (id.includes(".")) return c.notFound();

		const paste = getPaste(db, id);
		if (!paste) return c.notFound();

		if (paste.is_encrypted) {
			const password = c.req.query("password");

			if (!password) {
				return c.html(renderLocked(id));
			}

			const ip = getIp(c);
			if (isRateLimited(`decrypt:${ip}`, RATE_LIMIT_DECRYPT, RATE_WINDOW_MS)) {
				return c.html(renderLocked(id, "Too many attempts. Try again in a minute."), 429);
			}

			const decrypted = await decryptContent(paste.content, password);
			if (decrypted === null) {
				return c.html(renderLocked(id, "Wrong password."), 403);
			}

			incrementViews(db, paste.id);
			const base = getBaseUrl(c.req.url);
			const renderedHtml = paste.format === "markdown" ? md.render(decrypted) : null;

			return c.html(
				renderView({
					id: paste.id,
					title: paste.title,
					filename: paste.filename,
					content: decrypted,
					lang: paste.lang,
					format: paste.format,
					renderedHtml,
					createdAt: paste.created_at,
					expiresAt: paste.expires_at,
					baseUrl: base,
					encrypted: true,
					password,
				}),
			);
		}

		incrementViews(db, paste.id);
		const base = getBaseUrl(c.req.url);
		const renderedHtml = paste.format === "markdown" ? md.render(paste.content) : null;

		return c.html(
			renderView({
				id: paste.id,
				title: paste.title,
				filename: paste.filename,
				content: paste.content,
				lang: paste.lang,
				format: paste.format,
				renderedHtml,
				createdAt: paste.created_at,
				expiresAt: paste.expires_at,
				baseUrl: base,
				encrypted: false,
				password: null,
			}),
		);
	});

	return app;
}
