// Données explicitement fictives.
import { test } from "node:test";
import assert from "node:assert/strict";
import { computeStandings } from "../src/lib/standings.ts";
import { buildComparison } from "../src/lib/gpView.ts";
import { shortName, driverWithTeam } from "../src/lib/driverName.ts";

const users = [{ id: "u1", nickname: "Ada" }, { id: "u2", nickname: "Bob" }, { id: "u3", nickname: "Cléo" }];
const sc = (userId: string, gpId: string, round: number, session: "QUALIFYING" | "SPRINT" | "RACE", points: number, exactCount = 0) => ({ userId, gpId, round, session, points, exactCount });

test("classement : totaux, victoires de GP, évolution, participants à 0", () => {
  const scores = [
    sc("u1", "g1", 1, "QUALIFYING", 10), sc("u1", "g1", 1, "RACE", 20),
    sc("u2", "g1", 1, "QUALIFYING", 5), sc("u2", "g1", 1, "RACE", 10),
    sc("u2", "g2", 2, "RACE", 29), sc("u1", "g2", 2, "RACE", 3),
  ];
  const { rows, latestRound } = computeStandings(users, scores);
  assert.equal(latestRound, 2);
  assert.deepEqual(rows.map((r) => [r.nickname, r.rank, r.totalPoints]), [["Bob", 1, 44], ["Ada", 2, 33], ["Cléo", 3, 0]]);
  const bob = rows[0], ada = rows[1];
  assert.equal(bob.gpWins, 1); assert.equal(ada.gpWins, 1);
  assert.equal(bob.evolution, 1); assert.equal(ada.evolution, -1);
  assert.equal(bob.lastGpPoints, 29); assert.equal(rows[2].lastGpPoints, null);
  assert.equal(bob.average, 22);
});
test("classement vide : tout le monde à égalité", () => {
  assert.deepEqual(computeStandings(users, []).rows.map((r) => r.rank), [1, 1, 1]);
});
test("classement : points Sprint comptés une fois et détaillés par session", () => {
  const { rows } = computeStandings(users, [sc("u1", "g1", 1, "QUALIFYING", 4), sc("u1", "g1", 1, "SPRINT", 7), sc("u1", "g1", 1, "RACE", 20)]);
  const ada = rows.find((r) => r.userId === "u1")!;
  assert.deepEqual([ada.totalPoints, ada.qualiPoints, ada.sprintPoints, ada.racePoints, ada.gpPlayed], [31, 4, 7, 20, 1]);
});

const preds = [
  { userId: "u1", session: "QUALIFYING" as const, position: 1, driverId: "c1" },
  { userId: "u1", session: "QUALIFYING" as const, position: 2, driverId: "c4" },
  { userId: "u2", session: "QUALIFYING" as const, position: 1, driverId: "c2" },
  { userId: "u2", session: "QUALIFYING" as const, position: 2, driverId: "c3" },
];
const base = { users, preds, scores: [], sessions: ["QUALIFYING" as const, "RACE" as const], sizes: { QUALIFYING: 2, SPRINT: 1, RACE: 2 }, isAvailable: (id: string) => id !== "c3",
  driverLabel: (id: string) => `cuid:${id}`, apiLabel: (id: string) => `api:${id}`, me: "u1" };
const row = (rows: ReturnType<typeof buildComparison>, n: string) => rows.find((r) => r.nickname === n)!;

test("avant le début : mon détail est visible ; les autres n'ont qu'un statut (OK, indisponible, à compléter)", () => {
  const rows = buildComparison({ ...base, started: {} });
  assert.deepEqual(rows.map((r) => r.nickname), ["Ada", "Bob", "Cléo"]);              // moi d'abord
  assert.deepEqual([row(rows, "Ada").quali.status, row(rows, "Ada").quali.visible], ["ok", true]);
  assert.deepEqual(row(rows, "Ada").quali.picks.map((p) => p.label), ["cuid:c1", "cuid:c4"]);
  assert.deepEqual([row(rows, "Bob").quali.status, row(rows, "Bob").quali.visible, row(rows, "Bob").quali.picks.length], ["unavailable", false, 0]); // c3 n'est plus engagé
  assert.equal(row(rows, "Cléo").quali.status, "todo");
  assert.equal(row(rows, "Ada").race.status, "todo");                                  // je n'ai pas saisi la course
});
test("sécurité : aucun nom de pilote d'un autre joueur avant le début", () => {
  const json = JSON.stringify(buildComparison({ ...base, started: {} }).filter((r) => !r.mine));
  assert.equal(json.includes("c2") || json.includes("c3") || json.includes("cuid:"), false);
});
test("après le début : détail visible pour tous, statuts et points ; rien de saisi = « missing »", () => {
  const detail = (s: string) => [{ position: 1, predictedDriverId: "x", status: s, points: 5 }];
  const rows = buildComparison({ ...base, started: { QUALIFYING: true },
    scores: [{ userId: "u1", session: "QUALIFYING", points: 5, detail: detail("EXACT") }, { userId: "u2", session: "QUALIFYING", points: 1, detail: detail("MISPLACED") }] });
  assert.deepEqual(rows.map((r) => [r.nickname, r.total, r.quali.visible]), [["Ada", 5, true], ["Bob", 1, true], ["Cléo", 0, true]]);
  assert.equal(row(rows, "Bob").quali.picks[0].status, "MISPLACED");
  assert.equal(row(rows, "Bob").quali.status, "ok");                                   // épreuve commencée : plus de « indisponible »
  assert.equal(row(rows, "Cléo").quali.status, "missing");
  assert.equal(row(rows, "Ada").race.status, "todo");                                  // la course n'a pas commencé
  assert.deepEqual([row(rows, "Ada").scored, row(rows, "Cléo").scored], [true, false]);
});
test("Sprint : session absente ignorée, total GP inclut le Sprint", () => {
  const p = [{ userId: "u1", session: "SPRINT" as const, position: 1, driverId: "c1" }];
  const sprintScores = [{ userId: "u1", session: "SPRINT" as const, points: 7, detail: [{ position: 1, predictedDriverId: "x", status: "EXACT" }] },
                        { userId: "u1", session: "QUALIFYING" as const, points: 4, detail: [] }];
  const avec = buildComparison({ ...base, preds: p, sessions: ["SPRINT", "QUALIFYING", "RACE"], started: { SPRINT: true, QUALIFYING: true }, scores: sprintScores });
  assert.equal(row(avec, "Ada").total, 11);
  const sans = buildComparison({ ...base, preds: p, sessions: ["QUALIFYING", "RACE"], started: {} });
  assert.equal(row(sans, "Ada").sprint.status, "none");
});

test("noms abrégés avec écurie", () => {
  assert.equal(shortName("Ada Test"), "A. Test");
  assert.equal(shortName("Bob Kim Exemple"), "B. Exemple");
  assert.equal(shortName("Cléo de Vries"), "C. de Vries");
  assert.equal(driverWithTeam("Ada Test", "Écurie Fictive"), "A. Test (Écurie Fictive)");
});

import { rankProgress } from "../src/lib/standings.ts";
test("rang après chaque manche (évolution au fil de la saison)", () => {
  const scores = [sc("u1", "g1", 1, "RACE", 20), sc("u2", "g1", 1, "RACE", 10), sc("u1", "g2", 2, "RACE", 3), sc("u2", "g2", 2, "RACE", 29)];
  const ada = rankProgress(users, scores, "u1"), bob = rankProgress(users, scores, "u2");
  assert.deepEqual([ada.get(1), ada.get(2)], [1, 2]);
  assert.deepEqual([bob.get(1), bob.get(2)], [2, 1]);
  assert.equal(rankProgress(users, [], "u1").size, 0);
});

import { shuffled } from "../src/lib/simulation.ts";
test("mélange : mêmes éléments, ordre piloté par le générateur", () => {
  const ids = ["a", "b", "c", "d", "e"];
  const out = shuffled(ids, () => 0);
  assert.deepEqual([...out].sort(), ids);
  assert.notDeepEqual(out, ids);
  assert.deepEqual(ids, ["a", "b", "c", "d", "e"]); // la liste d'origine n'est pas modifiée
  assert.deepEqual(shuffled([], () => 0.5), []);
});

test("classement général : départage par bons vainqueurs trouvés (course uniquement), affiché dans les stats", () => {
  const w = (userId: string, gpId: string, round: number, points: number, winnerFound: boolean) => ({ userId, gpId, round, session: "RACE" as const, points, exactCount: 0, winnerFound });
  const { rows } = computeStandings(users, [w("u1", "g1", 1, 20, false), w("u1", "g2", 2, 10, true), w("u2", "g1", 1, 15, true), w("u2", "g2", 2, 15, true)]);
  const ada = rows.find((r) => r.userId === "u1")!, bob = rows.find((r) => r.userId === "u2")!;
  assert.deepEqual([ada.totalPoints, bob.totalPoints], [30, 30]);
  assert.deepEqual([ada.winnersFound, bob.winnersFound], [1, 2]);
  assert.deepEqual([bob.rank, ada.rank], [1, 2]);       // Bob a trouvé plus de vainqueurs
  const q = computeStandings(users, [{ userId: "u1", gpId: "g1", round: 1, session: "QUALIFYING" as const, points: 30, exactCount: 0, winnerFound: true }]);
  assert.equal(q.rows.find((r) => r.userId === "u1")!.winnersFound, 0);   // le poleman ne compte pas
});

test("victoire de GP : à égalité de points sur le week-end, celui qui a trouvé le vainqueur de la course l'emporte", () => {
  const r = (userId: string, session: "QUALIFYING" | "SPRINT" | "RACE", points: number, winnerFound = false) => ({ userId, gpId: "g1", round: 1, session, points, exactCount: 0, winnerFound });
  // Ada et Bob font 30 points ; seule Bob a trouvé le vainqueur de la course
  const { rows } = computeStandings(users, [r("u1", "RACE", 20), r("u1", "QUALIFYING", 10, true), r("u2", "RACE", 20, true), r("u2", "QUALIFYING", 10)]);
  assert.deepEqual([rows.find((x) => x.userId === "u2")!.gpWins, rows.find((x) => x.userId === "u1")!.gpWins], [1, 0]);
});
test("classement général : les GP gagnés passent avant les bons vainqueurs trouvés", () => {
  const w = (userId: string, gpId: string, round: number, points: number, winnerFound: boolean) => ({ userId, gpId, round, session: "RACE" as const, points, exactCount: 0, winnerFound });
  // Ada : 30 pts, 2 GP gagnés, aucun vainqueur trouvé. Bob : 30 pts, 0 GP gagné, 2 vainqueurs trouvés.
  const { rows } = computeStandings(users, [w("u1", "g1", 1, 15, false), w("u1", "g2", 2, 15, false), w("u2", "g1", 1, 14, true), w("u2", "g2", 2, 14, true), w("u2", "g3", 3, 2, false), w("u1", "g3", 3, 0, false)]);
  const ada = rows.find((x) => x.userId === "u1")!, bob = rows.find((x) => x.userId === "u2")!;
  assert.deepEqual([ada.totalPoints, bob.totalPoints], [30, 30]);
  assert.deepEqual([ada.gpWins, bob.gpWins, ada.winnersFound, bob.winnersFound], [2, 1, 0, 2]);
  assert.deepEqual([ada.rank, bob.rank], [1, 2]);
});

test("statistiques de profil : positions pronostiquées et sessions comptées par type", () => {
  const r = (session: "QUALIFYING" | "SPRINT" | "RACE", gpId: string, round: number, points: number, exactCount: number, lines: number) => ({ userId: "u1", gpId, round, session, points, exactCount, lines });
  const { rows } = computeStandings(users, [r("QUALIFYING", "g1", 1, 8, 2, 3), r("RACE", "g1", 1, 17, 4, 10), r("SPRINT", "g2", 2, 10, 3, 5), r("QUALIFYING", "g2", 2, 5, 1, 3), r("RACE", "g2", 2, 12, 2, 10)]);
  const ada = rows.find((x) => x.userId === "u1")!;
  assert.deepEqual([ada.exactCount, ada.linesTotal], [12, 31]);
  assert.deepEqual([ada.qualiSessions, ada.sprintSessions, ada.raceSessions], [2, 1, 2]);
});

test("classement animé : ligne d'avant le dernier GP (prevIndex) pour chaque joueur", () => {
  const r = (userId: string, gpId: string, round: number, points: number) => ({ userId, gpId, round, session: "RACE" as const, points, exactCount: 0 });
  // GP1 : Ada 20, Bob 10, Cléo 0. GP2 : Cléo +30, Bob +5, Ada +0  ->  Cléo 30 / Ada 20 / Bob 15
  const { rows } = computeStandings(users, [r("u1", "g1", 1, 20), r("u2", "g1", 1, 10), r("u3", "g2", 2, 30), r("u2", "g2", 2, 5), r("u1", "g2", 2, 0)]);
  const by = (id: string) => rows.find((x) => x.userId === id)!;
  assert.deepEqual(rows.map((x) => x.nickname), ["Cléo", "Ada", "Bob"]);
  assert.deepEqual([by("u3").prevIndex, by("u1").prevIndex, by("u2").prevIndex], [2, 0, 1]); // Cléo montait de la 3e à la 1re place
  assert.equal(by("u3").evolution, 2);
  // un seul GP joué : le départ est la liste alphabétique à 0 point (Ada, Bob, Cléo) ; Cléo gagne, elle monte de 2 places
  const one = computeStandings(users, [r("u3", "g1", 1, 9), r("u1", "g1", 1, 4)]).rows;
  assert.deepEqual(one.map((x) => x.nickname), ["Cléo", "Ada", "Bob"]);
  assert.deepEqual(one.map((x) => [x.prevIndex, x.evolution]), [[2, 2], [0, -1], [1, -1]]);   // ▲2 pour Cléo, ▼1 pour Ada et Bob
});

test("week-end en cours (qualifications notées, course pas encore) : points et classement comptés, mais pas de victoire de GP", () => {
  const partial = [sc("u1", "g1", 1, "QUALIFYING", 9), sc("u2", "g1", 1, "QUALIFYING", 4)];
  const a = computeStandings(users, partial).rows;
  assert.deepEqual(a.map((r) => [r.nickname, r.rank, r.totalPoints, r.gpWins]), [["Ada", 1, 9, 0], ["Bob", 2, 4, 0], ["Cléo", 3, 0, 0]]);
  // La course est notée : la victoire de GP est attribuée au meilleur total du week-end.
  const full = [...partial, sc("u2", "g1", 1, "RACE", 20), sc("u1", "g1", 1, "RACE", 3)];
  const b = computeStandings(users, full).rows;
  assert.deepEqual(b.map((r) => [r.nickname, r.totalPoints, r.gpWins]), [["Bob", 24, 1], ["Ada", 12, 0], ["Cléo", 0, 0]]);
});

test("après un résultat : classement par points décroissants (moi inclus), puis les joueurs sans total", () => {
  const d = [{ position: 1, predictedDriverId: "x", status: "EXACT", points: 5 }];
  const rows = buildComparison({ ...base, started: { QUALIFYING: true },
    scores: [{ userId: "u1", session: "QUALIFYING", points: 1, detail: d }, { userId: "u2", session: "QUALIFYING", points: 4, detail: d }] });
  assert.deepEqual(rows.map((r) => [r.nickname, r.total, r.scored]), [["Bob", 4, true], ["Ada", 1, true], ["Cléo", 0, false]]);   // moi (Ada) n'est plus épinglé en tête
  // à égalité de points : moi d'abord ; sans total : à la fin
  const tie = buildComparison({ ...base, started: { QUALIFYING: true },
    scores: [{ userId: "u1", session: "QUALIFYING", points: 4, detail: d }, { userId: "u2", session: "QUALIFYING", points: 4, detail: d }] });
  assert.deepEqual(tie.map((r) => r.nickname), ["Ada", "Bob", "Cléo"]);
});
