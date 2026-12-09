// Données explicitement fictives.
import { test } from "node:test";
import assert from "node:assert/strict";
import { firstSession, isReminderDue, missingSessions, reminderEmail } from "../src/lib/reminders.ts";

const T = (d: string) => new Date(d);
const normal = { qualifyingAt: T("2030-03-15T14:00:00Z"), raceAt: T("2030-03-16T14:00:00Z") };
const sprint = { qualifyingAt: T("2030-03-22T14:00:00Z"), raceAt: T("2030-03-23T14:00:00Z"), sprintAt: T("2030-03-22T10:00:00Z") };

test("première épreuve : qualifications (week-end normal) ou Sprint (week-end Sprint)", () => {
  assert.equal(firstSession(normal).session, "QUALIFYING");
  assert.equal(firstSession(sprint).session, "SPRINT");
});
test("rappel dû de 1 h avant la première épreuve jusqu'à sa clôture", () => {
  assert.equal(isReminderDue(normal, T("2030-03-15T12:59:59Z")), false);
  assert.equal(isReminderDue(normal, T("2030-03-15T13:00:00Z")), true);
  assert.equal(isReminderDue(normal, T("2030-03-15T13:59:59Z")), true);
  assert.equal(isReminderDue(normal, T("2030-03-15T14:00:00Z")), false); // trop tard : session commencée
  assert.equal(isReminderDue(sprint, T("2030-03-22T09:30:00Z")), true);  // 1 h avant le Sprint, pas avant les qualifications
  assert.equal(isReminderDue(sprint, T("2030-03-22T12:30:00Z")), false);
});
test("la date limite modifiée par l'administrateur décale le rappel", () => {
  const moved = { ...normal, qualifyingDeadline: T("2030-03-15T20:00:00Z") };
  assert.equal(isReminderDue(moved, T("2030-03-15T13:30:00Z")), false);
  assert.equal(isReminderDue(moved, T("2030-03-15T19:30:00Z")), true);
});
test("sessions manquantes : seulement les sessions ouvertes non saisies", () => {
  const now = T("2030-03-15T13:00:00Z");
  assert.deepEqual(missingSessions(normal, [], now), ["QUALIFYING", "RACE"]);
  assert.deepEqual(missingSessions(normal, ["QUALIFYING"], now), ["RACE"]);
  assert.deepEqual(missingSessions(normal, ["QUALIFYING", "RACE"], now), []);
  assert.deepEqual(missingSessions(sprint, ["RACE"], T("2030-03-22T09:00:00Z")), ["SPRINT", "QUALIFYING"]);
  assert.deepEqual(missingSessions(normal, [], T("2030-03-15T15:00:00Z")), ["RACE"]); // qualifications déjà commencées
});
test("contenu de l'e-mail", () => {
  const m = reminderEmail({ nickname: "Ada", gpName: "Grand Prix Fictif", gp: normal, missing: ["QUALIFYING", "RACE"], link: "https://exemple.test/?ouvrir=g1#gp-g1", profileLink: "https://exemple.test/profil" });
  assert.match(m.subject, /Grand Prix Fictif/);
  assert.match(m.text, /Bonjour Ada/);
  assert.match(m.text, /- Qualifications : jusqu'au/);
  assert.match(m.text, /- Course : jusqu'au/);
  assert.match(m.text, /https:\/\/exemple\.test\/\?ouvrir=g1#gp-g1/);
  assert.match(m.text, /https:\/\/exemple\.test\/profil/); // lien pour se désabonner
});
