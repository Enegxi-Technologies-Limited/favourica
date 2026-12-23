/**
 * Runs a real PostgreSQL server for local development (no Docker needed).
 * Data persists in ./.data/postgres. Stop with Ctrl+C.
 *
 * Run: npm run db:local   →   DATABASE_URL=postgres://postgres:postgres@localhost:5433/postgres
 */
import { existsSync } from "node:fs";
import EmbeddedPostgres from "embedded-postgres";

const databaseDir = ".data/postgres";
const pg = new EmbeddedPostgres({
  databaseDir,
  port: 5433,
  user: "postgres",
  password: "postgres",
  persistent: true,
  onLog: () => {},
});

async function main() {
  if (!existsSync(databaseDir)) await pg.initialise();
  await pg.start();
  console.log("Postgres ready on postgres://postgres:postgres@localhost:5433/postgres");

  const stop = async () => {
    await pg.stop();
    process.exit(0);
  };
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
