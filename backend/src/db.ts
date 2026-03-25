import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(currentDir, "..");

function runMigrations(db: Database.Database): void {
  const migrationsDir = path.resolve(backendRoot, "migrations");
  const migrationFiles = fs
    .readdirSync(migrationsDir)
    .filter((file) => file.endsWith(".sql"))
    .sort();

  for (const migrationFile of migrationFiles) {
    const sql = fs.readFileSync(path.join(migrationsDir, migrationFile), "utf-8");
    db.exec(sql);
  }
}

function ensureRoomsTitleColumn(db: Database.Database): void {
  const columns = db
    .prepare("PRAGMA table_info(rooms)")
    .all() as Array<{ name: string }>;

  if (columns.some((column) => column.name === "title")) {
    return;
  }

  db.exec("ALTER TABLE rooms ADD COLUMN title TEXT;");
  db.exec(`
    UPDATE rooms
    SET title = 'Retro ' || substr(created_at, 1, 10) || ' ' || substr(id, 1, 6)
    WHERE title IS NULL OR trim(title) = '';
  `);
}

function ensureRoomsVoteLimitColumn(db: Database.Database): void {
  const columns = db
    .prepare("PRAGMA table_info(rooms)")
    .all() as Array<{ name: string }>;

  if (columns.some((column) => column.name === "vote_limit")) {
    return;
  }

  db.exec("ALTER TABLE rooms ADD COLUMN vote_limit INTEGER;");
  db.exec(`
    UPDATE rooms
    SET vote_limit = 6
    WHERE vote_limit IS NULL OR vote_limit < 1;
  `);
}

function ensureLegacyColumnNames(db: Database.Database): void {
  db.exec(`
    UPDATE cards
    SET column_name = 'What went well'
    WHERE column_name = 'Went well';
  `);

  db.exec(`
    UPDATE cards
    SET column_name = 'What could be better'
    WHERE column_name = 'Improve';
  `);
}

function ensureCardMergeColumns(db: Database.Database): void {
  const columns = db
    .prepare("PRAGMA table_info(cards)")
    .all() as Array<{ name: string }>;

  if (!columns.some((column) => column.name === "merged_into_card_id")) {
    db.exec("ALTER TABLE cards ADD COLUMN merged_into_card_id TEXT;");
  }

  if (!columns.some((column) => column.name === "merged_order")) {
    db.exec("ALTER TABLE cards ADD COLUMN merged_order INTEGER;");
  }
}

export function initDb(dbPath?: string): Database.Database {
  const resolvedDbPath = dbPath ?? path.resolve(backendRoot, "data/retroboard.db");

  fs.mkdirSync(path.dirname(resolvedDbPath), { recursive: true });
  const db = new Database(resolvedDbPath);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");

  runMigrations(db);
  ensureRoomsTitleColumn(db);
  ensureRoomsVoteLimitColumn(db);
  ensureLegacyColumnNames(db);
  ensureCardMergeColumns(db);
  return db;
}
