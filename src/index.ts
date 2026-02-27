import { Hono } from "hono";
import { logger } from "hono/logger";
import { openDb, deleteExpiredPastes } from "./db";
import { createApiRoutes } from "./routes/api";
import { createWebRoutes } from "./routes/web";

const db = openDb();

function cleanup() {
	const deleted = deleteExpiredPastes(db);
	if (deleted > 0) console.log(`[cleanup] deleted ${deleted} expired pastes`);
}

cleanup();
setInterval(cleanup, 5 * 60 * 1000);

const app = new Hono();
app.use("*", logger());
app.use("*", async (c, next) => {
	await next();
	c.res.headers.set("X-Robots-Tag", "noindex, nofollow");
});
app.route("/", createApiRoutes(db));
app.route("/", createWebRoutes(db));

const PORT = Number(process.env.PORT ?? 3000);
console.log(`paste-al-dente running on http://localhost:${PORT}`);

export default {
	port: PORT,
	fetch: app.fetch,
	maxRequestBodySize: 1.5 * 1024 * 1024, // 1.5MB — rejects at transport layer before handler
};
