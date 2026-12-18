/** Decorative pictures for the game and quiz cards. */

const DIM_DOTS: [number, number][] = [
  [42, 38], [70, 52], [96, 30], [118, 64], [150, 44], [204, 36], [232, 58],
  [258, 88], [286, 48], [60, 96], [132, 104], [220, 110], [300, 100], [24, 70],
  [188, 126], [270, 130], [100, 132],
];

const AMBER = "#f6b73c";
const DIM = "#3a4c62";

export function CardArt({ kind }: { kind: "dot" | "pin" | "rings" | "ring" | "borders" | "route" | "trail" | "quickfire" | "ranks" | "history" | "outline" | "capital" | "sprint" | "neighbours" | "north" | "unfurl" | "daynight" | "higher" | "distance" | "pairs" | "dossier" | "flashcards" | "atlas" | "oddone" | "dash" | "lineup" | "truesize" | "projections" }) {
  return (
    <svg viewBox="0 0 320 160" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {kind !== "borders" && kind !== "route" && kind !== "ranks" && kind !== "history" && kind !== "outline" && kind !== "neighbours" && kind !== "unfurl" && kind !== "daynight" && kind !== "pairs" && kind !== "dossier" && kind !== "flashcards" && kind !== "atlas" && kind !== "oddone" && kind !== "lineup" && kind !== "truesize" && kind !== "projections" &&
        DIM_DOTS.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="2.4" fill={DIM} />)}

      {kind === "dot" && (
        <>
          <circle cx="176" cy="78" r="22" fill={AMBER} opacity="0.08" />
          <circle cx="176" cy="78" r="13" fill={AMBER} opacity="0.16" />
          <circle cx="176" cy="78" r="5.5" fill={AMBER} />
        </>
      )}

      {kind === "pin" && (
        <>
          <path
            d="M96 122 C120 96 150 132 186 104 S250 92 262 118 S150 160 96 122 Z"
            fill="#2b3b4e"
          />
          <ellipse cx="176" cy="112" rx="10" ry="3.5" fill="#070a0e" opacity="0.6" />
          <path
            d="M176 110 C172 96 158 88 158 72 A18 18 0 1 1 194 72 C194 88 180 96 176 110 Z"
            fill={AMBER}
          />
          <circle cx="176" cy="72" r="6.5" fill="#111820" />
        </>
      )}

      {(kind === "rings" || kind === "ring") && (
        <>
          <circle cx="160" cy="80" r="62" fill={AMBER} opacity="0.07" />
          <circle cx="160" cy="80" r="62" fill="none" stroke={AMBER} strokeWidth="2" />
          <circle
            cx="160"
            cy="80"
            r="34"
            fill="none"
            stroke={AMBER}
            strokeWidth="1.2"
            strokeDasharray="4 4"
            opacity="0.6"
          />
          <circle cx="160" cy="80" r="4.5" fill="#e8edf2" />
          {kind === "rings" ? (
            [[120, 62], [196, 58], [204, 104], [138, 118], [176, 30]].map(([x, y]) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r="4.5" fill="#4ade80" />
            ))
          ) : (
            <>
              <circle cx="204" cy="104" r="15" fill="#4ade80" opacity="0.18" />
              <circle cx="204" cy="104" r="8" fill="#4ade80" />
              <circle cx="120" cy="62" r="3.5" fill="#8fa1b5" />
              <circle cx="176" cy="30" r="3" fill="#8fa1b5" />
            </>
          )}
        </>
      )}

      {kind === "capital" && (
        <>
          <path
            d="M96 122 C120 96 150 132 186 104 S250 92 262 118 S150 160 96 122 Z"
            fill="#2b3b4e"
          />
          <path
            d="M176 100 L180.7 109.6 L191.2 111.1 L183.6 118.5 L185.4 129 L176 124 L166.6 129 L168.4 118.5 L160.8 111.1 L171.3 109.6 Z"
            fill="#e8edf2"
          />
          <path
            d="M176 96 C172 82 158 74 158 58 A18 18 0 1 1 194 58 C194 74 180 82 176 96 Z"
            fill={AMBER}
          />
          <circle cx="176" cy="58" r="6.5" fill="#111820" />
        </>
      )}

      {kind === "sprint" && (
        <>
          <circle cx="160" cy="82" r="46" fill="none" stroke="#32425a" strokeWidth="6" />
          <path d="M160 36 A46 46 0 1 1 116 96" fill="none" stroke={AMBER} strokeWidth="6" strokeLinecap="round" />
          <rect x="154" y="24" width="12" height="8" rx="2" fill="#32425a" />
          <line x1="160" y1="82" x2="160" y2="56" stroke="#e8edf2" strokeWidth="4" strokeLinecap="round" />
          {[[64, 50], [250, 60], [70, 118], [244, 118], [96, 84], [226, 92]].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="4" fill="#4ade80" />
          ))}
        </>
      )}

      {kind === "outline" && (
        <>
          <circle cx="160" cy="80" r="62" fill="rgba(61, 124, 196, 0.10)" />
          <path
            d="M118 52 L142 40 L168 46 L186 38 L204 52 L198 70 L214 88 L200 108 L176 112 L170 128 L148 122 L136 104 L116 98 L122 78 Z"
            fill="#dfe6ee"
          />
          <text x="160" y="86" textAnchor="middle" fontSize="30" fontWeight="700" fill="#0b1016">?</text>
        </>
      )}

      {kind === "history" && (
        <>
          <g stroke="#0b1016" strokeWidth="2" strokeLinejoin="round">
            <path d="M60 40 L130 36 L134 96 L66 104 Z" fill="#3d7cc4" />
            <path d="M130 36 L196 30 L200 92 L134 96 Z" fill="#c9963a" />
            <path d="M196 30 L262 38 L256 100 L200 92 Z" fill="#8a6d45" />
            <path d="M66 104 L134 96 L140 128 L72 132 Z" fill="#3d7cc4" />
            <path d="M134 96 L200 92 L204 126 L140 128 Z" fill="#3d7cc4" />
          </g>
          <rect x="60" y="142" width="200" height="4" rx="2" fill="#32425a" />
          <rect x="60" y="142" width="120" height="4" rx="2" fill={AMBER} />
          <circle cx="180" cy="144" r="7" fill={AMBER} />
        </>
      )}

      {kind === "ranks" && (
        <>
          {[0, 1, 2, 3, 4].map((i) => (
            <g key={i}>
              <rect
                x="92"
                y={30 + i * 22}
                width="136"
                height="16"
                rx="4"
                fill={i < 2 ? "rgba(74, 222, 128, 0.18)" : "#18212c"}
              />
              <circle cx="104" cy={38 + i * 22} r="3" fill={i < 2 ? "#4ade80" : "#3a4c62"} />
              <rect
                x="114"
                y={35 + i * 22}
                width={[70, 58, 64, 48, 54][i]}
                height="6"
                rx="3"
                fill={i < 2 ? "#4ade80" : "#32425a"}
              />
              <rect x="200" y={35 + i * 22} width="20" height="6" rx="3" fill={AMBER} opacity="0.7" />
            </g>
          ))}
        </>
      )}

      {kind === "quickfire" && (
        <>
          <circle cx="160" cy="80" r="46" fill="none" stroke="#32425a" strokeWidth="6" />
          <path
            d="M160 34 A46 46 0 0 1 205 88"
            fill="none"
            stroke={AMBER}
            strokeWidth="6"
            strokeLinecap="round"
          />
          <path d="M150 58 L172 58 L158 82 L174 82 L144 112 L154 88 L140 88 Z" fill={AMBER} />
        </>
      )}

      {kind === "trail" && (
        <>
          <path
            d="M40 118 L92 62 L146 96 L188 40 L232 88 L282 54"
            fill="none"
            stroke="#e8edf2"
            strokeWidth="1.5"
            strokeDasharray="5 5"
            opacity="0.7"
          />
          {[
            [40, 118, "#c9d3df"],
            [92, 62, "#5aa9ff"],
            [146, 96, "#c9d3df"],
            [188, 40, "#b18cff"],
            [232, 88, "#5aa9ff"],
          ].map(([x, y, fill]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="5" fill={fill as string} />
          ))}
          <circle cx="282" cy="54" r="16" fill={AMBER} opacity="0.18" />
          <circle cx="282" cy="54" r="7" fill={AMBER} />
        </>
      )}

      {kind === "route" && (
        <g stroke="#0b1016" strokeWidth="2" strokeLinejoin="round">
          <path d="M28 52 L84 36 L104 84 L60 112 L24 96 Z" fill={AMBER} />
          <path d="M84 36 L150 44 L140 92 L104 84 Z" fill="#2f9d5c" />
          <path d="M150 44 L214 34 L222 86 L140 92 Z" fill="#35475c" />
          <path d="M104 84 L140 92 L150 136 L92 140 L60 112 Z" fill="#35475c" />
          <path d="M140 92 L222 86 L232 130 L150 136 Z" fill="#2f9d5c" />
          <path d="M214 34 L282 44 L296 96 L222 86 Z" fill="#35475c" />
          <path d="M222 86 L296 96 L290 140 L232 130 Z" fill={AMBER} />
        </g>
      )}

      {kind === "neighbours" && (
        <g stroke="#0b1016" strokeWidth="2" strokeLinejoin="round">
          <path d="M40 40 L110 28 L128 76 L84 104 L36 88 Z" fill="#2f9d5c" />
          <path d="M110 28 L190 34 L176 86 L128 76 Z" fill="#2f9d5c" />
          <path d="M190 34 L276 30 L290 84 L236 108 L176 86 Z" fill="#35475c" />
          <path d="M84 104 L128 76 L176 86 L160 140 L98 146 Z" fill={AMBER} />
          <path d="M176 86 L236 108 L226 150 L160 140 Z" fill="#2f9d5c" />
          <path d="M36 88 L84 104 L98 146 L48 138 Z" fill="#35475c" />
        </g>
      )}

      {kind === "north" && (
        <>
          <line x1="20" y1="58" x2="300" y2="58" stroke="#e8edf2" strokeWidth="1.5" strokeDasharray="5 5" opacity="0.7" />
          <line x1="20" y1="96" x2="300" y2="96" stroke="#e8edf2" strokeWidth="1.5" strokeDasharray="5 5" opacity="0.4" />
          <circle cx="96" cy="58" r="14" fill="#4ade80" opacity="0.18" />
          <circle cx="96" cy="58" r="6.5" fill="#4ade80" />
          <circle cx="228" cy="96" r="6.5" fill="#f87171" />
          <path d="M160 18 L172 44 L160 38 L148 44 Z" fill={AMBER} />
          <text x="160" y="140" textAnchor="middle" fontSize="16" fontWeight="700" fill={AMBER}>N</text>
        </>
      )}

      {kind === "unfurl" && (
        <>
          <g transform="translate(100 26)">
            <rect width="40" height="108" fill="#0055a4" />
            <rect x="40" width="40" height="108" fill="#f4f4f4" />
            <rect x="80" width="40" height="108" fill="#e1000f" />
            {[0, 1, 2, 3, 4, 5].flatMap((c) =>
              [0, 1, 2, 3].map((r) =>
                (c * 7 + r * 3) % 5 < 3 ? (
                  <rect key={`${c}-${r}`} x={c * 20} y={r * 27} width="20" height="27" fill="#18212c" stroke="#0b1016" />
                ) : null,
              ),
            )}
          </g>
        </>
      )}

      {kind === "daynight" && (
        <>
          <rect x="20" y="20" width="280" height="120" rx="10" fill="#0d2238" />
          <path d="M20 20 L150 20 C190 60 120 100 170 140 L20 140 Z" fill="#02060c" opacity="0.65" />
          <circle cx="240" cy="66" r="18" fill="#ffd76a" opacity="0.25" />
          <circle cx="240" cy="66" r="9" fill="#ffd76a" />
          {[[60, 50], [96, 98], [126, 70]].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="2.5" fill="#8fb3ff" />
          ))}
          {[[200, 100], [262, 112], [214, 44]].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="2.5" fill={AMBER} />
          ))}
        </>
      )}

      {kind === "higher" && (
        <>
          <rect x="52" y="34" width="96" height="92" rx="10" fill="#18212c" stroke="#32425a" />
          <rect x="172" y="34" width="96" height="92" rx="10" fill="#18212c" stroke={AMBER} />
          <rect x="66" y="56" width="68" height="8" rx="4" fill="#c9d3df" />
          <rect x="74" y="74" width="52" height="12" rx="4" fill={AMBER} />
          <rect x="186" y="56" width="68" height="8" rx="4" fill="#c9d3df" />
          <text x="220" y="96" textAnchor="middle" fontSize="26" fontWeight="800" fill={AMBER}>?</text>
          <path d="M160 64 l9 12 h-18 z" fill="#4ade80" />
          <path d="M160 100 l9 -12 h-18 z" fill="#f87171" />
        </>
      )}

      {kind === "distance" && (
        <>
          <path d="M70 108 Q160 20 250 92" fill="none" stroke={AMBER} strokeWidth="2.5" strokeDasharray="6 6" />
          <circle cx="70" cy="108" r="7" fill="#e8edf2" />
          <circle cx="250" cy="92" r="7" fill="#e8edf2" />
          <rect x="70" y="134" width="180" height="4" rx="2" fill="#32425a" />
          <rect x="70" y="134" width="112" height="4" rx="2" fill={AMBER} />
          <circle cx="182" cy="136" r="7" fill={AMBER} />
        </>
      )}

      {kind === "pairs" && (
        <>
          {[0, 1, 2, 3].map((i) => (
            <g key={i} transform={`translate(${52 + i * 58} ${i % 2 ? 50 : 36}) rotate(${(i - 1.5) * 4})`}>
              <rect width="48" height="68" rx="7" fill={i === 1 || i === 2 ? "#1f3a2b" : "#1c2733"} stroke={i === 1 || i === 2 ? "#4ade80" : "#32425a"} />
              {i === 1 && (
                <g transform="translate(9 22)">
                  <rect width="30" height="7" fill="#0055a4" />
                  <rect y="7" width="30" height="7" fill="#f4f4f4" />
                  <rect y="14" width="30" height="7" fill="#e1000f" />
                </g>
              )}
              {i === 2 && <rect x="9" y="30" width="30" height="7" rx="3" fill="#e8edf2" />}
              {(i === 0 || i === 3) && <circle cx="24" cy="34" r="8" fill={AMBER} opacity="0.25" />}
            </g>
          ))}
        </>
      )}

      {kind === "dossier" && (
        <>
          <rect x="88" y="22" width="144" height="120" rx="6" fill="#d9c49a" />
          <rect x="88" y="22" width="60" height="14" rx="4" fill="#c8b083" />
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x="104" y={50 + i * 20} width={[96, 70, 110, 84][i]} height="9" rx="2" fill={i < 2 ? "#5b4a2e" : "#1b1408"} />
          ))}
          <text x="208" y="128" textAnchor="middle" fontSize="15" fontWeight="800" fill="#b3332a" transform="rotate(-12 208 128)">?</text>
        </>
      )}

      {kind === "flashcards" && (
        <>
          <rect x="96" y="40" width="128" height="86" rx="10" fill="#1c2733" stroke="#32425a" transform="rotate(-6 160 83)" />
          <rect x="96" y="36" width="128" height="86" rx="10" fill="#18212c" stroke={AMBER} />
          <rect x="120" y="62" width="80" height="10" rx="4" fill="#e8edf2" />
          <rect x="132" y="84" width="56" height="8" rx="4" fill={AMBER} opacity="0.7" />
        </>
      )}

      {kind === "atlas" && (
        <>
          <circle cx="160" cy="80" r="58" fill="#0d2238" stroke="#32425a" />
          <path d="M120 56 q20 -16 40 -4 q14 10 30 2 q12 18 -4 30 q-18 8 -26 26 q-22 4 -30 -16 q-14 -18 -10 -38z" fill="#35475c" />
          <path d="M150 68 q10 -6 18 2 q4 10 -6 14 q-12 2 -12 -16z" fill={AMBER} />
          <rect x="226" y="40" width="64" height="80" rx="8" fill="#18212c" stroke="#32425a" />
          <rect x="236" y="52" width="26" height="17" fill="#3d7cc4" />
          <rect x="236" y="78" width="44" height="6" rx="3" fill="#c9d3df" />
          <rect x="236" y="92" width="34" height="6" rx="3" fill="#4ade80" />
        </>
      )}

      {kind === "oddone" && (
        <>
          {[0, 1, 2, 3].map((i) => (
            <rect
              key={i}
              x={44 + i * 62}
              y={44}
              width={50}
              height={72}
              rx={8}
              fill={i === 2 ? "rgba(74, 222, 128, 0.16)" : "#18212c"}
              stroke={i === 2 ? "#4ade80" : "#32425a"}
            />
          ))}
          {[0, 1, 3].map((i) => (
            <circle key={i} cx={69 + i * 62} cy={74} r={10} fill="#5aa9ff" />
          ))}
          <path d="M184 66 l10 16 h-20 z" fill="#4ade80" />
        </>
      )}

      {kind === "dash" && (
        <>
          <rect x="70" y="28" width="180" height="58" rx="10" fill="#18212c" stroke="#32425a" />
          <rect x="96" y="44" width="40" height="26" fill="#3d7cc4" />
          <rect x="146" y="50" width="78" height="12" rx="5" fill="#e8edf2" />
          {[0, 1, 2].map((i) => (
            <rect key={i} x={70 + i * 62} y={100} width={56} height={30} rx={7} fill={i === 1 ? AMBER : "#18212c"} stroke="#32425a" />
          ))}
        </>
      )}

      {kind === "lineup" && (
        <>
          {[0, 1, 2, 3, 4].map((i) => (
            <g key={i}>
              <rect x="88" y={20 + i * 25} width="144" height="19" rx="5" fill={i < 3 ? "rgba(246, 183, 60, 0.14)" : "#18212c"} stroke={i < 3 ? AMBER : "#32425a"} />
              <circle cx="100" cy={29.5 + i * 25} r="6" fill={i < 3 ? AMBER : "#32425a"} />
              <rect x="114" y={26 + i * 25} width={[86, 74, 66, 58, 48][i]} height="7" rx="3" fill="#c9d3df" />
            </g>
          ))}
        </>
      )}

      {kind === "truesize" && (
        <>
          <path d="M70 50 q30 -24 60 -6 q22 14 8 40 q-16 30 -44 26 q-30 -4 -32 -28 q-2 -18 8 -32z" fill="rgba(246, 183, 60, 0.7)" stroke={AMBER} />
          <path d="M180 44 q40 -12 64 10 q20 20 4 46 q-18 26 -52 22 q-30 -6 -32 -34 q-2 -30 16 -44z" fill="rgba(90, 169, 255, 0.55)" stroke="#5aa9ff" />
          <rect x="60" y="134" width="200" height="4" rx="2" fill="#32425a" />
        </>
      )}

      {kind === "projections" && (
        <>
          <rect x="34" y="34" width="130" height="92" rx="4" fill="#0d2238" stroke="#32425a" />
          <ellipse cx="226" cy="80" rx="64" ry="46" fill="#0d2238" stroke="#32425a" />
          {[[60, 52, 6], [100, 80, 6], [140, 108, 6]].map(([x, y, r]) => (
            <ellipse key={`${x}`} cx={x} cy={y} rx={r} ry={r * (x === 60 || x === 140 ? 1.8 : 1)} fill="rgba(239, 68, 68, 0.55)" />
          ))}
          {[[196, 62], [226, 80], [256, 98]].map(([x, y]) => (
            <circle key={`${x}`} cx={x} cy={y} r={7} fill="rgba(239, 68, 68, 0.55)" />
          ))}
        </>
      )}

      {kind === "borders" && (
        <g stroke="#0b1016" strokeWidth="2" strokeLinejoin="round">
          <path d="M40 40 L110 28 L128 76 L84 104 L36 88 Z" fill="#2f9d5c" />
          <path d="M110 28 L190 34 L176 86 L128 76 Z" fill="#35475c" />
          <path d="M190 34 L276 30 L290 84 L236 108 L176 86 Z" fill="#2f9d5c" />
          <path d="M84 104 L128 76 L176 86 L160 140 L98 146 Z" fill="#35475c" />
          <path d="M176 86 L236 108 L226 150 L160 140 Z" fill="#35475c" />
          <path d="M36 88 L84 104 L98 146 L48 138 Z" fill="#2f9d5c" />
        </g>
      )}
    </svg>
  );
}
