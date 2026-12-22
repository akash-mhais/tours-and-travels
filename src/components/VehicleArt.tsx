// Side-view vehicle silhouettes, one per category art key.

const BODIES: Record<string, { body: string; glass: string[]; wheels: [number, number]; roofRack?: boolean }> = {
  hatchback: {
    body: "M22 74q-8 0-8-8v-10q0-8 10-10l26-4l22-20q6-6 16-6h56q10 0 16 8l16 22l28 6q8 2 8 10v6q0 6-8 6z",
    glass: ["M58 42l18-16q4-4 10-4h22v20z", "M114 22h26q6 0 10 5l10 15h-46z"],
    wheels: [62, 172],
  },
  sedan: {
    body: "M14 74q-6 0-6-7v-8q0-8 10-10l34-6l24-18q7-6 17-6h52q10 0 18 6l24 18l26 5q9 2 9 10v9q0 7-7 7z",
    glass: ["M62 42l20-15q4-3 10-3h20v18z", "M118 24h22q6 0 11 4l18 14h-51z"],
    wheels: [58, 178],
  },
  suv: {
    body: "M16 76q-6 0-6-7v-12q0-8 9-10l26-5l20-22q6-6 16-6h86q9 0 14 7l15 20l20 5q8 2 8 10v13q0 7-7 7z",
    glass: ["M56 41l16-17q4-4 9-4h25v21z", "M112 20h28v21h-28z", "M146 20h18q5 0 8 4l12 17h-38z"],
    wheels: [60, 178],
    roofRack: true,
  },
  premium: {
    body: "M14 76q-6 0-6-7v-13q0-8 9-10l24-5l22-22q6-6 16-6h92q9 0 14 7l16 21l18 4q8 2 8 10v14q0 7-7 7z",
    glass: ["M52 41l18-18q4-4 9-4h27v22z", "M112 19h30v22h-30z", "M148 19h22q5 0 8 4l13 18h-43z"],
    wheels: [58, 180],
    roofRack: true,
  },
  luxury: {
    body: "M12 76q-6 0-6-8v-14q0-8 10-10l22-4l20-24q6-7 17-7h96q9 0 14 7l14 22l20 5q9 2 9 11v14q0 8-7 8z",
    glass: ["M50 39l16-19q4-5 10-5h28v24z", "M110 15h32v24h-32z", "M148 15h22q5 0 8 5l12 19h-42z"],
    wheels: [58, 182],
  },
  van: {
    body: "M12 78q-6 0-6-7V26q0-12 12-12h158q12 0 18 10l20 30q4 6 4 14v3q0 7-7 7z",
    glass: ["M20 24h30v22H20z", "M56 24h30v22H56z", "M92 24h30v22H92z", "M128 24h30v22h-30z", "M164 24h10q6 0 9 5l11 17h-30z"],
    wheels: [52, 176],
  },
};

export function VehicleArt({ artKey, className }: { artKey: string; className?: string }) {
  const v = BODIES[artKey] ?? BODIES.sedan;
  return (
    <svg viewBox="0 0 240 100" className={className} aria-hidden="true">
      <ellipse cx="120" cy="90" rx="104" ry="6" fill="#181E4B" opacity="0.08" />
      {v.roofRack && <rect x="78" y="11" width="92" height="3.5" rx="1.75" fill="#181E4B" opacity="0.55" />}
      <path d={v.body} fill="#181E4B" />
      {v.glass.map((d) => (
        <path key={d} d={d} fill="#FFF1DA" />
      ))}
      <rect x="10" y="58" width="218" height="3" fill="#F1A501" opacity="0.9" />
      {v.wheels.map((x) => (
        <g key={x}>
          <circle cx={x} cy="78" r="15" fill="#0F1333" />
          <circle cx={x} cy="78" r="7.5" fill="#E9E6F2" />
          <circle cx={x} cy="78" r="2.5" fill="#181E4B" />
        </g>
      ))}
      <rect x="218" y="50" width="8" height="5" rx="2" fill="#DF6951" />
      <rect x="8" y="50" width="7" height="5" rx="2" fill="#F1A501" />
    </svg>
  );
}
