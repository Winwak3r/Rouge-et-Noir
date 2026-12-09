// Données explicitement fictives.
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildLastGp, ordinalFr } from "../src/lib/lastGp.ts";

const players = ["Ada", "Bob", "Cléo", "Dan", "Eve"].map((n, i) => ({ id: `u${i + 1}`, nickname: n }));
const gp = { id: "g1" };
const pr = (userId: string, ...sessions: ("QUALIFYING" | "SPRINT" | "RACE")[]) => sessions.map((session) => ({ userId, session }));

test("drapeaux : jaune = GP commencé non terminé, rouge = aucun pronostic", () => {
  const preds = [...pr("u1", "QUALIFYING", "RACE"), ...pr("u2", "RACE"), ...pr("u3", "QUALIFYING", "RACE")]; // Dan et Eve : rien
  const i = buildLastGp({ players, gp, preds, scores: [], me: "u1" });
  assert.deepEqual(i.incomplete.map((p) => p.nickname), ["Bob"]);
  assert.deepEqual(i.missing.map((p) => p.nickname), ["Dan", "Eve"]);
});
test("week-end Sprint : le Sprint est obligatoire pour être complet", () => {
  const i = buildLastGp({ players, gp: { id: "g1", sprintAt: new Date("2030-01-01") }, preds: pr("u1", "QUALIFYING", "RACE"), scores: [], me: "u1" });
  assert.deepEqual(i.incomplete.map((p) => p.nickname), ["Ada"]);
});
test("ton résultat : rang parmi les joueurs qui ont pronostiqué, vainqueur et « Bravo »", () => {
  const scores = [
    { userId: "u1", session: "RACE" as const, points: 20 }, { userId: "u1", session: "QUALIFYING" as const, points: 10 },  // Ada 30
    { userId: "u2", session: "RACE" as const, points: 38 },                                                                  // Bob 38 (vainqueur)
    { userId: "u3", session: "RACE" as const, points: 12 },
  ];
  const ada = buildLastGp({ players, gp, preds: [], scores, me: "u1" });
  assert.deepEqual(ada.me, { points: 30, rank: 2, players: 3 });   // 5 inscrits, mais 3 seulement ont pronostiqué sur ce GP
  assert.deepEqual(ada.winners.map((w) => w.nickname), ["Bob"]);
  assert.equal(ada.winnerPoints, 38);
  assert.equal(ada.meIsWinner, false);
  const bob = buildLastGp({ players, gp, preds: [], scores, me: "u2" });
  assert.equal(bob.meIsWinner, true);
  assert.equal(bob.me?.rank, 1);
  assert.equal(buildLastGp({ players, gp, preds: [], scores, me: "u4" }).me, null); // Dan : aucun score sur ce GP
});
test("égalité en tête : plusieurs vainqueurs, rangs ex æquo ; aucun point : pas de vainqueur", () => {
  const scores = [{ userId: "u1", session: "RACE" as const, points: 20 }, { userId: "u2", session: "RACE" as const, points: 20 }, { userId: "u3", session: "RACE" as const, points: 5 }];
  const i = buildLastGp({ players, gp, preds: [], scores, me: "u2" });
  assert.deepEqual(i.winners.map((w) => w.nickname), ["Ada", "Bob"]); // totaux et sessions identiques : vraie égalité
  assert.equal(i.me?.rank, 1);
  assert.equal(buildLastGp({ players, gp, preds: [], scores: [], me: "u1" }).winners.length, 0);
});
test("rangs en français", () => { assert.equal(ordinalFr(1), "1er"); assert.equal(ordinalFr(2), "2ème"); assert.equal(ordinalFr(5), "5ème"); });

const S = (userId: string, session: "QUALIFYING" | "SPRINT" | "RACE", points: number, p1Exact = false) =>
  ({ userId, session, points, detail: [{ position: 1, status: p1Exact ? "EXACT" : "WRONG" }] });
const sprintGp = { id: "g1", sprintAt: new Date("2030-01-01") };

test("égalité de total : celui qui a trouvé le vainqueur de la course gagne", () => {
  // Ada et Bob : 30 points chacun ; seule Bob a trouvé le vainqueur de la course.
  const i = buildLastGp({ players, gp, preds: [], me: "u1", scores: [S("u1", "RACE", 20), S("u1", "QUALIFYING", 10, true), S("u2", "RACE", 20, true), S("u2", "QUALIFYING", 10)] });
  assert.deepEqual(i.winners.map((w) => w.nickname), ["Bob"]);
  assert.equal(i.me?.rank, 2);
  assert.equal(i.meIsWinner, false);
});
test("course non trouvée par les deux : le vainqueur du Sprint départage", () => {
  const i = buildLastGp({ players, gp: sprintGp, preds: [], me: "u1", scores: [S("u1", "RACE", 10), S("u1", "SPRINT", 10, true), S("u1", "QUALIFYING", 10), S("u2", "RACE", 10), S("u2", "SPRINT", 10), S("u2", "QUALIFYING", 10, true)] });
  assert.deepEqual(i.winners.map((w) => w.nickname), ["Ada"]);
  assert.equal(i.meIsWinner, true);
});
test("puis le poleman des qualifications ; sinon égalité conservée", () => {
  const base = (a: boolean, b: boolean) => buildLastGp({ players, gp, preds: [], me: "u1", scores: [S("u1", "RACE", 10), S("u1", "QUALIFYING", 10, a), S("u2", "RACE", 10), S("u2", "QUALIFYING", 10, b)] });
  assert.deepEqual(base(false, true).winners.map((w) => w.nickname), ["Bob"]);
  assert.deepEqual(base(false, false).winners.map((w) => w.nickname), ["Ada", "Bob"]);
  assert.deepEqual(base(true, true).winners.map((w) => w.nickname), ["Ada", "Bob"]);
});
test("le total l'emporte toujours sur le départage", () => {
  const i = buildLastGp({ players, gp, preds: [], me: "u2", scores: [S("u1", "RACE", 20, true), S("u1", "QUALIFYING", 4), S("u2", "RACE", 18), S("u2", "QUALIFYING", 10, true)] });
  assert.deepEqual(i.winners.map((w) => w.nickname), ["Bob"]); // 28 contre 24, même si Ada a trouvé le vainqueur de la course
});

test("ton résultat : un inscrit qui n'a rien pronostiqué sur ce GP n'est pas compté (4 inscrits, 3 participants : « sur 3 »)", () => {
  const four = [{ id: "u1", nickname: "Ada" }, { id: "u2", nickname: "Bob" }, { id: "u3", nickname: "Cléo" }, { id: "u4", nickname: "Dan" }];
  const preds = [{ userId: "u1", session: "RACE" as const }, { userId: "u2", session: "RACE" as const }, { userId: "u3", session: "QUALIFYING" as const }]; // Dan : aucune session
  const scores = [{ userId: "u1", session: "RACE" as const, points: 12 }, { userId: "u2", session: "RACE" as const, points: 20 }, { userId: "u3", session: "QUALIFYING" as const, points: 5 }];
  const ada = buildLastGp({ players: four, gp: { id: "g1" }, preds, scores, me: "u1" });
  assert.deepEqual(ada.me, { points: 12, rank: 2, players: 3 });
  // un participant à 0 point compte bien (il a joué) ; Dan non
  const zero = buildLastGp({ players: four, gp: { id: "g1" }, preds: [...preds, { userId: "u4", session: "RACE" as const }], scores: [...scores, { userId: "u4", session: "RACE" as const, points: 0 }], me: "u1" });
  assert.equal(zero.me?.players, 4);
});
