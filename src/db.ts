import { Database } from "bun:sqlite";
import { join } from "path";

const DB_PATH = join(import.meta.dir, "../data/paste-al-dente.db");

export interface Paste {
	id: string;
	title: string | null;
	filename: string | null;
	content: string;
	lang: string;
	format: string;
	created_at: number;
	expires_at: number | null;
	delete_token: string;
	views: number;
	is_encrypted: number; // 0 | 1
}

export function initDb(db: Database): void {
	db.run(`
    CREATE TABLE IF NOT EXISTS pastes (
      id           TEXT PRIMARY KEY,
      title        TEXT,
      filename     TEXT,
      content      TEXT NOT NULL,
      lang         TEXT DEFAULT 'plaintext',
      format       TEXT DEFAULT 'text',
      created_at   INTEGER NOT NULL,
      expires_at   INTEGER,
      delete_token TEXT NOT NULL,
      views        INTEGER DEFAULT 0,
      is_encrypted INTEGER DEFAULT 0
    )
  `);
	db.run(`CREATE INDEX IF NOT EXISTS idx_expires ON pastes(expires_at)`);
	db.run("PRAGMA journal_mode=WAL");
	// migrate existing DBs
	try {
		db.run("ALTER TABLE pastes ADD COLUMN is_encrypted INTEGER DEFAULT 0");
	} catch {}
	try {
		db.run("ALTER TABLE pastes ADD COLUMN filename TEXT");
	} catch {}
}

export function openDb(): Database {
	const db = new Database(DB_PATH, { create: true });
	initDb(db);
	return db;
}

export function createPaste(db: Database, paste: Omit<Paste, "views">): void {
	db.run(
		`INSERT INTO pastes (id, title, filename, content, lang, format, created_at, expires_at, delete_token, is_encrypted)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
		[
			paste.id,
			paste.title,
			paste.filename,
			paste.content,
			paste.lang,
			paste.format,
			paste.created_at,
			paste.expires_at,
			paste.delete_token,
			paste.is_encrypted,
		],
	);
}

export function getPaste(db: Database, id: string): Paste | null {
	const now = Math.floor(Date.now() / 1000);
	return (
		db
			.query<Paste, [string, number]>(
				`SELECT * FROM pastes WHERE id = ? AND (expires_at IS NULL OR expires_at > ?)`,
			)
			.get(id, now) ?? null
	);
}

export function incrementViews(db: Database, id: string): void {
	db.run(`UPDATE pastes SET views = views + 1 WHERE id = ?`, [id]);
}

export function deleteExpiredPastes(db: Database): number {
	const now = Math.floor(Date.now() / 1000);
	return db.run(`DELETE FROM pastes WHERE expires_at IS NOT NULL AND expires_at <= ?`, [now])
		.changes;
}

export function deletePaste(db: Database, id: string, token: string): boolean {
	return db.run(`DELETE FROM pastes WHERE id = ? AND delete_token = ?`, [id, token]).changes > 0;
}
