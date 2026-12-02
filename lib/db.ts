import Database from "better-sqlite3";
import bcrypt from "bcryptjs";
import fs from "node:fs";
import path from "node:path";
import { DEMO_PHOTOS } from "./photos";

/**
 * Single shared SQLite connection. The database file lives in ./data and is
 * created (and seeded with a demo potluck) the first time the app runs.
 */
const DB_PATH = process.env.DATABASE_PATH ?? path.join(process.cwd(), "data", "potluck.db");

declare global {
  var __potluckDb: Database.Database | undefined;
}

function open(): Database.Database {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  // `next build` opens the database from several workers at once. BEGIN IMMEDIATE
  // takes the write lock up front, so only the first one seeds; the others wait,
  // then see the users and skip seeding.
  db.transaction(() => {
    migrate(db);
    seedIfEmpty(db);
  }).immediate();
  return db;
}

function migrate(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      username      TEXT NOT NULL UNIQUE COLLATE NOCASE,
      name          TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      created_at    TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS events (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      slug       TEXT NOT NULL UNIQUE,
      title      TEXT NOT NULL,
      starts_at  TEXT NOT NULL,
      location   TEXT NOT NULL DEFAULT '',
      note       TEXT NOT NULL DEFAULT '',
      slots      TEXT NOT NULL DEFAULT '{}',
      host_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS members (
      event_id  INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      user_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      joined_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (event_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS dishes (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      event_id   INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name       TEXT NOT NULL,
      category   TEXT NOT NULL,
      tags       TEXT NOT NULL DEFAULT '',
      notes      TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS dishes_event ON dishes(event_id);
  `);
  const cols = db.prepare("PRAGMA table_info(dishes)").all() as { name: string }[];
  if (!cols.some((c) => c.name === "photo")) db.exec("ALTER TABLE dishes ADD COLUMN photo TEXT NOT NULL DEFAULT ''");
}

/** Demo data so the app is explorable immediately. Every demo user's password is "potluck123". */
function seedIfEmpty(db: Database.Database) {
  const { n } = db.prepare("SELECT COUNT(*) AS n FROM users").get() as { n: number };
  if (n > 0) return;

  const hash = bcrypt.hashSync("potluck123", 10);
  const addUser = db.prepare("INSERT INTO users (username, name, password_hash) VALUES (?, ?, ?)");
  const people = [
    ["maya", "Maya Tan"],
    ["sam", "Sam Okafor"],
    ["priya", "Priya Raman"],
    ["leo", "Leo Martins"],
  ];
  const ids = people.map(([u, name]) => Number(addUser.run(u, name, hash).lastInsertRowid));
  const [maya, sam, priya, leo] = ids;

  const nextSaturday = (() => {
    const d = new Date();
    d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7 || 7));
    const pad = (x: number) => String(x).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T18:30`;
  })();

  const eventId = Number(
    db
      .prepare(
        `INSERT INTO events (slug, title, starts_at, location, note, slots, host_id)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        "autumn-harvest",
        "Autumn Harvest & Board Game Night",
        nextSaturday,
        "Maya's place, 12 Holland Grove Rd",
        "Cosy jumpers encouraged. Bring your appetite and your most competitive Catan face. Games start at 8!",
        JSON.stringify({ appetizer: 1, main: 2, side: 2, dessert: 2, drink: 1 }),
        maya
      ).lastInsertRowid
  );

  const join = db.prepare("INSERT INTO members (event_id, user_id) VALUES (?, ?)");
  ids.forEach((id) => join.run(eventId, id));

  const dish = db.prepare(
    "INSERT INTO dishes (event_id, user_id, name, category, tags, notes, photo) VALUES (?, ?, ?, ?, ?, ?, ?)"
  );
  const add = (user: number, name: string, category: string, tags: string, notes: string) =>
    dish.run(eventId, user, name, category, tags, notes, DEMO_PHOTOS[name] ?? "");
  add(maya, "Butternut squash lasagna", "main", "vegetarian", "Feeds 8, comes in its own dish");
  add(sam, "Maple-roasted carrots", "side", "vegan,gluten-free,nut-free", "Feeds 6");
  add(priya, "Apple & oat crumble", "dessert", "vegetarian", "Bringing custard too");
  add(leo, "Mulled apple cider", "drink", "vegan,gluten-free,nut-free,dairy-free", "Big thermos, non-alcoholic");
}

export const db: Database.Database = globalThis.__potluckDb ?? (globalThis.__potluckDb = open());
