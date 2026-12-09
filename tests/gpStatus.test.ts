import { test } from "node:test";
import assert from "node:assert/strict";
import { gpStatus, formatParis } from "../src/lib/gpStatus.ts";
const gp = { qualifyingAt: new Date("2030-03-01T14:00:00Z"), raceAt: new Date("2030-03-02T14:00:00Z") }; // dates fictives
test("statuts d'un GP", () => {
  assert.equal(gpStatus(gp, false, new Date("2030-02-20T00:00:00Z")), "OPEN");
  assert.equal(gpStatus(gp, false, new Date("2030-03-01T15:00:00Z")), "CLOSED");
  assert.equal(gpStatus(gp, false, new Date("2030-03-02T18:00:00Z")), "AWAITING");
  assert.equal(gpStatus(gp, true, new Date("2030-03-03T18:00:00Z")), "FINAL");
});
test("affichage en Europe/Paris (hiver = UTC+1)", () => {
  assert.match(formatParis("2030-01-15T14:00:00Z"), /15:00/);
});

import { closedLabels } from "../src/lib/gpStatus.ts";
test("étiquette des sessions déjà clôturées (course encore à venir)", () => {
  assert.equal(closedLabels([]), null);
  assert.deepEqual(closedLabels(["SPRINT"]), { long: "Pronos. Sprint clôturés", short: "Pronos. SPR clôturés" });
  assert.deepEqual(closedLabels(["QUALIFYING"]), { long: "Pronos. Qualif. clôturés", short: "Pronos. QLF clôturés" });
  assert.deepEqual(closedLabels(["QUALIFYING", "SPRINT"]), { long: "Pronos. Sprint et Qualif. clôturés", short: "Pronos. SPR et QLF clôturés" });
});
