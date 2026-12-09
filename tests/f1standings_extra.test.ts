import { test } from "node:test";
import assert from "node:assert/strict";
import { completeStandings } from "../src/lib/f1StandingsExtra.ts";

const drivers = [
  { pos: 1, code: "ANT", name: "A", nationality: "", team: "Mercedes", points: 100, wins: 2 },
  { pos: 2, code: "VER", name: "V", nationality: "", team: "Red Bull", points: 95, wins: 1 },
  { pos: 3, code: "RUS", name: "R", nationality: "", team: "Mercedes", points: 90, wins: 0 },
];
const teams = [{ pos: 1, name: "Mercedes", points: 190, wins: 2 }, { pos: 2, name: "Red Bull", points: 95, wins: 1 }];

test("course : points, victoire et reclassement", () => {
  const r = completeStandings(drivers, teams, [{ session: "RACE", codes: ["VER", "RUS", "ANT"] }]);
  assert.equal(r.changed, true);
  assert.deepEqual(r.drivers.map((d) => [d.code, d.points, d.wins, d.pos]), [["VER", 120, 2, 1], ["ANT", 115, 2, 2], ["RUS", 108, 0, 3]].map((x) => x));
  assert.equal(r.teams.find((t) => t.name === "Mercedes")!.points, 190 + 15 + 18);
  assert.equal(r.teams.find((t) => t.name === "Red Bull")!.wins, 2);
});
test("sprint : points sprint sans victoire de championnat", () => {
  const r = completeStandings(drivers, teams, [{ session: "SPRINT", codes: ["RUS"] }]);
  assert.equal(r.drivers.find((d) => d.code === "RUS")!.points, 98);
  assert.equal(r.drivers.find((d) => d.code === "RUS")!.wins, 0);
});
test("rien à ajouter ou pilote inconnu : inchangé", () => {
  assert.equal(completeStandings(drivers, teams, []).changed, false);
  const r = completeStandings(drivers, teams, [{ session: "RACE", codes: ["XXX", null] }]);
  assert.deepEqual(r.drivers.map((d) => d.points), [100, 95, 90]);
});
