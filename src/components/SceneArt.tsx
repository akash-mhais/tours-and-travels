import { ThemedPhoto } from "./ThemedPhoto";

// Layered "paper-cut" illustrations used wherever a place has no photo yet.
// A scene = palette (sky, hills, ink) + motif (what stands on the horizon).
// Upload a real photo from the admin and it replaces the illustration.

type Palette = {
  skyTop: string;
  skyBottom: string;
  sun: string;
  far: string;
  mid: string;
  near: string;
  ink: string;
  accent: string;
};

export const PALETTES: Record<string, Palette> = {
  saffron: { skyTop: "#FFE7BD", skyBottom: "#FFC78A", sun: "#FFF6DC", far: "#F5AE6B", mid: "#E3813F", near: "#B8552B", ink: "#5B2A19", accent: "#FFD76A" },
  dawn: { skyTop: "#FFEEDD", skyBottom: "#FFD0BE", sun: "#FFFFFF", far: "#F4B49C", mid: "#E48770", near: "#C25F4B", ink: "#6A2C29", accent: "#F1A501" },
  dusk: { skyTop: "#DCD5F6", skyBottom: "#F7C9C2", sun: "#FFE9C6", far: "#AC9DDA", mid: "#7D6CB9", near: "#4F4488", ink: "#2A2355", accent: "#F1A501" },
  forest: { skyTop: "#E2F3E8", skyBottom: "#BEE3CF", sun: "#FFF7DB", far: "#90CCAA", mid: "#4FA380", near: "#2F7B62", ink: "#1A493B", accent: "#F1A501" },
  lagoon: { skyTop: "#D8F3F1", skyBottom: "#A8E0DD", sun: "#FFFFFF", far: "#7CCBC6", mid: "#3FAAA5", near: "#1F8087", ink: "#13515A", accent: "#FFD76A" },
  sandstone: { skyTop: "#FCEBD0", skyBottom: "#F5CFA1", sun: "#FFF8E4", far: "#E4B57C", mid: "#CA8C53", near: "#9D6335", ink: "#5B3517", accent: "#DF6951" },
};

function Flag({ x, y, color, pole }: { x: number; y: number; color: string; pole: string }) {
  return (
    <g>
      <rect x={x - 0.8} y={y - 22} width={1.6} height={22} fill={pole} />
      <path d={`M${x + 0.8} ${y - 22} l15 4 l-15 5z`} fill={color} />
    </g>
  );
}

function Kalash({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <g fill={color}>
      <ellipse cx={x} cy={y} rx={5} ry={3.4} />
      <rect x={x - 1.2} y={y - 9} width={2.4} height={7} />
      <circle cx={x} cy={y - 10} r={2.2} />
    </g>
  );
}

function Tree({ x, y, s = 1, fill }: { x: number; y: number; s?: number; fill: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-1.5} y={-10} width={3} height={12} fill={fill} />
      <ellipse cx={0} cy={-20} rx={11} ry={14} fill={fill} />
    </g>
  );
}

function Motif({ kind, p }: { kind: string; p: Palette }) {
  switch (kind) {
    case "samadhi":
      return (
        <g>
          {/* side wings */}
          <rect x={104} y={176} width={192} height={42} rx={3} fill={p.ink} />
          <rect x={92} y={190} width={216} height={28} rx={3} fill={p.ink} />
          {/* side domes */}
          <path d="M118 176q0-22 20-26q20 4 20 26z" fill={p.ink} />
          <path d="M242 176q0-22 20-26q20 4 20 26z" fill={p.ink} />
          <Kalash x={138} y={147} color={p.accent} />
          <Kalash x={262} y={147} color={p.accent} />
          {/* central spire */}
          <path d="M168 178V150q2-44 32-76q30 32 32 76v28z" fill={p.ink} />
          <path d="M176 150h48M180 130h40M186 112h28M192 96h16" stroke={p.accent} strokeWidth={1.6} opacity={0.7} />
          <ellipse cx={200} cy={76} rx={9} ry={5} fill={p.accent} />
          <Kalash x={200} y={66} color={p.accent} />
          <Flag x={200} y={54} color={p.accent} pole={p.ink} />
          {/* arches */}
          {[112, 138, 164, 190, 216, 242, 268].map((x) => (
            <path key={x} d={`M${x} 218v-14q0-9 9-9t9 9v14z`} fill={p.skyTop} opacity={0.9} />
          ))}
        </g>
      );
    case "shrine":
      return (
        <g>
          <rect x={140} y={198} width={120} height={20} rx={3} fill={p.ink} />
          <rect x={156} y={166} width={88} height={34} fill={p.ink} />
          <path d="M162 166q4-34 38-40q34 6 38 40z" fill={p.ink} />
          <Kalash x={200} y={123} color={p.accent} />
          <Flag x={200} y={111} color={p.accent} pole={p.ink} />
          <path d="M186 218v-26q0-12 14-12t14 12v26z" fill={p.skyTop} />
          <Tree x={112} y={216} s={1.5} fill={p.near} />
          <Tree x={290} y={216} s={1.2} fill={p.near} />
          <Tree x={312} y={218} s={0.9} fill={p.ink} />
        </g>
      );
    case "shikhara":
      return (
        <g>
          <path d="M108 218v-40q26-22 52 0v40z" fill={p.ink} />
          <path d="M120 176q14-14 28 0z" fill={p.ink} />
          <path d="M166 218v-52q2-56 34-92q32 36 34 92v52z" fill={p.ink} />
          <path d="M172 168h56M175 148h50M179 128h42M185 110h30M191 94h18" stroke={p.accent} strokeWidth={1.6} opacity={0.65} />
          <ellipse cx={200} cy={76} rx={10} ry={5} fill={p.accent} />
          <Kalash x={200} y={66} color={p.accent} />
          <Flag x={200} y={54} color={p.accent} pole={p.ink} />
          <path d="M240 218v-30q20-18 40 0v30z" fill={p.ink} />
          <Kalash x={134} y={160} color={p.accent} />
          <path d="M190 218v-24q0-10 10-10t10 10v24z" fill={p.skyTop} />
          <path d="M126 218v-16q0-8 8-8t8 8v16z" fill={p.skyTop} opacity={0.85} />
        </g>
      );
    case "hilltemple":
      return (
        <g>
          <path d="M60 222l70-92q14-18 30-4l26 22l30-40q12-14 24 2l92 112z" fill={p.ink} />
          <path d="M150 222l12-20l-10-16l16-18l-8-14" stroke={p.accent} strokeWidth={2.2} fill="none" strokeDasharray="1 5" strokeLinecap="round" />
          <g transform="translate(148 112)">
            <rect x={-12} y={0} width={24} height={14} fill={p.accent} />
            <path d="M-10 0q10-24 20 0z" fill={p.accent} />
            <rect x={-0.8} y={-26} width={1.6} height={14} fill={p.accent} />
            <path d="M0.8 -26l12 3l-12 4z" fill={p.sun} />
          </g>
          <Tree x={258} y={196} s={0.8} fill={p.near} />
          <Tree x={282} y={206} s={0.7} fill={p.near} />
        </g>
      );
    case "ghat":
      return (
        <g>
          {[
            [96, 46, 60],
            [150, 38, 44],
            [196, 56, 78],
            [262, 40, 50],
          ].map(([x, w, h]) => (
            <g key={x}>
              <rect x={x} y={196 - h * 0.45} width={w} height={h * 0.45 + 6} fill={p.ink} />
              <path d={`M${x + 4} ${196 - h * 0.45}q${w / 2 - 4}-${h} ${w - 8} 0z`} fill={p.ink} />
              <Kalash x={x + w / 2} y={196 - h * 0.92} color={p.accent} />
            </g>
          ))}
          <Flag x={224} y={112} color={p.accent} pole={p.ink} />
          {/* steps */}
          <rect x={70} y={198} width={260} height={7} fill={p.near} />
          <rect x={58} y={205} width={284} height={7} fill={p.mid} />
          <rect x={46} y={212} width={308} height={8} fill={p.near} />
          {/* river */}
          <rect x={0} y={220} width={400} height={80} fill={p.skyTop} opacity={0.85} />
          <path d="M40 240h70M160 252h90M270 238h80M90 270h60M220 276h110" stroke={p.mid} strokeWidth={2} strokeLinecap="round" opacity={0.5} />
        </g>
      );
    case "caves":
      return (
        <g>
          <path d="M0 108q60-22 120-8q50 10 96-6q70-24 184 4v130H0z" fill={p.ink} />
          <path d="M0 132q80-10 150 2t250-6" stroke={p.near} strokeWidth={3} fill="none" opacity={0.6} />
          {[44, 96, 148, 222, 274, 326].map((x, i) => (
            <g key={x}>
              <path d={`M${x} 222v-38q0-20 18-20t18 20v38z`} fill={p.skyBottom} opacity={i % 2 ? 0.95 : 0.8} />
              <rect x={x + 10} y={186} width={3} height={36} fill={p.ink} />
              <rect x={x + 23} y={186} width={3} height={36} fill={p.ink} />
            </g>
          ))}
          <path d="M184 222v-60q0-22 16-22t16 22v60z" fill={p.accent} />
          <path d="M192 222v-52q0-12 8-12t8 12v52z" fill={p.ink} />
        </g>
      );
    case "fort":
      return (
        <g>
          <path d="M70 224l96-112q34-34 68 0l96 112z" fill={p.ink} />
          <path d="M112 196q88-30 176 0" stroke={p.accent} strokeWidth={5} fill="none" strokeDasharray="9 4" />
          <path d="M140 164q60-22 120 0" stroke={p.accent} strokeWidth={4} fill="none" strokeDasharray="8 4" opacity={0.85} />
          <g fill={p.accent}>
            <rect x={184} y={84} width={32} height={22} />
            <path d="M184 84v-7h6v7zM194 84v-7h6v7zM204 84v-7h6v7zM214 84v-7h2v7z" />
            <rect x={196} y={60} width={8} height={24} />
          </g>
          <Flag x={200} y={62} color={p.sun} pole={p.accent} />
          <rect x={102} y={186} width={12} height={20} fill={p.accent} />
          <rect x={286} y={186} width={12} height={20} fill={p.accent} />
        </g>
      );
    case "maqbara":
      return (
        <g>
          <rect x={120} y={204} width={160} height={14} fill={p.ink} />
          <rect x={148} y={160} width={104} height={46} fill={p.ink} />
          <path d="M172 160q-10-26 28-52q38 26 28 52z" fill={p.ink} />
          <rect x={199} y={92} width={2} height={18} fill={p.accent} />
          <circle cx={200} cy={90} r={3} fill={p.accent} />
          {[128, 272].map((x) => (
            <g key={x}>
              <rect x={x - 5} y={118} width={10} height={100} fill={p.ink} />
              <path d={`M${x - 7} 118q7-16 14 0z`} fill={p.ink} />
              <rect x={x - 7} y={150} width={14} height={3} fill={p.accent} opacity={0.8} />
              <circle cx={x} cy={106} r={2} fill={p.accent} />
            </g>
          ))}
          <path d="M186 206v-22q0-14 14-14t14 14v22z" fill={p.skyTop} />
          <path d="M158 206v-16q0-8 7-8t7 8v16zM228 206v-16q0-8 7-8t7 8v16z" fill={p.skyTop} opacity={0.8} />
          <rect x={150} y={224} width={100} height={3} fill={p.skyTop} opacity={0.7} />
        </g>
      );
    case "lake":
      return (
        <g>
          <path d="M-10 206l76-84q16-16 32 0l30 32l44-58q16-18 32 0l60 72l36-36q14-12 28 0l82 74z" fill={p.ink} />
          <path d="M150 112l22-26q8-8 16 0l14 16l-12 6l-12-8l-12 10z" fill={p.sun} opacity={0.85} />
          <rect x={0} y={204} width={400} height={96} fill={p.skyTop} />
          <path d="M-10 204l76 40q16 8 32 0l30-16l44 30q16 10 32 0l60-36l36 18q14 6 28 0l82-36z" fill={p.mid} opacity={0.35} />
          <path d="M30 236h60M120 254h80M250 240h100M70 276h90M230 280h110" stroke={p.mid} strokeWidth={2} strokeLinecap="round" opacity={0.45} />
          <g transform="translate(286 226)">
            <path d="M-18 0h36l-6 8h-24z" fill={p.ink} />
            <path d="M0 -22v22h-14z" fill={p.accent} />
          </g>
        </g>
      );
    case "garden":
      return (
        <g>
          <rect x={196} y={150} width={8} height={70} fill={p.ink} />
          <ellipse cx={200} cy={122} rx={62} ry={48} fill={p.ink} />
          <ellipse cx={162} cy={140} rx={34} ry={28} fill={p.near} />
          <ellipse cx={240} cy={136} rx={38} ry={30} fill={p.near} />
          <g transform="translate(118 196)">
            <rect x={-12} y={0} width={24} height={22} rx={2} fill={p.ink} />
            <path d="M-14 0q14-18 28 0z" fill={p.ink} />
            <path d="M0 6q5 6 0 12q-5-6 0-12z" fill={p.accent} />
          </g>
          <Tree x={300} y={218} s={1.1} fill={p.near} />
        </g>
      );
    case "city":
      return (
        <g fill={p.ink}>
          <rect x={70} y={150} width={36} height={70} />
          <rect x={112} y={118} width={30} height={102} />
          <rect x={148} y={164} width={40} height={56} />
          <rect x={194} y={96} width={34} height={124} />
          <path d="M194 96l17-18l17 18z" />
          <rect x={234} y={140} width={42} height={80} />
          <rect x={282} y={170} width={46} height={50} />
          {[120, 130].flatMap((x) => [130, 146, 162, 178, 194].map((y) => <rect key={`${x}-${y}`} x={x} y={y} width={5} height={7} fill={p.accent} />))}
          {[202, 214].flatMap((x) => [112, 130, 148, 166, 184].map((y) => <rect key={`${x}-${y}`} x={x} y={y} width={5} height={8} fill={p.accent} opacity={0.85} />))}
          {[242, 256].flatMap((x) => [152, 170, 188].map((y) => <rect key={`${x}-${y}`} x={x} y={y} width={7} height={8} fill={p.accent} opacity={0.7} />))}
        </g>
      );
    case "airport":
      return (
        <g>
          <rect x={60} y={196} width={220} height={24} rx={4} fill={p.ink} />
          <path d="M60 196q110-34 220 0z" fill={p.ink} />
          <rect x={296} y={130} width={12} height={90} fill={p.ink} />
          <path d="M284 130l6-20h24l6 20z" fill={p.ink} />
          <rect x={288} y={114} width={28} height={8} fill={p.accent} />
          {[84, 116, 148, 180, 212, 244].map((x) => (
            <rect key={x} x={x} y={202} width={18} height={10} rx={2} fill={p.skyTop} opacity={0.9} />
          ))}
          <g transform="translate(150 96) rotate(-14)">
            <path d="M-46 0q0-7 10-7h60q22 0 22 7t-22 7h-60q-10 0-10-7z" fill={p.sun} />
            <path d="M-4 -6l-18-26h10l30 26zM-4 6l-18 26h10l30-26z" fill={p.accent} />
            <path d="M-40 -6l-8-16h8l10 16z" fill={p.accent} />
          </g>
        </g>
      );
    case "station":
      return (
        <g>
          <path d="M40 150q160-56 320 0v10H40z" fill={p.ink} />
          {[60, 130, 200, 270, 340].map((x) => (
            <rect key={x} x={x - 3} y={156} width={6} height={64} fill={p.ink} />
          ))}
          <g transform="translate(96 176)">
            <rect x={0} y={0} width={210} height={36} rx={8} fill={p.accent} />
            <path d="M210 0h10q22 4 26 36h-36z" fill={p.accent} />
            {[12, 48, 84, 120, 156].map((x) => (
              <rect key={x} x={x} y={8} width={26} height={12} rx={2} fill={p.skyTop} />
            ))}
            <path d="M214 8h10q8 4 10 12h-20z" fill={p.skyTop} />
            <rect x={0} y={26} width={246} height={3} fill={p.ink} opacity={0.5} />
            {[26, 70, 150, 196, 226].map((x) => (
              <circle key={x} cx={x} cy={38} r={6} fill={p.ink} />
            ))}
          </g>
          <rect x={30} y={220} width={340} height={4} fill={p.ink} />
        </g>
      );
    default:
      return <Motif kind="shikhara" p={p} />;
  }
}

export function SceneArt({
  motif,
  palette,
  className,
  title,
}: {
  motif: string;
  palette: string;
  className?: string;
  title?: string;
}) {
  const p = PALETTES[palette] ?? PALETTES.dawn;
  const id = `sky-${palette}`;
  const water = motif === "lake" || motif === "ghat";
  return (
    <svg
      viewBox="0 0 400 300"
      preserveAspectRatio="xMidYMid slice"
      className={className}
      role={title ? "img" : "presentation"}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.skyTop} />
          <stop offset="1" stopColor={p.skyBottom} />
        </linearGradient>
      </defs>
      <rect width="400" height="300" fill={`url(#${id})`} />
      <circle cx={motif === "samadhi" || motif === "shikhara" ? 200 : 296} cy={motif === "samadhi" || motif === "shikhara" ? 120 : 78} r={motif === "samadhi" || motif === "shikhara" ? 78 : 34} fill={p.sun} opacity={0.75} />
      {/* far hills */}
      <path d="M0 190q50-42 104-22t96-14q52-30 104-6t96-10v162H0z" fill={p.far} opacity={0.75} />
      <path d="M0 214q70-36 140-16t130-12q70-20 130 6v108H0z" fill={p.mid} opacity={0.8} />
      <Motif kind={motif} p={p} />
      {!water && (
        <>
          <path d="M0 220q100-14 200-4t200-6v90H0z" fill={p.near} />
          <path d="M0 246q120-18 220-6t180-10v70H0z" fill={p.ink} opacity={0.28} />
        </>
      )}
      {/* birds */}
      <path d="M58 62q6-7 12 0q6-7 12 0M92 44q5-6 10 0q5-6 10 0" stroke={p.ink} strokeWidth={1.6} fill="none" strokeLinecap="round" opacity={0.45} />
    </svg>
  );
}

/** Photo when one exists, illustration otherwise. */
export function PlaceImage({
  imageUrl,
  motif,
  palette,
  alt,
  className,
  sizes,
  eager,
}: {
  imageUrl?: string | null;
  motif: string;
  palette: string;
  alt: string;
  className?: string;
  /** How wide the photo is shown, so phones fetch a smaller file. */
  sizes?: string;
  /** Load straight away — for the main image at the top of a page. */
  eager?: boolean;
}) {
  const art = <SceneArt motif={motif} palette={palette} className={className} title={alt} />;
  if (imageUrl) {
    return (
      <ThemedPhoto src={imageUrl} alt={alt} className={className} sizes={sizes} eager={eager}>
        {art}
      </ThemedPhoto>
    );
  }
  return art;
}
