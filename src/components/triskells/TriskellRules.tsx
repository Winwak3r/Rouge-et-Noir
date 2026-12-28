import type { ReactNode } from "react";
import { TK, tk } from "@/lib/triskell-rules";

const Row = ({ what, tk: value }: { what: string; tk: string }) => (
  <tr className="border-t border-neutral-200">
    <td className="py-2 pr-3">{what}</td>
    <td className="whitespace-nowrap py-2 text-right font-bold tabular-nums text-green-700">{value} Tk</td>
  </tr>
);

function Table({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="card !p-4">
      <h3 className="mb-1 font-display text-lg font-bold uppercase tracking-wide">{title}</h3>
      <table className="w-full text-sm">
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

/** Comment gagner des Triskells : la fidélité avant tout. */
export function TriskellRules() {
  return (
    <div className="space-y-4">
      <p className="text-sm text-neutral-700">
        Le Triskell récompense la <strong>fidélité</strong> : chaque prono saisi rapporte, chaque série sans oubli aussi. Les
        meilleurs pronostiqueurs ont déjà leurs classements ; ici, c’est la régularité qui paie. Les Triskells se gardent d’une
        saison à l’autre (plafond : {tk(TK.cap)}).
      </p>
      <div className="grid gap-3 lg:grid-cols-2">
        <Table title="À chaque match">
          <Row what="Prono saisi" tk={`+${TK.predicted}`} />
          <Row what="Bon résultat (vainqueur ou nul)" tk={`+${TK.outcome}`} />
          <Row what="Score exact (en plus)" tk={`+${TK.exact}`} />
          <Row what="Bon buteur, ou « aucun buteur » juste" tk={`+${TK.scorer}`} />
        </Table>
        <Table title="Visites du site">
          <Row what={`Visite du site, une fois par jour (${TK.visitsPerWeek} au plus par semaine)`} tk={`+${TK.visit}`} />
        </Table>
        <Table title="Séries">
          <Row what="Tous les 5 matchs pronostiqués d’affilée" tk={`+${TK.streak5}`} />
          <Row what="Tous les 10 matchs pronostiqués d’affilée (en plus)" tk={`+${TK.streak10}`} />
          <Row what="3 bons résultats d’affilée" tk={`+${TK.win3}`} />
          <Row what="5 bons résultats d’affilée (en plus)" tk={`+${TK.win5}`} />
        </Table>
        <Table title="Saison et fidélité">
          <Row what="Au moins 90 % des matchs de la saison pronostiqués" tk={`+${TK.season90}`} />
          <Row what="100 % des matchs de la saison pronostiqués" tk={`+${TK.season100}`} />
          <Row what="Début de saison : par saison déjà jouée" tk={`+${TK.seniority}`} />
        </Table>
        <Table title="Parrainage">
          <Row what="Ami inscrit avec ton code, après ses 3 premiers pronos (5 par saison)" tk={`+${TK.referral}`} />
          <Row what="Bienvenue pour le filleul" tk={`+${TK.welcome}`} />
        </Table>
      </div>
      <p className="text-xs text-neutral-500">
        Un oubli remet la série sans oubli à zéro ; un match reporté ou annulé ne la casse pas. Une saison compte pour l’ancienneté
        si tu as pronostiqué au moins la moitié des matchs (10 matchs au minimum). Les Triskells sont crédités quand le résultat
        du match est confirmé.
      </p>
    </div>
  );
}
