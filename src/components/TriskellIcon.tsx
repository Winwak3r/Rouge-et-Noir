// Le Triskell : la monnaie de fidélité du site. Pièce rouge frappée d'un triskell blanc (ou triskell seul).
const ARM = "M0 0 C 0 -3.5 2.2 -6.8 5.6 -6.8 C 8.6 -6.8 10 -4.4 9.2 -2.2 C 8.5 -0.3 6.3 0 5.3 -1.4 C 4.5 -2.6 5.4 -3.9 6.5 -3.6";

export function TriskellIcon({ size = 20, coin = true, className = "" }: { size?: number; coin?: boolean; className?: string }) {
  return (
    <svg aria-hidden viewBox="-12 -12 24 24" width={size} height={size} className={`shrink-0 ${className}`}>
      {coin && <circle r="11.6" fill="#e1001a" stroke="#8a0010" strokeWidth="0.8" />}
      <g
        fill="none"
        stroke={coin ? "#ffffff" : "currentColor"}
        strokeWidth={coin ? 1.9 : 2.2}
        strokeLinecap="round"
        transform={coin ? "scale(0.78)" : undefined}
      >
        {[0, 120, 240].map((a) => (
          <path key={a} d={ARM} transform={`rotate(${a})`} />
        ))}
      </g>
    </svg>
  );
}
