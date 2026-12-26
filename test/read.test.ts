import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { describe as describeReading, readContact, type Reading } from "../src/index.ts";
import { checkContact, checkHttps, isDate } from "../src/validate.ts";

const dir = new URL("./shared/", import.meta.url);
const expected: Record<string, Record<string, string>> = JSON.parse(readFileSync(new URL("expected.json", dir), "utf8"));
const load = (name: string) => new Uint8Array(readFileSync(new URL(name, dir)));
const today = "2026-12-24";

test("gives the same answer as the Rust reader for every shared file", () => {
  const files = readdirSync(dir).filter((name) => name.endsWith(".wasm"));
  assert.deepEqual(files.sort(), Object.keys(expected).sort());
  for (const [name, answer] of Object.entries(expected)) {
    const { problem, ...got } = { problem: undefined, ...readContact(load(name), { today }) };
    assert.deepEqual(got, answer, name);
    assert.equal(problem !== undefined, answer.status === "invalid", name);
  }
});

test("never throws for a damaged file", () => {
  const good = load("found.wasm");
  for (let i = 0; i < good.length; i++) {
    readContact(good.subarray(0, i), { today });
    for (const flip of [0x01, 0x80, 0xff]) {
      const bad = good.slice();
      bad[i]! ^= flip;
      readContact(bad, { today });
    }
  }
});

test("works on a part of a larger buffer", () => {
  const good = load("found.wasm");
  const larger = new Uint8Array(good.length + 7);
  larger.set(good, 7);
  assert.equal(readContact(larger.subarray(7), { today }).status, "found");
});

test("uses the current day by default, and refuses a bad one", () => {
  assert.equal(readContact(load("expired.wasm")).status, "expired");
  assert.throws(() => readContact(load("found.wasm"), { today: "tomorrow" }), TypeError);
});

test("links and addresses", () => {
  for (const good of ["https://example.org", "https://a-b.example.org/x?y#z"]) assert.ok(checkHttps(good), good);
  for (const bad of ["https://example", "https://-a.org", "https://a-.org", "https://a..org", "https://example.org.",
    "https://example.org:443", "https://a@example.org", "HTTPS://example.org", "http://example.org", "https://"]) {
    assert.ok(!checkHttps(bad), bad);
  }
  assert.ok(checkContact("mailto:a@b.c"));
  for (const bad of ["mailto:@b.c", "mailto:a", "mailto:a@b", "mailto:a@b@c.d", "mailto:a,b@c.d", "a@b.c", "data:text/html,x"]) {
    assert.ok(!checkContact(bad), bad);
  }
});

test("dates", () => {
  for (const good of ["2028-02-29", "2026-12-31"]) assert.ok(isDate(good), good);
  for (const bad of ["2027-02-29", "2026-13-01", "2026-04-31", "2026-1-1", ""]) assert.ok(!isDate(bad), bad);
});

test("describe returns one plain sentence for every status", () => {
  const readings: Reading[] = [
    { status: "found", contact: "mailto:sec@example.org" },
    { status: "expired", contact: "mailto:sec@example.org", expires: "2025-01-01" },
    { status: "missing" },
    { status: "invalid", problem: "not a wasm file" },
  ];
  for (const reading of readings) {
    const sentence = describeReading(reading);
    assert.ok(sentence.endsWith("."), sentence);
    assert.doesNotMatch(sentence, /\b(safe|verified|trusted)\b/i);
  }
  const found = describeReading(readings[0]!);
  assert.match(found, /\bauthor\b/i);
  assert.match(found, /\bwrote\b/i);
  assert.ok(found.includes("mailto:sec@example.org"));
  assert.ok(describeReading(readings[1]!).includes("2025-01-01"));
  assert.ok(describeReading(readings[3]!).includes("not a wasm file"));
});
