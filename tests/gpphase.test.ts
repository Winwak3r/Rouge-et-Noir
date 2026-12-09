import { test } from "node:test";
import assert from "node:assert/strict";
import { gpPhase, liveSession, featuredUntil, LIVE_LABEL } from "../src/lib/gpPhase.ts";

// Week-end du 24-25 octobre 2026 : qualifications samedi 22:00 (Paris, UTC+2), course dimanche 21:00 (Paris, UTC+1 après le changement d'heure)
const gp: { sprintAt: Date | null; qualifyingAt: Date; raceAt: Date } = { sprintAt: null, qualifyingAt: new Date("2026-10-24T20:00:00Z"), raceAt: new Date("2026-10-25T20:00:00Z") };
const at = (iso: string) => new Date(iso);

test("phase du GP : week-end, terminé, puis retour au calendrier à minuit à la fin du lendemain (heure de Paris)", () => {
  assert.equal(gpPhase(gp, false, at("2026-10-24T19:59:00Z")), "none");       // avant la première session
  assert.equal(gpPhase(gp, false, at("2026-10-24T20:00:00Z")), "weekend");    // départ des qualifications
  assert.equal(gpPhase(gp, false, at("2026-10-25T10:00:00Z")), "weekend");    // dimanche matin
  assert.equal(gpPhase(gp, false, at("2026-10-25T21:00:00Z")), "weekend");    // course en cours
  assert.equal(gpPhase(gp, true, at("2026-10-25T22:00:00Z")), "finished");    // résultats de la course arrivés
  assert.equal(gpPhase(gp, false, at("2026-10-25T22:31:00Z")), "finished");   // durée de la course écoulée
  assert.equal(gpPhase(gp, true, at("2026-10-26T20:00:00Z")), "finished");    // lundi
  assert.equal(featuredUntil(gp.raceAt), new Date("2026-10-26T23:00:00Z").getTime()); // mardi 00:00 à Paris
  assert.equal(gpPhase(gp, true, at("2026-10-26T22:59:00Z")), "finished");
  assert.equal(gpPhase(gp, true, at("2026-10-26T23:00:00Z")), "none");        // le GP retourne dans le calendrier
});
test("week-end avec Sprint : le week-end commence au départ de la première session", () => {
  const s = { ...gp, sprintAt: new Date("2026-10-24T15:00:00Z") };
  assert.equal(gpPhase(s, false, at("2026-10-24T14:59:00Z")), "none");
  assert.equal(gpPhase(s, false, at("2026-10-24T15:00:00Z")), "weekend");
});
test("GP simulé à venir (résultats déjà saisis) : pas considéré comme terminé", () => {
  assert.equal(gpPhase(gp, true, at("2026-10-20T10:00:00Z")), "none");
});
test("session en cours (estimée) : de son départ à sa durée habituelle, sauf si ses résultats sont arrivés", () => {
  const none = () => false;
  assert.equal(liveSession(gp, none, at("2026-10-24T19:59:00Z")), null);
  assert.equal(liveSession(gp, none, at("2026-10-24T20:30:00Z")), "QUALIFYING");
  assert.equal(liveSession(gp, none, at("2026-10-24T21:19:00Z")), "QUALIFYING");  // encore en cours à 1 h 19
  assert.equal(liveSession(gp, none, at("2026-10-24T21:20:00Z")), null);          // 1 h 20 écoulées
  assert.equal(liveSession(gp, (s) => s === "QUALIFYING", at("2026-10-24T20:30:00Z")), null);
  assert.equal(liveSession(gp, none, at("2026-10-25T22:00:00Z")), "RACE");        // 2 h après le départ
  assert.equal(liveSession(gp, none, at("2026-10-25T22:31:00Z")), null);
  const s = { ...gp, sprintAt: new Date("2026-10-24T15:00:00Z") };
  assert.equal(liveSession(s, none, at("2026-10-24T15:20:00Z")), "SPRINT");
  assert.equal(LIVE_LABEL.RACE, "Course en cours");
});

import { weekendStatus, completionBadge } from "../src/lib/gpPhase.ts";
import { forecastAt, formatForecast, weatherLabel } from "../src/lib/weather.ts";

test("statut du week-end en cours : à venir (blanc), en cours (rouge), mise en grille (orange), GP terminé (blanc)", () => {
  const none = () => false;
  const st = (g: typeof gp, now: string, has: (s: string) => boolean = none) => weekendStatus(g, has as never, at(now));
  const s = { ...gp, sprintAt: new Date("2026-10-24T15:00:00Z") };
  assert.deepEqual(st(s, "2026-10-24T14:00:00Z"), { label: "Sprint à venir", tone: "white" });       // aucune session démarrée, week-end avec Sprint
  assert.deepEqual(st(gp, "2026-10-24T19:00:00Z"), { label: "Qualif à venir", tone: "white" });     // aucune session démarrée, sans Sprint
  assert.deepEqual(st(s, "2026-10-24T15:20:00Z"), { live: "Sprint en cours" });
  assert.deepEqual(st(s, "2026-10-24T17:00:00Z"), { label: "Qualif à venir", tone: "white" });      // Sprint terminé
  assert.deepEqual(st(gp, "2026-10-24T20:30:00Z"), { live: "Qualif en cours" });
  assert.deepEqual(st(gp, "2026-10-24T22:00:00Z"), { label: "Course à venir", tone: "white" });     // qualifications terminées
  assert.deepEqual(st(gp, "2026-10-25T19:00:00Z"), { label: "Mise en grille", tone: "orange" });    // 1 h avant la course
  assert.deepEqual(st(gp, "2026-10-25T20:30:00Z"), { live: "Course en cours" });
  assert.deepEqual(st(gp, "2026-10-25T23:00:00Z"), { label: "GP terminé", tone: "white" });          // course terminée
  assert.deepEqual(st(gp, "2026-10-25T21:00:00Z", (x) => x === "RACE"), { label: "GP terminé", tone: "white" });   // résultats arrivés avant la fin estimée
});
test("badge de saisie : seules les sessions encore ouvertes comptent", () => {
  const S = (open: boolean, saved: number, size: number) => ({ open, saved, size });
  assert.equal(completionBadge([S(true, 0, 3), S(true, 0, 10)]), "todo");                    // aucune session complétée
  assert.equal(completionBadge([S(true, 3, 3), S(true, 10, 10)]), "complete");               // toutes complétées
  assert.equal(completionBadge([S(false, 5, 5), S(true, 3, 3), S(true, 4, 10)]), "todo");    // Sprint terminé, qualif complétée mais pas la course
  assert.equal(completionBadge([S(false, 0, 5), S(true, 3, 3), S(true, 10, 10)]), "complete"); // Sprint terminé et non saisi, le reste complété
  assert.equal(completionBadge([S(false, 5, 5), S(false, 3, 3)]), null);                     // plus rien à saisir
});
test("météo prévue : heure la plus proche du départ, libellés français, aucune valeur inventée", () => {
  const json = { hourly: { time: ["2026-10-31T21:00", "2026-10-31T22:00"], temperature_2m: [18.4, 17.6], precipitation_probability: [10, 40], weather_code: [2, 61] } };
  assert.equal(formatForecast(forecastAt(json, at("2026-10-31T22:10:00Z"))!), "Pluie, 18 °C, pluie 40 %");   // 22:10 -> 22:00
  assert.equal(formatForecast(forecastAt(json, at("2026-10-31T21:20:00Z"))!), "Partiellement nuageux, 18 °C, pluie 10 %");
  assert.equal(forecastAt(json, at("2026-11-02T10:00:00Z")), null);                         // heure hors prévision
  assert.equal(forecastAt({}, at("2026-10-31T22:00:00Z")), null);
  assert.equal(weatherLabel(0), "Ciel dégagé");
  assert.equal(weatherLabel(999), "Variable");
});
