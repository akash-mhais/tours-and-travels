// Creates .env from .env.example with freshly generated local secrets.
// Safe to re-run: an existing .env is never overwritten.
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const target = path.join(root, ".env");

if (existsSync(target)) {
  console.log(".env already exists — left untouched.");
  process.exit(0);
}

const secret = (bytes) => randomBytes(bytes).toString("base64url");
const dbPassword = secret(12);

const env = readFileSync(path.join(root, ".env.example"), "utf8")
  .replace("__DB_PASSWORD__", dbPassword)
  .replace("__AUTH_SECRET__", secret(48))
  .replace("__ADMIN_PASSWORD__", secret(9));

writeFileSync(target, env);
console.log("Created .env with generated secrets. The admin sign-in is under ADMIN_EMAIL / ADMIN_PASSWORD.");
