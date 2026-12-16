// Data minimization checks (FH-11, FH-12): no third-party IP lookup, no full birth dates.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { parseMembers } from "../app/api-data.js";

const member = { name: "A", title: "Member", group: "Member" };

test("never keeps a full birth date from the API", () => {
  const [parsed] = parseMembers({ members: [{ ...member, birthDate: "2006-04-12" }] });
  assert.equal(parsed.birthday, undefined);
  assert.equal("birthDate" in parsed, false);
});

test("keeps only a day/month birthday, and only in that shape", () => {
  const parse = (birthday) => parseMembers({ members: [{ ...member, birthday }] })[0].birthday;
  assert.equal(parse("12/04"), "12/04");
  assert.equal(parse("12-04"), "12/04");
  for (const value of ["2006-04-12", "12/04/2006", "32/01", "01/13", "", 1204, null]) assert.equal(parse(value), undefined);
});

test("the site makes no IP or location lookups", () => {
  const sources = readdirSync(new URL("../app/", import.meta.url), { recursive: true })
    .filter((name) => /\.(t|j)sx?$/.test(name))
    .map((name) => readFileSync(new URL(`../app/${name.replaceAll("\\", "/")}`, import.meta.url), "utf8"));
  for (const source of sources) assert.doesNotMatch(source, /ipwho|ipapi|ipinfo|geolocation|ip-api/i);
  const deployGate = readFileSync(new URL("../scripts/prepare-vercel.mjs", import.meta.url), "utf8");
  assert.doesNotMatch(deployGate, /ipwho/);
});
