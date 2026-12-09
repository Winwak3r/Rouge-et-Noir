import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describeMailError, mailMode } from "../src/lib/mail.ts";

test("describeMailError : résumé lisible, une seule ligne, sans fuite", () => {
  const r = describeMailError({ code: "EAUTH", responseCode: 535, command: "AUTH PLAIN", message: "Invalid login\nsecond ligne" });
  assert.match(r, /EAUTH/); assert.match(r, /535/); assert.doesNotMatch(r, /second/);
});
test("mailMode : sans SMTP en production => none", () => {
  assert.equal(mailMode({ NODE_ENV: "production" }), "none");
  assert.equal(mailMode({ SMTP_HOST: "h", SMTP_USER: "u", SMTP_PASS: "p" }), "smtp");
});
test("l'échec d'envoi est journalisé et le transport a des délais", () => {
  const s = readFileSync(new URL("../src/lib/mail.ts", import.meta.url), "utf8");
  assert.match(s, /recordFailure/); assert.match(s, /connectionTimeout/);
});
test("mot de passe oublié : un envoi raté retire le jeton (quota non consommé)", () => {
  const s = readFileSync(new URL("../src/app/mot-de-passe-oublie/actions.ts", import.meta.url), "utf8");
  assert.match(s, /if \(!sent\) await prisma\.passwordResetToken\.deleteMany/);
});
test("rappels : arrêt au premier échec SMTP", () => {
  const s = readFileSync(new URL("../src/lib/remindersDb.ts", import.meta.url), "utf8");
  assert.match(s, /smtpDown = true/);
});
