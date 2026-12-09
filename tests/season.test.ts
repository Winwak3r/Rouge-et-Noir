import { test } from "node:test";
import assert from "node:assert/strict";
import { currentSeason, resolveSeason } from "../src/lib/season.ts";

test("la saison change le 1er janvier à minuit, heure de Paris", () => {
  assert.equal(currentSeason(new Date("2026-12-31T22:59:59Z")), 2026); // 23:59:59 à Paris
  assert.equal(currentSeason(new Date("2026-12-31T23:00:00Z")), 2027); // 00:00:00 le 1er janvier à Paris
  assert.equal(currentSeason(new Date("2027-06-15T12:00:00Z")), 2027);
  assert.equal(currentSeason(new Date("2028-01-01T00:30:00Z")), 2028);
});
test("saison demandée : seulement si elle existe, sinon la saison courante", () => {
  assert.equal(resolveSeason("2026", [2027, 2026], 2027), 2026);
  assert.equal(resolveSeason(undefined, [2027, 2026], 2027), 2027);
  assert.equal(resolveSeason("1999", [2027, 2026], 2027), 2027);
  assert.equal(resolveSeason("abc", [2027, 2026], 2027), 2027);
});
