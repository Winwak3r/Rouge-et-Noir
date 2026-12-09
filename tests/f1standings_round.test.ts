import { test } from "node:test";
import assert from "node:assert/strict";
import { parseStandingsRound, isStandingsBehind } from "../src/lib/f1Standings.ts";

test("parseStandingsRound lit la manche du classement", () => {
  assert.equal(parseStandingsRound({ MRData: { StandingsTable: { StandingsLists: [{ round: "22" }] } } }), 22);
  assert.equal(parseStandingsRound({}), null);
});
test("isStandingsBehind : retard de l'API détecté", () => {
  assert.equal(isStandingsBehind(21, 22), true);
  assert.equal(isStandingsBehind(22, 22), false);
  assert.equal(isStandingsBehind(null, 5), true);
  assert.equal(isStandingsBehind(3, null), false);
});

import { bustUrl } from "../src/lib/f1Standings.ts";
test("bustUrl : même adresse pendant 5 min, puis change", () => {
  const a = bustUrl("/2026/driverstandings.json?limit=60", 1_000_000), b = bustUrl("/2026/driverstandings.json?limit=60", 1_100_000), c = bustUrl("/2026/driverstandings.json?limit=60", 1_400_000);
  assert.equal(a, b); assert.notEqual(a, c); assert.match(a, /\?limit=60&_=\d+$/);
});
