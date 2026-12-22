// Versioned schema migrations (ROADMAP G12.1). Every change to the database schema is a numbered
// entry below, applied once in order inside a transaction and recorded in schema_migrations.
//
// Rules: never edit or renumber an entry that has shipped; add a new one instead. A database
// that records a migration this code does not know (it was opened by a newer Wayline) or whose
// recorded checksum differs from the entry here refuses to start, so an old build can never
// write to a schema it does not understand.
import { createHash } from "node:crypto";

const BASELINE = `
   CREATE TABLE IF NOT EXISTS schema_version(version INTEGER PRIMARY KEY,applied_at TEXT NOT NULL) STRICT;
   CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,email_hash TEXT UNIQUE,password_hash TEXT,profile TEXT NOT NULL,created_at INTEGER NOT NULL) STRICT;
   CREATE TABLE IF NOT EXISTS sessions(token_hash TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,csrf TEXT NOT NULL,expires_at INTEGER NOT NULL,created_at INTEGER NOT NULL DEFAULT 0,user_agent TEXT,last_seen_at INTEGER NOT NULL DEFAULT 0) STRICT;
   CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
   CREATE INDEX IF NOT EXISTS idx_sessions_expiry ON sessions(expires_at);
   CREATE TABLE IF NOT EXISTS mfa(user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,secret TEXT NOT NULL,enabled INTEGER NOT NULL DEFAULT 0,recovery_codes TEXT,created_at INTEGER NOT NULL,confirmed_at INTEGER,pending_secret TEXT,pending_created_at INTEGER,last_counter INTEGER) STRICT;
   CREATE TABLE IF NOT EXISTS pending_logins(token_hash TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,expires_at INTEGER NOT NULL) STRICT;
   CREATE INDEX IF NOT EXISTS idx_pending_logins_user ON pending_logins(user_id);
   CREATE TABLE IF NOT EXISTS recovery_tokens(token_hash TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,expires_at INTEGER NOT NULL,used_at INTEGER) STRICT;
   CREATE INDEX IF NOT EXISTS idx_recovery_tokens_user ON recovery_tokens(user_id);
   CREATE TABLE IF NOT EXISTS retained_transactions(id TEXT PRIMARY KEY,payload TEXT NOT NULL,expires_at INTEGER NOT NULL) STRICT;
   CREATE TABLE IF NOT EXISTS records(id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,kind TEXT NOT NULL,payload TEXT NOT NULL,version INTEGER NOT NULL DEFAULT 1,created_at INTEGER NOT NULL,updated_at INTEGER NOT NULL,expires_at INTEGER,dedupe_hash TEXT) STRICT;
   CREATE TABLE IF NOT EXISTS journey_observations(journey_id TEXT PRIMARY KEY REFERENCES records(id) ON DELETE CASCADE,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,journey_version INTEGER NOT NULL,payload TEXT NOT NULL,observed_at INTEGER NOT NULL) STRICT;
   CREATE INDEX IF NOT EXISTS idx_records_user_kind_time ON records(user_id,kind,updated_at DESC);
   CREATE INDEX IF NOT EXISTS idx_records_expiry ON records(expires_at) WHERE expires_at IS NOT NULL;
   CREATE TABLE IF NOT EXISTS shares(id TEXT PRIMARY KEY,token_hash TEXT UNIQUE NOT NULL,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,journey_id TEXT NOT NULL REFERENCES records(id) ON DELETE CASCADE,scopes TEXT NOT NULL,expires_at INTEGER NOT NULL) STRICT;
   CREATE INDEX IF NOT EXISTS idx_shares_user ON shares(user_id);
   CREATE TABLE IF NOT EXISTS audit(id TEXT PRIMARY KEY,user_id TEXT,action TEXT NOT NULL,resource_id TEXT,at INTEGER NOT NULL) STRICT;
   CREATE INDEX IF NOT EXISTS idx_audit_user_time ON audit(user_id,at DESC);
   CREATE TABLE IF NOT EXISTS jobs(id TEXT PRIMARY KEY,kind TEXT NOT NULL,payload TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'pending',attempts INTEGER NOT NULL DEFAULT 0,max_attempts INTEGER NOT NULL DEFAULT 8,interval_ms INTEGER,run_at INTEGER NOT NULL,leased_until INTEGER,leased_by TEXT,lease_token TEXT,last_error TEXT,created_at INTEGER NOT NULL,updated_at INTEGER NOT NULL,user_id TEXT REFERENCES users(id) ON DELETE CASCADE) STRICT;
   CREATE INDEX IF NOT EXISTS idx_jobs_status_run ON jobs(status,run_at);
   CREATE UNIQUE INDEX IF NOT EXISTS idx_jobs_recurring_kind ON jobs(kind) WHERE interval_ms IS NOT NULL;
   INSERT OR IGNORE INTO schema_version VALUES(1,datetime('now'));`;

// Entries 2 to 5 wrap the column upgrades that existed before this runner. They stay idempotent,
// because a database created before 2026-09-15 may already have any of those columns.
export const MIGRATIONS = [
  { id: 1, name: "baseline schema", sql: BASELINE },
  { id: 2, name: "session device columns", up: (store) => store.migrateSessionColumns() },
  { id: 3, name: "job owner, lease token and push dedupe", up: (store) => store.migrateJobsColumns() },
  { id: 4, name: "mfa replacement and replay columns", up: (store) => store.migrateMfaColumns() },
  { id: 5, name: "alert dedupe column", up: (store) => store.migrateRecordsColumns() },
  { id: 6, name: "encrypted messaging gateway", sql: `
    CREATE TABLE messaging(id TEXT PRIMARY KEY,kind TEXT NOT NULL,user_id TEXT REFERENCES users(id) ON DELETE CASCADE,phone_hash TEXT,unique_key TEXT UNIQUE,payload TEXT NOT NULL,version INTEGER NOT NULL DEFAULT 1,expires_at INTEGER NOT NULL,created_at INTEGER NOT NULL,updated_at INTEGER NOT NULL) STRICT;
    CREATE UNIQUE INDEX idx_messaging_binding_phone ON messaging(phone_hash) WHERE kind='binding';
    CREATE UNIQUE INDEX idx_messaging_binding_user ON messaging(user_id) WHERE kind='binding';
    CREATE INDEX idx_messaging_owner ON messaging(user_id,kind);
    CREATE INDEX idx_messaging_expiry ON messaging(expires_at);` },
];

const checksum = (m) => createHash("sha256").update(`${m.id}\n${m.name}\n${m.sql ?? ""}`).digest("hex");
const TABLE = "CREATE TABLE IF NOT EXISTS schema_migrations(id INTEGER PRIMARY KEY,name TEXT NOT NULL,checksum TEXT NOT NULL,applied_at TEXT NOT NULL) STRICT";

function appliedRows(db) {
  const exists = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='schema_migrations'").get();
  return exists ? db.prepare("SELECT id,name,checksum,applied_at FROM schema_migrations ORDER BY id").all() : [];
}

export function migrationStatus(db, migrations = MIGRATIONS) {
  const applied = appliedRows(db);
  const appliedIds = new Set(applied.map((row) => row.id));
  const latest = migrations.at(-1).id;
  const problems = applied.flatMap((row) => {
    const known = migrations.find((m) => m.id === row.id);
    if (!known) return [`migration ${row.id} (${row.name}) is recorded but unknown to this version`];
    return known && checksum(known) !== row.checksum ? [`migration ${row.id} (${row.name}) was changed after it was applied`] : [];
  });
  const pending = migrations.filter((m) => !appliedIds.has(m.id)).map((m) => m.id);
  return {
    ok: problems.length === 0 && pending.length === 0,
    current: applied.at(-1)?.id ?? 0,
    latest,
    pending,
    problems,
    applied: applied.map(({ id, name, applied_at }) => ({ id, name, appliedAt: applied_at })),
  };
}

export function runMigrations(store, migrations = MIGRATIONS) {
  store.db.exec(TABLE);
  const status = migrationStatus(store.db, migrations);
  if (status.problems.length)
    throw new Error(`The database schema cannot be used by this Wayline version: ${status.problems.join("; ")}.`);
  const ran = [];
  for (const migration of migrations.filter((m) => status.pending.includes(m.id))) {
    store.transaction(() => {
      if (migration.sql) store.db.exec(migration.sql);
      else migration.up(store);
      store.db
        .prepare("INSERT INTO schema_migrations(id,name,checksum,applied_at) VALUES(?,?,?,?)")
        .run(migration.id, migration.name, checksum(migration), new Date().toISOString());
    });
    ran.push(migration.id);
  }
  return ran;
}
