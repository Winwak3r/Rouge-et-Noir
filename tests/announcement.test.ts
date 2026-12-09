import { test } from "node:test";
import assert from "node:assert/strict";
import { effectiveContent, shouldShowAnnouncement, validateAnnouncement, nextVersion, announceCookie, DEFAULT_NOTIF_TITLE } from "../src/lib/announcement.ts";

const a = { title: "Info", body: "Texte", askNotifications: false, active: true, version: 3 };

test("affichage : actif, avec contenu, et version pas encore validée sur CET appareil", () => {
  assert.equal(shouldShowAnnouncement(a, undefined), true);              // jamais validé
  assert.equal(shouldShowAnnouncement(a, "2"), true);                    // ancienne version validée : on montre la nouvelle
  assert.equal(shouldShowAnnouncement(a, "3"), false);                   // « J'ai compris » déjà cliqué : une seule fois
  assert.equal(shouldShowAnnouncement({ ...a, active: false }, undefined), false);
  assert.equal(shouldShowAnnouncement(null, undefined), false);
  assert.equal(shouldShowAnnouncement({ ...a, title: "", body: "" }, undefined), false);          // rien à dire
  assert.equal(shouldShowAnnouncement({ ...a, title: "", body: "", askNotifications: true }, undefined), true); // le message type suffit
});
test("message type des notifications : remplace un titre ou un texte vide, respecte le texte de l'administrateur", () => {
  assert.equal(effectiveContent({ title: "", body: "", askNotifications: true }).title, DEFAULT_NOTIF_TITLE);
  assert.deepEqual(effectiveContent({ title: "Mon titre", body: "Mon texte", askNotifications: true }), { title: "Mon titre", body: "Mon texte" });
  assert.deepEqual(effectiveContent({ title: " ", body: " ", askNotifications: false }), { title: "", body: "" });
});
test("contrôles : longueurs, titre obligatoire pour publier", () => {
  assert.equal(validateAnnouncement({ title: "x".repeat(81), body: "", askNotifications: false, active: false }).ok, false);
  assert.equal(validateAnnouncement({ title: "T", body: "x".repeat(2001), askNotifications: false, active: false }).ok, false);
  assert.equal(validateAnnouncement({ title: "", body: "Texte", askNotifications: false, active: true }).ok, false);
  assert.equal(validateAnnouncement({ title: "", body: "", askNotifications: true, active: true }).ok, true);
  assert.equal(validateAnnouncement({ title: "", body: "", askNotifications: false, active: false }).ok, true);      // brouillon vide non publié
});
test("version : nouvelle seulement si le contenu change ou si on réactive", () => {
  const prev = { title: "Info", body: "Texte", askNotifications: false, active: true, version: 3 };
  assert.equal(nextVersion(null, prev), 1);
  assert.equal(nextVersion(prev, { ...prev }), 3);                                         // rien de changé : personne ne revoit le message
  assert.equal(nextVersion(prev, { ...prev, body: "Autre" }), 4);
  assert.equal(nextVersion(prev, { ...prev, askNotifications: true }), 4);
  assert.equal(nextVersion(prev, { ...prev, active: false }), 3);                          // simple retrait
  assert.equal(nextVersion({ ...prev, active: false }, { ...prev, active: true }), 4);     // réactivation : on le remontre
  assert.notEqual(announceCookie("a"), announceCookie("b"));
});
