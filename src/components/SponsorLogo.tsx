import type { SponsorId } from "@/lib/sponsors";

// Logos des partenaires FICTIFS (dessinés en SVG). Le nom suit la couleur du texte (lisible en thème clair et
// sombre) ; le pictogramme garde la couleur de la marque.

function Mark({ id }: { id: SponsorId }) {
  switch (id) {
    case "kafe":
      return (
        <g>
          <path d="M6 12h17v8a8.5 8.5 0 0 1-17 0z" fill="#8b5a2b" />
          <path d="M23 14h2.5a3.5 3.5 0 0 1 0 7H23" fill="none" stroke="#8b5a2b" strokeWidth="2" />
          <path d="M11 4c-1.5 2 1.5 3 0 5M17 4c-1.5 2 1.5 3 0 5" fill="none" stroke="#c98b4e" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      );
    case "krampouezh":
      return (
        <g>
          <circle cx="16" cy="18" r="12" fill="#e9a23b" />
          <circle cx="16" cy="18" r="8.5" fill="none" stroke="#c97a1c" strokeWidth="1.4" strokeDasharray="2 2.5" />
          <path d="M10 18h12" stroke="#fff4d6" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      );
    case "hermine":
      return (
        <g>
          <path d="M16 4l11 4v9c0 7-5 11-11 13-6-2-11-6-11-13V8z" fill="#1f3a68" />
          <path d="M16 10c.8 0 1.3.6 1.3 1.4 0 .5-.3.9-.7 1.1h1.7c.6 0 1.1.5 1.1 1.1s-.5 1.1-1.1 1.1h-1.3l2.3 5.3-2-1.1-1.3 2.4-1.3-2.4-2 1.1 2.3-5.3h-1.3c-.6 0-1.1-.5-1.1-1.1s.5-1.1 1.1-1.1h1.7c-.4-.2-.7-.6-.7-1.1 0-.8.5-1.4 1.3-1.4z" fill="#ffffff" />
        </g>
      );
    case "mobilite":
      return (
        <g>
          <rect x="3" y="6" width="26" height="24" rx="7" fill="#0f7c8c" />
          <path d="M9 22l6-10 3 5 2-3 4 8" fill="none" stroke="#ffffff" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" />
        </g>
      );
    case "gwenn":
      return (
        <g>
          <path d="M8 9h14l-1.5 19a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2z" fill="#d99a1e" />
          <path d="M7 9c0-3 3-4 5-3 1-2 5-2 6 0 2-1 5 0 5 3z" fill="#fff6e0" stroke="#e5c98a" strokeWidth="0.8" />
          <path d="M22 13h2.5a2.5 2.5 0 0 1 2.5 2.5v4a2.5 2.5 0 0 1-2.5 2.5H21" fill="none" stroke="#d99a1e" strokeWidth="2" />
        </g>
      );
    case "thabor":
      return (
        <g fill="none" stroke="#1b8f6a" strokeWidth="2.4">
          <circle cx="9" cy="19" r="6" />
          <circle cx="23" cy="19" r="6" />
          <path d="M15 18.5c.7-1 1.3-1 2 0M3 17l-1-4M29 17l1-4" strokeLinecap="round" />
        </g>
      );
  }
}

const WORDS: Record<SponsorId, [string, string]> = {
  kafe: ["KAFE", "ROAZHON"],
  krampouezh: ["TY", "KRAMPOUEZH"],
  hermine: ["HERMINE", "ASSURANCES"],
  mobilite: ["BREIZH", "MOBILITÉ"],
  gwenn: ["BRASSERIE", "GWENN"],
  thabor: ["OPTIQUE", "DU THABOR"],
};

/** Logo horizontal : pictogramme + nom sur deux lignes */
export function SponsorLogo({ id, className = "h-7 w-auto" }: { id: SponsorId; className?: string }) {
  const [a, b] = WORDS[id];
  return (
    <svg viewBox="0 0 128 34" className={className} role="img" aria-label={`${a} ${b}`.toLowerCase()}>
      <Mark id={id} />
      <text x="36" y="15" fontSize="11" letterSpacing="1.2" fill="currentColor" opacity="0.65" {...(a.length > 10 ? { textLength: 90, lengthAdjust: "spacingAndGlyphs" } : {})} style={{ fontFamily: "var(--font-barlow), system-ui, sans-serif", fontWeight: 700 }}>
        {a}
      </text>
      <text x="36" y="29" fontSize="14" letterSpacing="0.6" fill="currentColor" {...(b.length > 9 ? { textLength: 90, lengthAdjust: "spacingAndGlyphs" } : {})} style={{ fontFamily: "var(--font-barlow), system-ui, sans-serif", fontWeight: 700 }}>
        {b}
      </text>
    </svg>
  );
}
