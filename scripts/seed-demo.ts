import "dotenv/config";
import { seedAll } from "../src/lib/seed";
import { extraSeed } from "../src/lib/extraSeed";
import { pool } from "../src/db";
async function main() {
 if (process.env.DEMO_MODE !== "true") throw new Error("DEMO_MODE=true required; use a separate demo database.");
 try { console.log(await seedAll()); await extraSeed(); } finally { await pool.end(); }
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
