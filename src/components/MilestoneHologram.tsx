'use client';

/*
 * Bespoke animated micro-SVG graphics for Section 02 / ABOUT milestone peeks:
 * 1. itu-bscs     -> Isometric 4-node systems graph (ITU // CS-03)
 * 2. xr-hackathon -> 21-point ASL hand-skeleton wireframe (ASL · ENSEMBLE)
 * 3. coderush-26  -> Kinetic code-diff & live terminal telemetry (COMPETITIVE // 2026)
 */

interface HologramGraphicProps {
  milestoneId: string;
}

/** 21 anatomically ordered ASL / MediaPipe hand landmarks in 220x124 SVG space */
const HAND_POINTS: Array<[number, number]> = [
  [110, 108], // 0: wrist
  [88, 96], // 1: thumb CMC
  [73, 82], // 2: thumb MCP
  [61, 66], // 3: thumb IP
  [52, 51], // 4: thumb TIP
  [90, 68], // 5: index MCP
  [84, 48], // 6: index PIP
  [81, 32], // 7: index DIP
  [79, 18], // 8: index TIP
  [107, 64], // 9: middle MCP
  [107, 42], // 10: middle PIP
  [107, 25], // 11: middle DIP
  [107, 11], // 12: middle TIP
  [124, 67], // 13: ring MCP
  [129, 47], // 14: ring PIP
  [132, 31], // 15: ring DIP
  [134, 18], // 16: ring TIP
  [139, 75], // 17: pinky MCP
  [148, 59], // 18: pinky PIP
  [154, 46], // 19: pinky DIP
  [159, 34], // 20: pinky TIP
];

const HAND_BONES: Array<[number, number]> = [
  // Thumb
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  // Index
  [0, 5],
  [5, 6],
  [6, 7],
  [7, 8],
  // Middle
  [9, 10],
  [10, 11],
  [11, 12],
  // Ring
  [13, 14],
  [14, 15],
  [15, 16],
  // Pinky
  [0, 17],
  [17, 18],
  [18, 19],
  [19, 20],
  // Palm metacarpal arch
  [5, 9],
  [9, 13],
  [13, 17],
];

const HAND_TIPS = new Set([4, 8, 12, 16, 20]);

export function MilestoneHologramGraphic({
  milestoneId,
}: HologramGraphicProps) {
  if (milestoneId === 'xr-hackathon') {
    return (
      <div className="relative flex h-full w-full flex-col justify-between">
        <div className="flex items-center justify-between font-mono-tabular text-[9px] tracking-[0.14em] uppercase">
          <span className="inline-flex items-center gap-1.5 text-[#FF4D1C] font-semibold">
            <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D1C] animate-pulse" />
            ASL · ENSEMBLE
          </span>
          <span className="text-[#8E96AA]">21 LANDMARKS</span>
        </div>

        <svg
          viewBox="0 0 220 124"
          className="h-[104px] w-full overflow-visible"
          aria-hidden="true"
        >
          {/* Subtle calibration reticle */}
          <line
            x1="20"
            y1="62"
            x2="200"
            y2="62"
            stroke="rgba(244,242,236,0.08)"
            strokeDasharray="3 4"
          />
          <line
            x1="110"
            y1="6"
            x2="110"
            y2="118"
            stroke="rgba(244,242,236,0.08)"
            strokeDasharray="3 4"
          />

          {/* Articulated 21-point hand skeleton */}
          <g className="animate-holo-hand">
            {/* Palm wireframe polygon tint */}
            <polygon
              points="110,108 90,68 107,64 124,67 139,75"
              fill="rgba(255, 77, 28, 0.08)"
              stroke="rgba(255, 77, 28, 0.25)"
              strokeWidth="0.9"
            />

            {/* Bone segments */}
            {HAND_BONES.map(([a, b], i) => {
              const [x1, y1] = HAND_POINTS[a];
              const [x2, y2] = HAND_POINTS[b];
              return (
                <line
                  key={i}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="rgba(244, 242, 236, 0.62)"
                  strokeWidth="1.35"
                  strokeLinecap="round"
                />
              );
            })}

            {/* 21 glowing Ember joints */}
            {HAND_POINTS.map(([x, y], idx) => {
              const isTip = HAND_TIPS.has(idx);
              return (
                <g key={idx}>
                  {isTip && (
                    <circle
                      cx={x}
                      cy={y}
                      r="5.5"
                      fill="rgba(255, 77, 28, 0.28)"
                      className="animate-holo-pulse"
                      style={{ animationDelay: `${idx * 65}ms` }}
                    />
                  )}
                  <circle
                    cx={x}
                    cy={y}
                    r={isTip ? 2.8 : idx === 0 ? 3.1 : 2.1}
                    fill={isTip || idx === 0 ? '#FF4D1C' : '#F4F2EC'}
                    stroke="#0B0E15"
                    strokeWidth="0.8"
                  />
                </g>
              );
            })}
          </g>
        </svg>

        <div className="flex items-center justify-between border-t border-[#F4F2EC]/10 pt-1.5 font-mono-tabular text-[8.5px] tracking-[0.12em] uppercase text-[#8E96AA]">
          <span>EFFNETV2-S + MOBILENETV2</span>
          <span className="text-[#F4F2EC]">1ST PLACE</span>
        </div>
      </div>
    );
  }

  if (milestoneId === 'coderush-26') {
    const diffLines = [
      { sign: '+', text: 'fn route_graph(g: &Dag)', tone: 'text-[#FF4D1C]' },
      { sign: '-', text: '  scan_linear(nodes);', tone: 'text-[#737B8E]' },
      { sign: '+', text: '  topo_heap(nodes, k);', tone: 'text-[#F4F2EC]' },
      { sign: '+', text: 'assert!(ms < 12.0);', tone: 'text-[#38BDF8]' },
      { sign: '✓', text: '48/48 CASES · PASSED', tone: 'text-[#FF4D1C]' },
      { sign: '+', text: 'fn route_graph(g: &Dag)', tone: 'text-[#FF4D1C]' },
      { sign: '-', text: '  scan_linear(nodes);', tone: 'text-[#737B8E]' },
      { sign: '+', text: '  topo_heap(nodes, k);', tone: 'text-[#F4F2EC]' },
    ];

    return (
      <div className="relative flex h-full w-full flex-col justify-between">
        <div className="flex items-center justify-between font-mono-tabular text-[9px] tracking-[0.14em] uppercase">
          <span className="inline-flex items-center gap-1.5 text-[#FF4D1C] font-semibold">
            <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D1C] animate-pulse" />
            COMPETITIVE // 2026
          </span>
          <span className="text-[#8E96AA]">BUILD LIVE</span>
        </div>

        {/* Scrolling Kinetic Code-Diff Terminal */}
        <div className="relative h-[96px] overflow-hidden rounded-lg border border-[#F4F2EC]/10 bg-[#07090F] px-2.5 py-2 font-mono-tabular text-[9.5px] leading-[1.75]">
          <div className="animate-holo-code space-y-0.5">
            {diffLines.map((line, i) => (
              <div key={i} className="flex items-center gap-2 whitespace-nowrap">
                <span className={`w-2.5 shrink-0 font-semibold ${line.tone}`}>
                  {line.sign}
                </span>
                <span className={line.tone}>{line.text}</span>
              </div>
            ))}
          </div>
          {/* Soft top/bottom terminal fade masks */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-3 bg-gradient-to-b from-[#07090F] to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-4 bg-gradient-to-t from-[#07090F] to-transparent"
          />
        </div>

        <div className="flex items-center justify-between border-t border-[#F4F2EC]/10 pt-1.5 font-mono-tabular text-[8.5px] tracking-[0.12em] uppercase text-[#8E96AA]">
          <span>SYSTEMS PROTOTYPING</span>
          <span className="inline-flex items-center gap-1 text-[#F4F2EC]">
            <span>OK</span>
            <span className="inline-block h-2 w-1.5 bg-[#FF4D1C] animate-pulse" />
          </span>
        </div>
      </div>
    );
  }

  // Default: itu-bscs (Isometric 4-node systems wireframe graph)
  return (
    <div className="relative flex h-full w-full flex-col justify-between">
      <div className="flex items-center justify-between font-mono-tabular text-[9px] tracking-[0.14em] uppercase">
        <span className="inline-flex items-center gap-1.5 text-[#FF4D1C] font-semibold">
          <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D1C] animate-pulse" />
          ITU // CS-03
        </span>
        <span className="text-[#8E96AA]">SYSTEMS GRAPH</span>
      </div>

      <svg
        viewBox="0 0 220 116"
        className="h-[100px] w-full overflow-visible"
        aria-hidden="true"
      >
        {/* Isometric base drafting diamond */}
        <polygon
          points="110,14 192,58 110,102 28,58"
          fill="rgba(244,242,236,0.03)"
          stroke="rgba(244,242,236,0.14)"
          strokeWidth="1"
        />

        {/* Animated dashed signal interconnects between 4 systems nodes */}
        <g
          stroke="#FF4D1C"
          strokeWidth="1.35"
          strokeDasharray="4 4"
          className="animate-holo-dash"
        >
          <line x1="110" y1="26" x2="164" y2="58" />
          <line x1="164" y1="58" x2="110" y2="90" />
          <line x1="110" y1="90" x2="56" y2="58" />
          <line x1="56" y1="58" x2="110" y2="26" />
        </g>
        <line
          x1="56"
          y1="58"
          x2="164"
          y2="58"
          stroke="rgba(244,242,236,0.22)"
          strokeWidth="1"
          strokeDasharray="2 3"
        />
        <line
          x1="110"
          y1="26"
          x2="110"
          y2="90"
          stroke="rgba(244,242,236,0.22)"
          strokeWidth="1"
          strokeDasharray="2 3"
        />

        {/* 4 Isometric Wireframe Nodes */}
        {[
          { cx: 110, cy: 26, label: 'OS', delay: '0ms' },
          { cx: 164, cy: 58, label: 'NET', delay: '320ms' },
          { cx: 110, cy: 90, label: 'CV', delay: '640ms' },
          { cx: 56, cy: 58, label: 'ARCH', delay: '960ms' },
        ].map((node) => (
          <g key={node.label}>
            <polygon
              points={`${node.cx},${node.cy - 11} ${node.cx + 15},${node.cy} ${node.cx},${node.cy + 11} ${node.cx - 15},${node.cy}`}
              fill="#111622"
              stroke="rgba(244,242,236,0.5)"
              strokeWidth="1.1"
            />
            <circle
              cx={node.cx}
              cy={node.cy}
              r="5.5"
              fill="rgba(255,77,28,0.28)"
              className="animate-holo-pulse"
              style={{ animationDelay: node.delay }}
            />
            <circle cx={node.cx} cy={node.cy} r="2.6" fill="#FF4D1C" />
            <text
              x={node.cx}
              y={node.cy - 15}
              textAnchor="middle"
              fill="#C7CDD9"
              fontSize="7.5"
              fontFamily="ui-monospace, SFMono-Regular, monospace"
              letterSpacing="0.1em"
            >
              {node.label}
            </text>
          </g>
        ))}
      </svg>

      <div className="flex items-center justify-between border-t border-[#F4F2EC]/10 pt-1.5 font-mono-tabular text-[8.5px] tracking-[0.12em] uppercase text-[#8E96AA]">
        <span>BS COMPUTER SCIENCE</span>
        <span className="text-[#F4F2EC]">LAHORE</span>
      </div>
    </div>
  );
}

/** Compact inline SVG icon badge for mobile (<768px) & coarse-pointer cards */
export function MilestoneMobileBadge({ milestoneId }: HologramGraphicProps) {
  if (milestoneId === 'xr-hackathon') {
    return (
      <svg
        viewBox="0 0 24 24"
        className="h-4 w-4 text-[#FF4D1C]"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M12 20V11M9 13V6M12 11V4M15 12V6M17.5 14V9.5M7 15.5L5.5 12"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <circle cx="9" cy="6" r="1.3" fill="currentColor" />
        <circle cx="12" cy="4" r="1.3" fill="currentColor" />
        <circle cx="15" cy="6" r="1.3" fill="currentColor" />
        <circle cx="17.5" cy="9.5" r="1.3" fill="currentColor" />
        <circle cx="5.5" cy="12" r="1.3" fill="currentColor" />
      </svg>
    );
  }

  if (milestoneId === 'coderush-26') {
    return (
      <svg
        viewBox="0 0 24 24"
        className="h-4 w-4 text-[#FF4D1C]"
        fill="none"
        aria-hidden="true"
      >
        <rect
          x="3"
          y="4.5"
          width="18"
          height="15"
          rx="2.5"
          stroke="currentColor"
          strokeWidth="1.4"
        />
        <path
          d="M7 10l2.5 2-2.5 2M12.5 14h4.5"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4 text-[#FF4D1C]"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M12 4L19 8.5L12 13L5 8.5L12 4Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M5 13L12 17.5L19 13"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="8.5" r="1.5" fill="currentColor" />
    </svg>
  );
}
