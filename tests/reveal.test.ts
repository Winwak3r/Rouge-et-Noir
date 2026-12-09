// Données explicitement fictives.
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildRevealData, buildTimeline, code3, T } from "../src/lib/reveal.ts";
import { rankGp } from "../src/lib/lastGp.ts";

const players = [{ id: "u1", nickname: "Ada" }, { id: "u2", nickname: "Bob" }];
const ref = (apiId: string) => ({ code: apiId.slice(0, 3).toUpperCase(), color: apiId === "aaa" ? "ff0000" : null, name: `N. ${apiId}`, number: 7, team: "Écurie Test", country: "fr" });
const results = [
  ...[1, 2, 3].map((p) => ({ session: "QUALIFYING" as const, position: p, driverApiId: ["aaa", "bbb", "ccc"][p - 1] })),
  ...Array.from({ length: 12 }, (_, i) => ({ session: "RACE" as const, position: i + 1, driverApiId: `p${String(i + 1).padStart(2, "0")}` })),
];
const base = { gp: { id: "g1", round: 3, name: "GP Test", country: "Spain" }, results, players, me: "u1", apiRef: ref, driverCode: (id: string) => id.toUpperCase().slice(0, 3) };

test("pas de résultat de course : pas de révélation", () => {
  assert.equal(buildRevealData({ ...base, results: results.filter((r) => r.session === "QUALIFYING"), myPreds: [], scores: [] }), null);
});
test("sessions dans l'ordre sprint, qualifications, course ; tailles 5 / 3 / 10 ; sprint absent s'il n'y a pas de résultat", () => {
  const d = buildRevealData({ ...base, myPreds: [], scores: [] })!;
  assert.deepEqual(d.sessions.map((s) => [s.key, s.results.length]), [["QUALIFYING", 3], ["RACE", 10]]);
  assert.equal(d.sessions[0].results[0].color, "ff0000");
  assert.deepEqual(d.sessions[0].results[0], { pos: 1, code: "AAA", color: "ff0000", name: "N. aaa", number: 7, team: "Écurie Test", country: "fr" }); // nom, numéro, écurie, drapeau comme dans « Résultats officiels »
  assert.equal(d.sessions[0].picks, null);       // aucun pronostic
  assert.equal(d.total, null);
  assert.equal(d.me, null);
});
test("pronostics du joueur avec leur statut, points par session, total et classement du GP", () => {
  const myPreds = [1, 2, 3].map((p) => ({ session: "QUALIFYING" as const, position: p, driverId: ["aaa", "ccc", "zzz"][p - 1] }));
  const scores = [
    { userId: "u1", session: "QUALIFYING" as const, points: 6, detail: [{ position: 1, status: "EXACT" }, { position: 2, status: "MISPLACED" }, { position: 3, status: "WRONG" }] },
    { userId: "u1", session: "RACE" as const, points: 4, detail: [] },
    { userId: "u2", session: "RACE" as const, points: 9, detail: [] },
  ];
  const d = buildRevealData({ ...base, myPreds, scores })!;
  const q = d.sessions[0];
  assert.deepEqual(q.picks!.map((p) => p.status), ["EXACT", "MISPLACED", "WRONG"]);
  assert.equal(q.points, 6);
  assert.equal(d.total, 10);
  assert.deepEqual(d.me, { rank: 1, players: 2, points: 10 });
  assert.deepEqual(d.winners, [{ userId: "u1", nickname: "Ada", avatarAt: null }]);   // Ada est première du GP
});
test("classement du GP : ex æquo partagent le rang, départage par le vainqueur de la course", () => {
  const r = rankGp(players, [
    { userId: "u1", session: "RACE", points: 5, detail: [] },
    { userId: "u2", session: "RACE", points: 5, detail: [{ position: 1, status: "EXACT" }] },
  ]);
  assert.deepEqual(r.map((x) => [x.nickname, x.rank]), [["Bob", 1], ["Ada", 2]]);
  const tie = rankGp(players, [{ userId: "u1", session: "RACE", points: 5, detail: [] }, { userId: "u2", session: "RACE", points: 5, detail: [] }]);
  assert.deepEqual(tie.map((x) => x.rank), [1, 1]);
});
test("code à 3 lettres : code du pilote, sinon fin du nom", () => {
  assert.equal(code3("ver", "Max Verstappen"), "VER");
  assert.equal(code3(null, "Ada Testé"), "TES");
  assert.equal(code3("", "??"), "???");
});
test("chronologie : résultats un à un, puis 3 s de pause, puis pronostics dans le même ordre, puis classement", () => {
  const s = [{ results: new Array(5).fill(0), picks: new Array(5).fill(0) }, { results: new Array(3).fill(0), picks: null }, { results: new Array(10).fill(0), picks: new Array(10).fill(0) }];
  const t = buildTimeline(s);
  assert.equal(t.rowDelays[0][1] - t.rowDelays[0][0], T.ROW_STEP);
  assert.ok(t.rowDelays[1][0] > t.rowDelays[0][4]);                               // la session suivante commence après la précédente
  assert.equal(t.chipDelays[1], null);                                            // session sans pronostic : rien à illuminer
  assert.equal(t.chipDelays[2]![0], 5 * T.CHIP_STEP);                             // la course reprend à la suite du sprint
  assert.ok(t.resultsDock >= t.resultsStart + T.HOLD_RESULTS);
  assert.equal(T.HOLD_RESULTS, 2000);                                               // les résultats restent 2 secondes
  assert.equal(t.resultsStart, T.TITLE_AT + T.TITLE_ANIM + T.TITLE_WAIT);          // « Résultats » + nom du GP, puis une seconde avant les résultats
  assert.ok(t.predsStart! > t.resultsDock && t.lightStart! > t.predsStart! && t.predsDock! > t.lightStart! + 15 * T.CHIP_STEP);
  assert.ok(t.pointsStart > t.predsDock! && t.end > t.pointsStart);
});
test("chronologie sans aucun pronostic : on passe directement au classement", () => {
  const t = buildTimeline([{ results: new Array(10).fill(0), picks: null }]);
  assert.equal(t.predsStart, null);
  assert.equal(t.pointsStart, t.resultsDock + T.DOCK);
});

import { revealUnseen } from "../src/lib/reveal.ts";
test("lancement automatique : jamais vue, ou résultats nouveaux depuis la dernière vue", () => {
  const t0 = Date.parse("2026-10-25T16:00:00Z"), t1 = Date.parse("2026-10-25T18:00:00Z");
  assert.equal(revealUnseen(null, t0), true);                          // jamais vue
  assert.equal(revealUnseen(new Date(t1), t0), false);                 // vue après la récupération des résultats : pas de rediffusion
  assert.equal(revealUnseen(new Date(t0), t1), true);                  // résultats modifiés / nouvelle simulation depuis : on relance
  assert.equal(revealUnseen(new Date(t1), 0), false);                  // pas de date de résultat : rien de nouveau
});

test("vainqueur du GP : premier(s) en points, avec la photo ; personne si tout le monde est à 0", () => {
  const scores = [{ userId: "u2", session: "RACE" as const, points: 9, detail: [] }, { userId: "u1", session: "RACE" as const, points: 3, detail: [] }];
  const d = buildRevealData({ ...base, myPreds: [], scores, avatarOf: (id) => (id === "u2" ? 1700000000000 : null) })!;
  assert.deepEqual(d.winners, [{ userId: "u2", nickname: "Bob", avatarAt: 1700000000000 }]);
  const tie = buildRevealData({ ...base, myPreds: [], scores: [{ userId: "u1", session: "RACE" as const, points: 5, detail: [] }, { userId: "u2", session: "RACE" as const, points: 5, detail: [] }] })!;
  assert.equal(tie.winners.length, 2);                                               // ex æquo : les deux
  const zero = buildRevealData({ ...base, myPreds: [], scores: [{ userId: "u1", session: "RACE" as const, points: 0, detail: [] }] })!;
  assert.deepEqual(zero.winners, []);
});
test("chronologie : le vainqueur apparaît après les points et la position", () => {
  const t = buildTimeline([{ results: new Array(10).fill(0), picks: new Array(10).fill(0) }]);
  assert.equal(t.winnerStart, t.positionStart + T.WINNER_WAIT);
  assert.ok(t.end > t.winnerStart);
});
