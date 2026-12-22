// Runs a command with the local development database available.
//
//   node scripts/with-db.mjs next dev
//   node scripts/with-db.mjs prisma migrate dev
//
// When EMBEDDED_PG=1 (the local default) a real PostgreSQL 17 server is started
// from the `embedded-postgres` package, so no separate install is needed. In
// production set EMBEDDED_PG=0 and point DATABASE_URL at your hosted Postgres;
// this script then simply runs the command.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function loadEnv() {
  const file = path.join(root, ".env");
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
    if (!m || line.trim().startsWith("#")) continue;
    let value = m[2];
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (process.env[m[1]] === undefined) process.env[m[1]] = value;
  }
}

function portOpen(port) {
  return new Promise((resolve) => {
    const socket = net.connect({ port, host: "127.0.0.1" });
    socket.once("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.once("error", () => resolve(false));
  });
}

async function startEmbedded() {
  const url = new URL(process.env.DATABASE_URL);
  const port = Number(url.port || 5432);
  if (await portOpen(port)) return null; // already running (e.g. the dev server owns it)

  const dataDir =
    process.env.PG_DATA_DIR || path.join(os.homedir(), "dev", "pgdata", "shirdi-travels");
  mkdirSync(path.dirname(dataDir), { recursive: true });

  const { default: EmbeddedPostgres } = await import("embedded-postgres");
  const pg = new EmbeddedPostgres({
    databaseDir: dataDir,
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    port,
    persistent: true,
    initdbFlags: ["--encoding=UTF8", "--locale=C"],
    onLog: () => {},
    onError: (e) => {
      const text = String(e?.message ?? e);
      if (/FATAL|PANIC/.test(text)) console.error("[postgres]", text.trim());
    },
  });

  if (!existsSync(path.join(dataDir, "PG_VERSION"))) {
    console.log("[db] creating local PostgreSQL cluster in", dataDir);
    await pg.initialise();
  }
  await pg.start();
  const dbName = url.pathname.replace(/^\//, "");
  try {
    await pg.createDatabase(dbName);
    console.log("[db] created database", dbName);
  } catch {
    // database already exists
  }
  console.log(`[db] PostgreSQL ready on port ${port}`);
  return pg;
}

function run(command, args) {
  return new Promise((resolve) => {
    const bin = path.join(root, "node_modules", ".bin");
    const quote = (a) => (/[\s"&|<>^]/.test(a) ? `"${a.replace(/"/g, '\\"')}"` : a);
    const child = spawn([command, ...args].map(quote).join(" "), {
      cwd: root,
      stdio: "inherit",
      shell: true,
      env: {
        ...process.env,
        // Migrations and seeding need a direct connection; the app itself (next)
        // keeps the pooled one, which copes with many short-lived connections.
        ...(directUrl && command !== "next" ? { DATABASE_URL: directUrl } : {}),
        PATH: `${bin}${path.delimiter}${process.env.PATH}`,
      },
    });
    child.on("exit", (code) => resolve(code ?? 0));
    const forward = () => child.kill();
    process.on("SIGINT", forward);
    process.on("SIGTERM", forward);
  });
}

loadEnv();
const [command, ...args] = process.argv.slice(2);
if (!command) {
  console.error("usage: node scripts/with-db.mjs <command> [...args]");
  process.exit(1);
}
// Hosted Postgres add-ons (Neon, Vercel Postgres, Supabase) provide a pooled URL
// for the app and a direct one for migrations, under these names.
if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = process.env.POSTGRES_PRISMA_URL || process.env.POSTGRES_URL || "";
}
const directUrl =
  process.env.EMBEDDED_PG === "1"
    ? ""
    : process.env.DATABASE_URL_UNPOOLED || process.env.POSTGRES_URL_NON_POOLING || "";
if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is not set. Run `npm run setup` first.");
  process.exit(1);
}

let pg = null;
if (process.env.EMBEDDED_PG === "1") pg = await startEmbedded();

// `--` separates chained commands:  with-db.mjs prisma migrate deploy -- next dev
const chain = [[command]];
for (const a of args) {
  if (a === "--") chain.push([]);
  else chain[chain.length - 1].push(a);
}

let code = 0;
for (const [cmd, ...rest] of chain) {
  code = await run(cmd, rest);
  if (code !== 0) break;
}
if (pg) await pg.stop().catch(() => {});
process.exit(code);
