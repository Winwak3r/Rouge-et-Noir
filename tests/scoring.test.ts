// Données explicitement fictives (identifiants D01…D20).
import { test } from "node:test";
import assert from "node:assert/strict";
import { scoreSession, scoreGrandPrix, maxPoints, rankParticipants, DEFAULT_RULES } from "../src/lib/scoring.ts";

const ids = (n: number) => Array.from({ length: n }, (_, i) => `D${String(i + 1).padStart(2, "0")}`);
const official = ids(20);

test("maximums théoriques", () => {
  assert.equal(maxPoints("QUALIFYING"), 10);
  assert.equal(maxPoints("RACE"), 29);
});

test("qualifs : pronostic parfait = 10", () => {
  assert.equal(scoreSession("QUALIFYING", ["D01", "D02", "D03"], official).total, 10);
});

test("qualifs : barème exact par position", () => {
  const s = scoreSession("QUALIFYING", ["D01", "D10", "D11"], official);
  assert.deepEqual(s.lines.map((l) => l.points), [5, 0, 0]);
});

test("qualifs : pilote du top 3 mal placé = 1 point", () => {
  const s = scoreSession("QUALIFYING", ["D02", "D01", "D03"], official);
  assert.deepEqual(s.lines.map((l) => [l.status, l.points]), [["MISPLACED", 1], ["MISPLACED", 1], ["EXACT", 2]]);
});

test("course : parfait = 29 ; chaque tranche de barème", () => {
  assert.equal(scoreSession("RACE", ids(10), official).total, 29);
  const pts = scoreSession("RACE", ids(10), official).lines.map((l) => l.points);
  assert.deepEqual(pts, [5, 4, 4, 3, 3, 2, 2, 2, 2, 2]);
});

test("course : pilote hors top 10 = 0 par défaut (in-top-n), 1 en mode always", () => {
  const pred = [...ids(9), "D15"];
  assert.equal(scoreSession("RACE", pred, official).lines[9].points, 0);
  const always = { ...DEFAULT_RULES, missPolicy: "always" as const };
  assert.equal(scoreSession("RACE", pred, official, always).lines[9].points, 1);
});

test("refuse doublons et longueurs invalides", () => {
  assert.throws(() => scoreSession("QUALIFYING", ["D01", "D01", "D02"], official));
  assert.throws(() => scoreSession("QUALIFYING", ["D01", "D02"], official));
  assert.throws(() => scoreSession("RACE", ids(10), ids(5)));
});

test("idempotence : même entrée, même résultat", () => {
  const a = scoreGrandPrix({ predictedQuali: ids(3), officialQuali: official, predictedRace: ids(10), officialRace: official });
  const b = scoreGrandPrix({ predictedQuali: ids(3), officialQuali: official, predictedRace: ids(10), officialRace: official });
  assert.deepEqual(a, b);
  assert.equal(a.total, 39);
});

test("GP partiel : qualifs seules", () => {
  const g = scoreGrandPrix({ predictedQuali: ids(3), officialQuali: official });
  assert.equal(g.race, null);
  assert.equal(g.total, 10);
});

test("classement : à égalité de points, 1) GP gagnés, 2) bons vainqueurs trouvés ; sinon égalité conservée", () => {
  const base = { racePoints: 0, exactCount: 0, gpPlayed: 1 };
  const r = rankParticipants([
    { userId: "A", totalPoints: 30, ...base, gpWins: 3, winnersFound: 0 },
    { userId: "B", totalPoints: 30, ...base, gpWins: 2, winnersFound: 5 },
    { userId: "C", totalPoints: 30, ...base, gpWins: 2, winnersFound: 3 },
    { userId: "E", totalPoints: 30, ...base, gpWins: 2, winnersFound: 3 },
    { userId: "D", totalPoints: 40, ...base, gpWins: 0, winnersFound: 0 },
  ]);
  assert.deepEqual(r.map((p) => [p.userId, p.rank]), [["D", 1], ["A", 2], ["B", 3], ["C", 4], ["E", 4]]);
});

test("Sprint : barème 5/3/3/2/2, maximum 15, top 5", () => {
  assert.equal(maxPoints("SPRINT"), 15);
  const s = scoreSession("SPRINT", ids(5), official);
  assert.deepEqual(s.lines.map((l) => l.points), [5, 3, 3, 2, 2]);
  assert.equal(s.total, 15);
  // barème Sprint distinct du barème course : P2 = 3 (et non 4)
  assert.equal(scoreSession("SPRINT", ids(5), official).lines[1].points, 3);
  assert.throws(() => scoreSession("SPRINT", ids(3), official));
});
test("Sprint : mal placé du top 5 = 1, hors top 5 = 0", () => {
  const s = scoreSession("SPRINT", ["D02", "D01", "D03", "D10", "D11"], official);
  assert.deepEqual(s.lines.map((l) => l.points), [1, 1, 3, 0, 0]);
});
test("total GP = qualifs + Sprint + course", () => {
  const g = scoreGrandPrix({ predictedQuali: ids(3), officialQuali: official, predictedSprint: ids(5), officialSprint: official, predictedRace: ids(10), officialRace: official });
  assert.equal(g.total, 10 + 15 + 29);
  assert.equal(scoreGrandPrix({ predictedQuali: ids(3), officialQuali: official, predictedRace: ids(10), officialRace: official }).sprint, null);
});
