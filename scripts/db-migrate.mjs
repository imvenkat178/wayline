// Show or apply schema migrations (ROADMAP G12.1).
//   npm run db:status    list applied and pending migrations without changing the database
//   npm run db:migrate   apply pending migrations (the server also does this at startup)
// Uses DATA_DIR and DATA_ENCRYPTION_KEY like the server. Stop the server before migrating.
import { Store } from "../server/store.mjs";

const command = process.argv[2] ?? "status";
if (!["status", "up"].includes(command)) {
  console.error("Usage: node scripts/db-migrate.mjs status|up");
  process.exit(2);
}
let store;
try {
  store = new Store({ migrate: command === "up" });
  const status = store.migrationStatus();
  if (command === "up")
    console.log(store.migrationsApplied.length ? `Applied migrations ${store.migrationsApplied.join(", ")}.` : "No pending migrations.");
  for (const m of status.applied) console.log(`applied  ${String(m.id).padStart(3)}  ${m.name}  (${m.appliedAt})`);
  for (const id of status.pending) console.log(`pending  ${String(id).padStart(3)}`);
  for (const problem of status.problems) console.log(`problem  ${problem}`);
  console.log(`Schema ${status.current} of ${status.latest}: ${status.ok ? "up to date" : "not up to date"}.`);
  process.exitCode = status.ok ? 0 : 1;
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  store?.close();
}
