// Données explicitement fictives ; les clés VAPID de ce test sont générées à la volée.
import { test } from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync, createPublicKey, verify } from "node:crypto";
import { vapidJwt, vapidFromEnv } from "../src/lib/webpush.ts";
import { pushDueSessions, needsPush, pushMessage, PUSH_LEAD_MS } from "../src/lib/pushReminders.ts";

function keys() {
  const { privateKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
  const jwk = privateKey.export({ format: "jwk" });
  const publicKey = Buffer.concat([Buffer.from([4]), Buffer.from(jwk.x!, "base64url"), Buffer.from(jwk.y!, "base64url")]).toString("base64url");
  return { publicKey, privateKey: jwk.d!, subject: "mailto:test@exemple.test", jwk };
}

test("jeton VAPID : signature ES256 valide, audience = site du service de notification, durée 12 h", () => {
  const k = keys();
  const now = 1_800_000_000;
  const jwt = vapidJwt("https://fcm.googleapis.com/fcm/send/abc123", k, now);
  const [h, p, s] = jwt.split(".");
  assert.deepEqual(JSON.parse(Buffer.from(h, "base64url").toString()), { typ: "JWT", alg: "ES256" });
  const claims = JSON.parse(Buffer.from(p, "base64url").toString());
  assert.deepEqual(claims, { aud: "https://fcm.googleapis.com", exp: now + 12 * 3600, sub: "mailto:test@exemple.test" });
  const pub = createPublicKey({ key: { kty: "EC", crv: "P-256", x: k.jwk.x, y: k.jwk.y }, format: "jwk" });
  assert.equal(Buffer.from(s, "base64url").length, 64);                                        // r || s
  assert.equal(verify("sha256", Buffer.from(`${h}.${p}`), { key: pub, dsaEncoding: "ieee-p1363" }, Buffer.from(s, "base64url")), true);
  assert.equal(verify("sha256", Buffer.from(`${h}.${p}x`), { key: pub, dsaEncoding: "ieee-p1363" }, Buffer.from(s, "base64url")), false); // un jeton modifié est refusé
});
test("clés VAPID : lues dans l'environnement, absentes = notifications désactivées", () => {
  assert.equal(vapidFromEnv({}), null);
  assert.equal(vapidFromEnv({ VAPID_PUBLIC_KEY: "a" }), null);
  assert.equal(vapidFromEnv({ VAPID_PUBLIC_KEY: "a", VAPID_PRIVATE_KEY: "b", ADMIN_EMAIL: "x@y.z" })?.subject, "mailto:x@y.z");
  assert.equal(vapidFromEnv({ VAPID_PUBLIC_KEY: "a", VAPID_PRIVATE_KEY: "b", VAPID_SUBJECT: "mailto:s@y.z" })?.subject, "mailto:s@y.z");
  assert.throws(() => vapidJwt("https://x.test/p", { publicKey: "court", privateKey: "b", subject: "mailto:a@b.c" }));
});

const H = 3600 * 1000;
const gp = (start: number, extra: object = {}) => ({ qualifyingAt: new Date(start), raceAt: new Date(start + 24 * H), sprintAt: null, ...extra });
test("rappel : fenêtre d'une heure avant la date limite de CHAQUE session", () => {
  const t0 = Date.parse("2026-10-24T20:00:00Z");
  const g = gp(t0);
  assert.deepEqual(pushDueSessions(g, new Date(t0 - 90 * 60000)), []);                          // trop tôt
  assert.deepEqual(pushDueSessions(g, new Date(t0 - 50 * 60000)), ["QUALIFYING"]);              // dans l'heure qui précède les qualifications
  assert.deepEqual(pushDueSessions(g, new Date(t0 + 1000)), []);                                // clôturé
  assert.deepEqual(pushDueSessions(g, new Date(t0 + 24 * H - 30 * 60000)), ["RACE"]);           // et pour la course
  assert.deepEqual(pushDueSessions(gp(t0, { cancelled: true }), new Date(t0 - 50 * 60000)), []);
  assert.equal(PUSH_LEAD_MS, H);
});
test("rappel : le Sprint compte quand il existe, et la date limite réglée par l'administrateur prime", () => {
  const t0 = Date.parse("2026-10-24T20:00:00Z");
  const g = { ...gp(t0), sprintAt: new Date(t0 - 24 * H) };
  assert.deepEqual(pushDueSessions(g, new Date(t0 - 24 * H - 30 * 60000)), ["SPRINT"]);
  const decale = gp(t0, { qualifyingDeadline: new Date(t0 + 2 * H) });                          // clôture repoussée de 2 h
  assert.deepEqual(pushDueSessions(decale, new Date(t0 + 1.5 * H)), ["QUALIFYING"]);
});
test("rappel : seulement si le pronostic est incomplet ; texte avec le délai et l'heure de Paris", () => {
  assert.equal(needsPush(0, "QUALIFYING"), true);
  assert.equal(needsPush(3, "QUALIFYING"), false);
  assert.equal(needsPush(9, "RACE"), true);
  assert.equal(needsPush(10, "RACE"), false);
  const m = pushMessage({ gpName: "Grand Prix test", session: "QUALIFYING", deadline: new Date("2026-10-24T20:00:00Z"), now: new Date("2026-10-24T19:08:00Z") });
  assert.match(m.title, /Qualifications dans 52 min/);
  assert.match(m.body, /Grand Prix test/);
  assert.match(m.body, /22:00/);                                                                 // 20:00 UTC = 22:00 à Paris (heure d'été)
});
