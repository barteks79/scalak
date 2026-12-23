// Tworzy od nowa pustą bazę do testów. Uruchamia go tylko playwright.config.ts.
import postgres from "postgres";

const target = new URL(process.env.DATABASE_URL ?? "");
const name = target.pathname.slice(1);
if (!name.startsWith("scalak_e2e_")) throw new Error(`To nie jest baza testowa: ${name}`);

target.pathname = "/postgres";
const sql = postgres(target.href, { max: 1, onnotice: () => {} });
await sql`drop database if exists ${sql(name)} with (force)`;
await sql`create database ${sql(name)}`;
await sql.end();
