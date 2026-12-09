// Données explicitement fictives.
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseRaces, parseSessionResults, hashResults, decideStatus } from "../src/lib/jolpica.ts";

const calendar = { MRData: { RaceTable: { Races: [
  { season: "2099", round: "1", raceName: "Grand Prix Fictif", Circuit: { circuitName: "Circuit Test", Location: { country: "Testland" } },
    date: "2099-03-15", time: "14:00:00Z", Qualifying: { date: "2099-03-14", time: "15:00:00Z" } },
  { season: "2099", round: "2", raceName: "Sans horaires", Circuit: { circuitName: "X", Location: { country: "Y" } }, date: "2099-03-22" },
] } } };

test("calendrier : horaires UTC, jamais d'heure inventée", () => {
  const r = parseRaces(calendar, 2099);
  assert.equal(r[0].raceAt?.toISOString(), "2099-03-15T14:00:00.000Z");
  assert.equal(r[0].qualifyingAt?.toISOString(), "2099-03-14T15:00:00.000Z");
  assert.equal(r[1].raceAt, null);
  assert.equal(parseRaces(calendar, 2098).length, 0);
});

const mk = (n: number) => ({ MRData: { RaceTable: { Races: [{ Results: Array.from({ length: n }, (_, i) => ({ position: String(i + 1), Driver: { driverId: `fictif_${i + 1}` } })).reverse() }] } } });
test("résultats de course : triés, complets à partir de 10", () => {
  const ok = parseSessionResults(mk(20), "RACE");
  assert.equal(ok.complete, true);
  assert.equal(ok.driverApiIds[0], "fictif_1");
  assert.equal(parseSessionResults(mk(5), "RACE").complete, false);
  assert.equal(parseSessionResults({}, "RACE").complete, false);
});
test("qualifications : complètes dès 3 positions contiguës", () => {
  const q = { MRData: { RaceTable: { Races: [{ QualifyingResults: [1, 2, 3].map((p) => ({ position: String(p), Driver: { driverId: `f${p}` } })) }] } } };
  assert.equal(parseSessionResults(q, "QUALIFYING").complete, true);
  const gap = { MRData: { RaceTable: { Races: [{ QualifyingResults: [1, 3, 4].map((p) => ({ position: String(p), Driver: { driverId: `f${p}` } })) }] } } };
  assert.equal(parseSessionResults(gap, "QUALIFYING").complete, false);
});
test("résultats : l'identité du pilote (identifiant, code, nom) est conservée pour le retrouver dans notre base", () => {
  const j = { MRData: { RaceTable: { Races: [{ Results: [{ position: "1", Driver: { driverId: "fictif_a", code: "ATE", givenName: "Ada", familyName: "Test" } }, ...[2, 3, 4, 5, 6, 7, 8, 9, 10].map((p) => ({ position: String(p), Driver: { driverId: `f${p}` } }))] }] } } };
  const r = parseSessionResults(j, "RACE");
  assert.deepEqual(r.drivers[0], { id: "fictif_a", code: "ATE", name: "Ada Test" });
  assert.equal(r.drivers[1].code, null);
  assert.equal(r.complete, true);
});
test("statut : provisoire -> officiel après 3 h stables -> corrigé si changement", () => {
  const t0 = new Date("2099-03-15T16:00:00Z"), h = hashResults(["a", "b"]);
  let d = decideStatus(null, h, t0);
  assert.equal(d.status, "PROVISIONAL");
  d = decideStatus({ status: d.status, hash: h, firstSeenAt: d.firstSeenAt }, h, new Date(t0.getTime() + 60 * 60 * 1000));
  assert.equal(d.status, "PROVISIONAL");
  d = decideStatus({ status: d.status, hash: h, firstSeenAt: d.firstSeenAt }, h, new Date(t0.getTime() + 4 * 60 * 60 * 1000));
  assert.equal(d.status, "OFFICIAL");
  d = decideStatus({ status: "OFFICIAL", hash: h, firstSeenAt: d.firstSeenAt }, hashResults(["b", "a"]), new Date(t0.getTime() + 24 * 3600 * 1000));
  assert.equal(d.status, "CORRECTED");
});
test("hash stable", () => assert.equal(hashResults(["a", "b"]), hashResults(["a", "b"])));

test("Sprint : horaires du calendrier et résultats distincts", () => {
  const cal = { MRData: { RaceTable: { Races: [
    { season: "2099", round: "5", raceName: "GP Sprint Fictif", Circuit: { circuitName: "C", Location: { country: "T" } }, date: "2099-05-03", time: "14:00:00Z",
      Qualifying: { date: "2099-05-02", time: "15:00:00Z" }, Sprint: { date: "2099-05-02", time: "10:00:00Z" } },
    { season: "2099", round: "6", raceName: "Sans Sprint", Circuit: { circuitName: "C", Location: { country: "T" } }, date: "2099-05-10", time: "14:00:00Z", Qualifying: { date: "2099-05-09", time: "15:00:00Z" } },
    { season: "2099", round: "7", raceName: "Sprint sans heure", Circuit: { circuitName: "C", Location: { country: "T" } }, date: "2099-05-17", time: "14:00:00Z", Qualifying: { date: "2099-05-16", time: "15:00:00Z" }, Sprint: { date: "2099-05-16" } },
  ] } } };
  const r = parseRaces(cal, 2099);
  assert.deepEqual(r.map((x) => [x.hasSprint, x.sprintAt?.toISOString() ?? null]), [[true, "2099-05-02T10:00:00.000Z"], [false, null], [true, null]]);
  const sprint = { MRData: { RaceTable: { Races: [{ SprintResults: [1, 2, 3, 4, 5, 6].map((p) => ({ position: String(p), Driver: { driverId: `f${p}` } })) }] } } };
  assert.equal(parseSessionResults(sprint, "SPRINT").complete, true);
  assert.equal(parseSessionResults(sprint, "RACE").complete, false);      // un Sprint n'est jamais lu comme une course
  assert.equal(parseSessionResults(sprint, "QUALIFYING").complete, false);
  const short = { MRData: { RaceTable: { Races: [{ SprintResults: [1, 2, 3].map((p) => ({ position: String(p), Driver: { driverId: `f${p}` } })) }] } } };
  assert.equal(parseSessionResults(short, "SPRINT").complete, false);
});
