// Versioned schema migrations (ROADMAP G12.1): applied once in order, recorded with a checksum,
// rolled back on failure, and refused when the database is newer than the code or was edited.
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { Store } from "../server/store.mjs";
import { MIGRATIONS, runMigrations, migrationStatus } from "../server/migrations.mjs";

const KEY = "56".repeat(32);
// Every store a test opens is closed before its directory is removed; Windows refuses to delete
// an open SQLite file.
const opened = new Map();
function temporaryDirectory(t) {
  const directory = mkdtempSync(join(tmpdir(), "wayline-migrations-"));
  opened.set(directory, []);
  t.after(() => {
    for (const store of opened.get(directory))
      try {
        store.close();
      } catch {
        // Already closed by the test.
      }
    rmSync(directory, { recursive: true, force: true });
  });
  return directory;
}
function open(t, directory, options = {}) {
  const store = new Store({ directory, key: KEY, production: false, ...options });
  opened.get(directory).push(store);
  return store;
}

test("a new database applies every migration once and records it", (t) => {
  const directory = temporaryDirectory(t);
  const store = open(t, directory);
  const latest = MIGRATIONS.at(-1).id;
  assert.deepEqual(store.migrationsApplied, MIGRATIONS.map((m) => m.id));
  const status = store.migrationStatus();
  assert.equal(status.ok, true);
  assert.equal(status.current, latest);
  assert.deepEqual(status.pending, []);
  assert.deepEqual(status.applied.map((m) => m.id), MIGRATIONS.map((m) => m.id));
  store.close();
  const reopened = open(t, directory);
  assert.deepEqual(reopened.migrationsApplied, []);
  assert.equal(reopened.migrationStatus().ok, true);
});

test("a database created before the runner is upgraded without losing data", (t) => {
  const directory = temporaryDirectory(t);
  const legacy = new DatabaseSync(join(directory, "wayline.sqlite"));
  legacy.exec(`CREATE TABLE schema_version(version INTEGER PRIMARY KEY,applied_at TEXT NOT NULL) STRICT;
    INSERT INTO schema_version VALUES(1,'2026-09-01');
    CREATE TABLE users(id TEXT PRIMARY KEY,email_hash TEXT UNIQUE,password_hash TEXT,profile TEXT NOT NULL,created_at INTEGER NOT NULL) STRICT;
    CREATE TABLE sessions(token_hash TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,csrf TEXT NOT NULL,expires_at INTEGER NOT NULL) STRICT;
    INSERT INTO users VALUES('u1',NULL,NULL,'{}',1);
    INSERT INTO sessions VALUES('t1','u1','c1',9999999999999);`);
  legacy.close();
  const store = open(t, directory);
  assert.equal(store.migrationStatus().ok, true);
  const columns = store.db.prepare("PRAGMA table_info(sessions)").all().map((c) => c.name);
  assert.ok(columns.includes("user_agent") && columns.includes("last_seen_at"));
  assert.deepEqual({ ...store.db.prepare("SELECT token_hash,user_id,csrf FROM sessions").get() }, { token_hash: "t1", user_id: "u1", csrf: "c1" });
});

test("a database recording an unknown, newer migration refuses to open", (t) => {
  const directory = temporaryDirectory(t);
  const store = open(t, directory);
  store.db.prepare("INSERT INTO schema_migrations VALUES(?,?,?,?)").run(999, "from a newer Wayline", "x", new Date().toISOString());
  store.close();
  assert.throws(() => open(t, directory), /migration 999 \(from a newer Wayline\) is recorded but unknown to this version/);
});

test("a migration edited after it was applied refuses to open", (t) => {
  const directory = temporaryDirectory(t);
  const store = open(t, directory);
  store.db.exec("UPDATE schema_migrations SET checksum='tampered' WHERE id=1");
  store.close();
  assert.throws(() => open(t, directory), /migration 1 \(baseline schema\) was changed after it was applied/);
});

test("a failing migration rolls back its changes and stays pending", (t) => {
  const store = open(t, temporaryDirectory(t));
  const broken = [
    ...MIGRATIONS,
    {
      id: MIGRATIONS.at(-1).id + 1,
      name: "broken example",
      up: (s) => {
        s.db.exec("CREATE TABLE half_done(x INTEGER)");
        throw new Error("boom");
      },
    },
  ];
  assert.throws(() => runMigrations(store, broken), /boom/);
  assert.equal(store.db.prepare("SELECT name FROM sqlite_master WHERE name='half_done'").get(), undefined);
  assert.deepEqual(migrationStatus(store.db, broken).pending, [broken.at(-1).id]);
});

test("opening without migrating leaves a new database untouched", (t) => {
  const store = open(t, temporaryDirectory(t), { migrate: false });
  const status = store.migrationStatus();
  assert.equal(status.ok, false);
  assert.equal(status.current, 0);
  assert.deepEqual(status.pending, MIGRATIONS.map((m) => m.id));
  assert.equal(store.db.prepare("SELECT name FROM sqlite_master WHERE name='users'").get(), undefined);
});
