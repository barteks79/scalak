import assert from "node:assert/strict";
import { test } from "node:test";

Object.assign(process.env, { BETTER_AUTH_SECRET: "x".repeat(32), BETTER_AUTH_URL: "http://localhost:3000" });
let n = 0;
const load = (url) => {
  process.env.DATABASE_URL = url;
  return import(`../env.ts?${n++}`);
};

test("baza w sieci bez szyfrowania jest odrzucana, a lokalna i szyfrowana działają", async (t) => {
  t.mock.method(console, "error", () => {});
  for (const url of [
    "postgresql://a:b@127.0.0.1:54322/postgres",
    "postgresql://a:b@localhost/postgres",
    "postgresql://a:b@db.example:5432/postgres?sslmode=require",
    "postgresql://a:b@db.example/postgres?x=1&sslmode=verify-full",
  ])
    await assert.doesNotReject(load(url), url);
  for (const url of [
    "postgresql://a:b@db.example:5432/postgres",
    "postgresql://a:b@localhost.example/postgres",
    "postgresql://a:b@db.example/postgres?sslmode=disable",
    "postgresql://a:b@db.example/postgres?sslmode=prefer",
  ])
    await assert.rejects(load(url), url);
});
