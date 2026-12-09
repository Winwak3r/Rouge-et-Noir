import { test } from "node:test";
import assert from "node:assert/strict";
import { gpLabelFr, resultPushMessage, isRecentSession, frDay, frTime } from "../src/lib/resultPush.ts";
import { sessionReminderEmail } from "../src/lib/reminders.ts";
import { pushDueSessions, needsPush } from "../src/lib/pushReminders.ts";

const T = (s: string) => new Date(s);

test("nom du GP en français pour « le GP de … »", () => {
  assert.equal(gpLabelFr("Japanese Grand Prix"), "GP du Japon");
  assert.equal(gpLabelFr("Australian Grand Prix"), "GP d'Australie");
  assert.equal(gpLabelFr("United States Grand Prix"), "GP des États-Unis");
  assert.equal(gpLabelFr("Mexico City Grand Prix"), "GP de Mexico");
  assert.equal(gpLabelFr("Miami Grand Prix"), "GP de Miami");
  assert.equal(gpLabelFr("Inventé Grand Prix"), "GP d'Inventé");      // nom inconnu : préposition correcte
  assert.equal(gpLabelFr("Zzz Grand Prix"), "GP de Zzz");
});
test("jour et heure en français (heure de Paris)", () => {
  assert.equal(frDay(T("2026-03-14T07:00:00Z")), "samedi 14 mars");
  assert.equal(frTime(T("2026-03-14T07:00:00Z")), "08:00");
  assert.equal(frTime(T("2026-07-12T13:05:00Z")), "15:05");           // heure d'été
});
const gp = { id: "g1", name: "Japanese Grand Prix", qualifyingAt: T("2026-03-28T06:00:00Z"), raceAt: T("2026-03-29T06:00:00Z"), sprintAt: T("2026-03-28T02:00:00Z") };
test("après la Sprint : annonce du vainqueur sans spoiler, puis prochaine session = les qualifications", () => {
  const m = resultPushMessage({ gp, session: "SPRINT", next: null });
  assert.equal(m.title, "Le vainqueur de la course sprint du GP du Japon est connu !");
  assert.match(m.body, /Clique sur la notification pour voir tes résultats\./);
  assert.match(m.body, /Prochaine session : la qualification le samedi 28 mars à 07:00\./);
  assert.equal(m.url, "/?ouvrir=g1#gp-g1");
  assert.equal(m.tag, "resultat-g1-SPRINT");
});
test("après les qualifications : le Poleman est connu, prochaine session = la course", () => {
  const m = resultPushMessage({ gp, session: "QUALIFYING", next: null });
  assert.equal(m.title, "Le Poleman de la Qualification du GP du Japon est connu !");
  assert.match(m.body, /Prochaine session : la course le dimanche 29 mars à 08:00\./);  // changement d'heure le 29 mars : 06:00 UTC = 08:00 à Paris
});
test("après la course : verdict, puis prochain week-end (sprint ou qualification selon le week-end), ou fin de saison", () => {
  const nextSprint = { id: "g2", name: "Miami Grand Prix", qualifyingAt: T("2026-05-02T20:00:00Z"), raceAt: T("2026-05-03T20:00:00Z"), sprintAt: T("2026-05-02T16:00:00Z") };
  const nextNormal = { id: "g3", name: "Monaco Grand Prix", qualifyingAt: T("2026-06-06T14:00:00Z"), raceAt: T("2026-06-07T13:00:00Z") };
  const a = resultPushMessage({ gp, session: "RACE", next: nextSprint });
  assert.equal(a.title, "Le GP du Japon a délivré son verdict !");
  assert.match(a.body, /Prochain week-end de course : le samedi 2 mai à 18:00 pour la sprint\./);
  assert.match(resultPushMessage({ gp, session: "RACE", next: nextNormal }).body, /le samedi 6 juin à 16:00 pour la qualification\./);
  assert.match(resultPushMessage({ gp, session: "RACE", next: null }).body, /dernière course de la saison/);
});
test("notification de résultats : seulement pour une session commencée depuis moins de 12 h", () => {
  const start = T("2026-03-28T06:00:00Z");
  assert.equal(isRecentSession(start, T("2026-03-28T05:59:00Z")), false);
  assert.equal(isRecentSession(start, T("2026-03-28T09:00:00Z")), true);
  assert.equal(isRecentSession(start, T("2026-03-28T18:01:00Z")), false);     // historique ancien : pas de rafale
});
test("rappel par e-mail d'une session : texte, et mêmes règles que les notifications (1 h avant la clôture, si incomplet)", () => {
  const e = sessionReminderEmail({ nickname: "Kévin", gpName: "Japanese Grand Prix", session: "QUALIFYING", deadline: T("2026-03-28T06:00:00Z"), link: "https://x.test/?ouvrir=g1", profileLink: "https://x.test/profil" });
  assert.match(e.subject, /Qualifications du Japanese Grand Prix/);
  assert.match(e.text, /Bonjour Kévin/);
  assert.match(e.text, /Les qualifications du Japanese Grand Prix commencent bientôt/);
  assert.ok(e.text.includes("https://x.test/?ouvrir=g1"));
  const g = { qualifyingAt: T("2030-03-15T14:00:00Z"), raceAt: T("2030-03-16T14:00:00Z"), sprintAt: T("2030-03-15T10:00:00Z") };
  assert.deepEqual(pushDueSessions(g, T("2030-03-15T09:30:00Z")), ["SPRINT"]);                 // 1 h avant le Sprint
  assert.deepEqual(pushDueSessions(g, T("2030-03-15T13:30:00Z")), ["QUALIFYING"]);             // 1 h avant les qualifications
  assert.deepEqual(pushDueSessions(g, T("2030-03-16T13:30:00Z")), ["RACE"]);                   // 1 h avant la course
  assert.equal(needsPush(0, "RACE"), true);
  assert.equal(needsPush(10, "RACE"), false);                                                   // pronostic complet : pas de rappel
});
