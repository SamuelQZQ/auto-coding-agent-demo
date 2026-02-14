import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

type DbGlobal = typeof globalThis & {
  __fesVideoDb?: Database.Database;
};

function resolveDbPath() {
  const configured = process.env.SQLITE_DB_PATH ?? "data/app.db";
  if (path.isAbsolute(configured)) return configured;
  return path.join(process.cwd(), configured);
}

function ensureDirectory(filePath: string) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
}

function readMigrationFiles(migrationsDir: string) {
  if (!fs.existsSync(migrationsDir)) return [];
  return fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith(".sql"))
    .sort()
    .map((file) => ({
      name: file,
      sql: fs.readFileSync(path.join(migrationsDir, file), "utf8"),
    }));
}

function ensureMigrations(db: Database.Database) {
  db.pragma("foreign_keys = ON");
  db.exec(
    "CREATE TABLE IF NOT EXISTS migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL DEFAULT (datetime('now')))"
  );

  const migrationsDir = path.join(process.cwd(), "data/migrations");
  const migrations = readMigrationFiles(migrationsDir);
  const applied = new Set<string>(
    (db.prepare("SELECT name FROM migrations").all() as Array<{ name: string }>).map(
      (r) => r.name
    )
  );

  const insertMigration = db.prepare(
    "INSERT INTO migrations (name) VALUES (?)"
  );

  const apply = db.transaction((name: string, sql: string) => {
    db.exec(sql);
    insertMigration.run(name);
  });

  for (const m of migrations) {
    if (applied.has(m.name)) continue;
    apply(m.name, m.sql);
  }
}

export function getDb() {
  const g = globalThis as DbGlobal;
  if (g.__fesVideoDb) return g.__fesVideoDb;

  const dbPath = resolveDbPath();
  ensureDirectory(dbPath);
  const db = new Database(dbPath);
  ensureMigrations(db);

  g.__fesVideoDb = db;
  return db;
}
