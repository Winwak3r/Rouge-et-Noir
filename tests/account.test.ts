import { test } from "node:test";
import assert from "node:assert/strict";
import { nicknameError, passwordError } from "../src/lib/signup.ts";
import { buildHistory, bestGp } from "../src/lib/profileStats.ts";

test("pseudo et mot de passe : règles partagées", () => {
  assert.equal(nicknameError("Ada"), undefined);
  assert.ok(nicknameError("ab"));
  assert.ok(nicknameError("Admin"));
  assert.ok(nicknameError("a<b>c"));
  assert.equal(passwordError("motdepasse1", "a@b.fr", "Ada"), undefined);
  assert.ok(passwordError("court", "a@b.fr", "Ada"));
  assert.ok(passwordError("ADA@B.FR", "ada@b.fr", "Ada"));
  assert.ok(passwordError("x".repeat(73), "a@b.fr", "Ada"));
});

const gps = [{ id: "g2", round: 2, name: "GP Deux", country: "Spain" }, { id: "g1", round: 1, name: "GP Un", country: "Australia" }, { id: "g3", round: 3, name: "GP Trois", country: "USA" }];
test("historique : tri par manche, Sprint optionnel, cumul, GP sans score ignorés", () => {
  const h = buildHistory(gps, [
    { gpId: "g1", session: "QUALIFYING", points: 4 }, { gpId: "g1", session: "RACE", points: 20 },
    { gpId: "g2", session: "SPRINT", points: 7 }, { gpId: "g2", session: "QUALIFYING", points: 6 }, { gpId: "g2", session: "RACE", points: 25 },
  ]);
  assert.deepEqual(h.map((x) => [x.round, x.sprint, x.total, x.cumulative]), [[1, null, 24, 24], [2, 7, 38, 62]]);
  assert.equal(bestGp(h)?.name, "GP Deux");
  assert.equal(bestGp([]), null);
});

import { buildSeasonResult, positionLabel } from "../src/lib/profileStats.ts";
const stand = { rank: 1, totalPoints: 120, gpWins: 5, winnersFound: 4, qualiPoints: 30, sprintPoints: 10, racePoints: 80 };
test("historique par saison : Champion seulement pour une saison terminée", () => {
  const past = buildSeasonResult({ season: 2025, current: 2026, players: 6, topCount: 1, gpCompleted: 22, standing: stand });
  assert.equal(past.champion, true);
  assert.equal(positionLabel(past), "Champion");
  const now = buildSeasonResult({ season: 2026, current: 2026, players: 6, topCount: 1, gpCompleted: 10, standing: stand });
  assert.equal(now.champion, false);
  assert.equal(now.ongoing, true);
  assert.equal(positionLabel(now), "1er");
});
test("historique par saison : ex æquo et positions suivantes", () => {
  const tiedPast = buildSeasonResult({ season: 2025, current: 2026, players: 6, topCount: 2, gpCompleted: 22, standing: stand });
  assert.equal(positionLabel(tiedPast), "Champion (ex æquo)");
  const second = buildSeasonResult({ season: 2025, current: 2026, players: 6, topCount: 1, gpCompleted: 20, standing: { ...stand, rank: 2 } });
  assert.deepEqual([second.champion, positionLabel(second)], [false, "2ème"]);
});
