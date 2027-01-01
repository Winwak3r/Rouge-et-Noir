/** Clé dorée : administrateur de la ligue (à droite de son nom, et sur la pastille de la ligue). */
export function AdminKey({ size = 14, className = "" }: { size?: number; className?: string }) {
  return (
    <svg role="img" aria-label="Administrateur de la ligue" viewBox="0 0 24 24" width={size} height={size} className={`shrink-0 ${className}`}>
      <title>Administrateur de la ligue</title>
      <defs>
        <linearGradient id="admin-key-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F5D77A" />
          <stop offset="0.55" stopColor="#D4A72C" />
          <stop offset="1" stopColor="#A87A12" />
        </linearGradient>
      </defs>
      <g fill="none" stroke="url(#admin-key-gold)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="8" cy="15" r="4.5" />
        <path d="M11.2 11.8 20 3M16.5 6.5l2.5 2.5M14 9l2 2" />
      </g>
    </svg>
  );
}
