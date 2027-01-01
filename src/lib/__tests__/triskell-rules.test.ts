import { describe, expect, it } from "vitest";
import { TK, buildLedger, nextDrawYear, parisDay, seasonStartFor, type TkResult, type TkSeason } from "../triskell-rules";

const s1: TkSeason = { id: "s1", label: "2025-2026", startYear: 2025, ended: true, endedAt: new Date("2026-05-20") };
const s2: TkSeason = { id: "s2", label: "2026-2027", startYear: 2026, ended: false, endedAt: null };
const week = 7 * 864e5;
const matches = (seasonId: string, from: string, cats: TkResult["category"][]): TkResult[] =>
  cats.map((category, i) => ({
    matchId: `${seasonId}-${i}`,
    kickoffAt: new Date(new Date(from).getTime() + i * week),
    seasonId,
    category,
    correctScorer: false,
    label: `M${i}`,
  }));
const base = { createdAt: new Date("2025-07-01"), referredById: null, referrals: [], purchases: [], seasons: [s1, s2] };

describe("Triskells", () => {
  it("rapporte 4 par prono saisi, rien pour un oubli", () => {
    const l = buildLedger({ ...base, results: matches("s2", "2026-08-10", ["WRONG", "MISSING", "WRONG"]) });
    expect(l.balance).toBe(2 * TK.predicted);
  });

  it("ajoute résultat, score exact et buteur", () => {
    const r = matches("s2", "2026-08-10", ["EXACT"]);
    r[0].correctScorer = true;
    expect(buildLedger({ ...base, results: r }).balance).toBe(TK.predicted + TK.outcome + TK.exact + TK.scorer);
  });

  it("récompense les séries sans oubli (5 et 10) et l'oubli les remet à zéro", () => {
    const ten = buildLedger({ ...base, results: matches("s2", "2026-08-10", Array(10).fill("WRONG")) });
    expect(ten.balance).toBe(10 * TK.predicted + 2 * TK.streak5 + TK.streak10);
    const broken = buildLedger({ ...base, results: matches("s2", "2026-08-10", ["WRONG", "WRONG", "WRONG", "WRONG", "MISSING", "WRONG"]) });
    expect(broken.balance).toBe(5 * TK.predicted);
  });

  it("récompense 3 puis 5 bons résultats d'affilée", () => {
    const l = buildLedger({ ...base, results: matches("s2", "2026-08-10", Array(5).fill("OUTCOME")) });
    expect(l.balance).toBe(5 * (TK.predicted + TK.outcome) + TK.streak5 + TK.win3 + TK.win5);
  });

  it("donne le bonus de fin de saison et l'ancienneté la saison suivante", () => {
    const l = buildLedger({
      ...base,
      results: [...matches("s1", "2025-08-10", Array(10).fill("WRONG")), ...matches("s2", "2026-08-10", ["WRONG"])],
    });
    const titles = l.entries.map((e) => e.title);
    expect(titles).toContain("Saison complète : 100 % des matchs pronostiqués");
    expect(l.entries.find((e) => e.title === "Bonus d’ancienneté")?.amount).toBe(TK.seniority);
    expect(l.bySeason["2025-2026"]).toBe(10 * TK.predicted + 2 * TK.streak5 + TK.streak10 + TK.season100);
  });

  it("parrainage, bienvenue et achats", () => {
    const l = buildLedger({
      ...base,
      referredById: "p",
      results: [],
      referrals: [
        { pseudo: "Ami", thirdAt: new Date("2026-09-01") },
        { pseudo: "Pas encore", thirdAt: null },
      ],
      purchases: [
        { id: "a", label: "Ticket", cost: 15, status: "DONE", createdAt: new Date("2026-09-02") },
        { id: "b", label: "Annulé", cost: 20, status: "CANCELLED", createdAt: new Date("2026-09-02") },
      ],
    });
    expect(l.balance).toBe(TK.welcome + TK.referral - 15);
    expect(l.spent).toBe(15);
  });

  it("commande annulée : la commande et son remboursement figurent dans l'historique", () => {
    const l = buildLedger({
      createdAt: new Date("2026-08-01"),
      referredById: null,
      results: [],
      seasons: [],
      referrals: [],
      purchases: [{ id: "c", label: "Écharpe", cost: 300, status: "CANCELLED", createdAt: new Date("2026-09-02"), handledAt: new Date("2026-09-05") }],
    });
    const order = l.entries.find((e) => e.kind === "purchase");
    const refund = l.entries.find((e) => e.kind === "refund");
    expect(order?.amount).toBe(-300);
    expect(refund?.amount).toBe(300);
    expect(refund?.at).toEqual(new Date("2026-09-05"));
    expect(l.spent).toBe(0);
    expect(l.balance).toBe(0); // dépense rendue : solde inchangé
  });

  it("bonus de visite : 1 par jour, 3 au plus par semaine", () => {
    // Semaine du lundi 21/12 : 4 visites → 3 Tk ; lundi 28/12 : 1 visite (en double) → 1 Tk
    const l = buildLedger({ ...base, results: [], visits: ["2026-12-21", "2026-12-22", "2026-12-23", "2026-12-27", "2026-12-28", "2026-12-28"] });
    expect(l.balance).toBe(4 * TK.visit);
    expect(l.entries.length).toBe(2);
  });

  it("crédit de l'équipe : dans l'historique, hors plafond", () => {
    const l = buildLedger({
      ...base,
      results: matches("s2", "2026-08-10", ["WRONG"]),
      grants: [{ amount: 5000, label: "Crédit Beta-test", createdAt: new Date("2026-12-28") }],
    });
    expect(l.balance).toBe(TK.predicted + 5000);
    expect(l.entries.some((e) => e.title === "Crédit Beta-test" && e.amount === 5000)).toBe(true);
  });

  it("plafonne le solde", () => {
    const l = buildLedger({ ...base, results: [], referrals: Array.from({ length: 200 }, (_, i) => ({ pseudo: `f${i}`, thirdAt: new Date(2026, 8, 1 + i) })) });
    expect(l.balance).toBe(TK.cap);
  });

  it("dates : saison et tirage de Noël", () => {
    expect(seasonStartFor(new Date("2027-03-01")).toISOString()).toBe("2026-07-01T00:00:00.000Z");
    expect(nextDrawYear(new Date("2026-12-21T12:00:00Z"))).toBe(2026);
    expect(nextDrawYear(new Date("2026-12-27T12:00:00Z"))).toBe(2027);
    expect(parisDay(new Date("2026-12-28T23:30:00Z"))).toBe("2026-12-29");
  });
});
