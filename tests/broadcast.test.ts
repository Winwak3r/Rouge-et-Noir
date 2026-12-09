import { test } from "node:test";
import assert from "node:assert/strict";
import { validateBroadcast, buildBroadcastText } from "../src/lib/broadcast.ts";

test("validation de l'objet et du message", () => {
  assert.equal(validateBroadcast({ subject: "Ok objet", body: "Un message assez long." }).ok, true);
  assert.equal(validateBroadcast({ subject: "ab", body: "Un message assez long." }).ok, false);
  assert.equal(validateBroadcast({ subject: "x".repeat(121), body: "Un message assez long." }).ok, false);
  assert.equal(validateBroadcast({ subject: "Ok objet", body: "court" }).ok, false);
  assert.equal(validateBroadcast({ subject: "Ok objet", body: "x".repeat(5001) }).ok, false);
});
test("normalisation : objet sur une ligne, retours Windows convertis", () => {
  const v = validateBroadcast({ subject: "  Grand   Prix\nannulé ", body: "Ligne 1\r\nLigne 2 du message" });
  assert.equal(v.ok, true);
  if (v.ok) { assert.equal(v.subject, "Grand Prix annulé"); assert.equal(v.body, "Ligne 1\nLigne 2 du message"); }
});
test("texte envoyé : salutation personnalisée, message et pied de page", () => {
  const t = buildBroadcastText({ nickname: "Ada", body: "Le GP est annulé.", appUrl: "https://exemple.test" });
  assert.match(t, /^Bonjour Ada,/);
  assert.match(t, /Le GP est annulé\./);
  assert.match(t, /https:\/\/exemple\.test$/);
});
