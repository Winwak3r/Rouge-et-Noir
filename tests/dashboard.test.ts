import { test } from "node:test";
import assert from "node:assert/strict";
import { gpCode, gpCompletion, pointsSummary } from "../src/lib/dashboardStats.ts";
import { DEFAULT_RULES } from "../src/lib/scoring.ts";

test("codes de GP", () => {
  assert.equal(gpCode("Spain"), "SPA");
  assert.equal(gpCode("USA"), "USA");
  assert.equal(gpCode("United States"), "USA");
  assert.equal(gpCode("UK"), "GBR");
  assert.equal(gpCode("Netherlands"), "NED");
  assert.equal(gpCode("Wakanda"), "WAK"); // pays inconnu : 3 premières lettres
  assert.equal(gpCode(""), "?");
});

const gps = [
  { id: "g1", round: 1, country: "Australia" },
  { id: "g14", round: 14, country: "Spain" },
  { id: "g18", round: 18, country: "USA", sprintAt: new Date("2030-01-01") },
  { id: "g20", round: 20, country: "Mexico" },
];
test("GP complets et GP commencés mais non achevés", () => {
  const mine = [
    { gpId: "g1", session: "QUALIFYING" as const }, { gpId: "g1", session: "RACE" as const },          // complet
    { gpId: "g14", session: "RACE" as const },                                                          // manque les qualifications
    { gpId: "g18", session: "QUALIFYING" as const }, { gpId: "g18", session: "RACE" as const },        // Sprint manquant
  ];
  const r = gpCompletion(gps, mine);
  assert.equal(r.complete, 1);
  assert.equal(r.total, 4);
  assert.deepEqual(r.unfinished.map((u) => `${u.round} ${u.code}`), ["14 SPA", "18 USA"]); // g20 jamais commencé : non listé
});
test("GP avec Sprint complet seulement avec les 3 sessions", () => {
  const all = (["SPRINT", "QUALIFYING", "RACE"] as const).map((session) => ({ gpId: "g18", session }));
  assert.equal(gpCompletion(gps, all).complete, 1);
});

test("points / possible sur les sessions terminées jouées, avec pourcentage", () => {
  const r = pointsSummary([{ session: "QUALIFYING", points: 5 }, { session: "RACE", points: 20 }], DEFAULT_RULES);
  assert.deepEqual(r, { points: 25, possible: 39, pct: 64.1 });
  assert.deepEqual(pointsSummary([], DEFAULT_RULES), { points: 0, possible: 0, pct: null });
  assert.equal(pointsSummary([{ session: "SPRINT", points: 15 }], DEFAULT_RULES).pct, 100);
});

import { nextOpenSession } from "../src/lib/dashboardStats.ts";
const T = (d: string) => new Date(d);
const g = (id: string, round: number, country: string, q: string, r: string, sprint?: string) =>
  ({ id, round, country, qualifyingAt: T(q), raceAt: T(r), sprintAt: sprint ? T(sprint) : null });
const cal = [
  g("g1", 1, "Australia", "2030-03-01T05:00:00Z", "2030-03-02T05:00:00Z"),
  g("g2", 2, "USA", "2030-03-15T20:00:00Z", "2030-03-16T20:00:00Z"),
  g("g3", 3, "Italy", "2030-03-22T14:00:00Z", "2030-03-23T14:00:00Z", "2030-03-22T10:00:00Z"),
];
test("prochaine session : la plus proche dans le temps, saisie ou non", () => {
  let n = nextOpenSession(cal, T("2030-03-10T00:00:00Z"))!; // GP 1 terminé : GP 2, qualifications
  assert.deepEqual([n.round, n.code, n.session], [2, "USA", "QUALIFYING"]);
  n = nextOpenSession(cal, T("2030-03-01T12:00:00Z"))!;     // GP 1 : qualifications commencées, course encore ouverte
  assert.deepEqual([n.round, n.code, n.session], [1, "AUS", "RACE"]);
});
test("prochaine session : sur un week-end Sprint, le Sprint passe avant les qualifications", () => {
  const n = nextOpenSession(cal, T("2030-03-17T00:00:00Z"))!;
  assert.deepEqual([n.round, n.code, n.session], [3, "ITA", "SPRINT"]);
});
test("prochaine session : rien d'ouvert = null ; date limite modifiée respectée", () => {
  assert.equal(nextOpenSession(cal, T("2031-01-01T00:00:00Z")), null);
  const withOverride = [{ ...cal[0], raceDeadline: T("2030-03-01T08:00:00Z") }];
  assert.equal(nextOpenSession(withOverride, T("2030-03-01T09:00:00Z")), null);
});

import { countryCode } from "../src/lib/flags.ts";
test("drapeaux : pays de la source -> code ISO, inconnu -> aucun drapeau", () => {
  assert.equal(countryCode("Australia"), "au");
  assert.equal(countryCode("USA"), "us");
  assert.equal(countryCode("UK"), "gb");
  assert.equal(countryCode("UAE"), "ae");
  assert.equal(countryCode(" Netherlands "), "nl");
  assert.equal(countryCode("Wakanda"), null);
});

test("pays absent : pas de plantage (code « ? », aucun drapeau)", () => {
  assert.equal(gpCode(undefined), "?");
  assert.equal(gpCode(null), "?");
  assert.equal(countryCode(undefined), null);
});
