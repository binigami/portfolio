'use client';

/*
 * Bespoke animated micro-SVG telemetry visuals for Section 02 / ABOUT:
 * 1. itu-bscs     -> Isometric 4-node systems matrix (ITU // CS-CORE)
 * 2. xr-hackathon -> 21-point ASL hand-skeleton wireframe (ASL // ENSEMBLE)
 * 3. coderush-26  -> Kinetic code-diff & live benchmark waveform visualizer (COMP // 2026)
 */

interface HologramGraphicProps {
  milestoneId: string;
}

/** 21 anatomically ordered ASL / MediaPipe hand landmarks in 260x140 SVG space */
const HAND_POINTS: Array<[number, number]> = [
  [130, 122], // 0: wrist
  [105, 108], // 1: thumb CMC
  [88, 92], // 2: thumb MCP
  [75, 75], // 3: thumb IP
  [65, 58], // 4: thumb TIP
  [108, 77], // 5: index MCP
  [101, 55], // 6: index PIP
  [97, 37], // 7: index DIP
  [95, 22], // 8: index TIP
  [127, 73], // 9: middle MCP
  [127, 48], // 10: middle PIP
  [127, 29], // 11: middle DIP
  [127, 13], // 12: middle TIP
  [146, 76], // 13: ring MCP
  [152, 54], // 14: ring PIP
  [155, 36], // 15: ring DIP
  [158, 21], // 16: ring TIP
  [163, 86], // 17: pinky MCP
  [174, 68], // 18: pinky PIP
  [181, 53], // 19: pinky DIP
  [187, 39], // 20: pinky TIP
];

const HAND_BONES: Array<[number, number]> = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [0, 5],
  [5, 6],
  [6, 7],
  [7, 8],
  [9, 10],
  [10, 11],
  [11, 12],
  [13, 14],
  [14, 15],
  [15, 16],
  [0, 17],
  [17, 18],
  [18, 19],
  [19, 20],
  [5, 9],
  [9, 13],
  [13, 17],
];

const HAND_TIPS = new Set([4, 8, 12, 16, 20]);

const WAVEFORM_BARS = [24, 48, 36, 72, 58, 92, 64, 82, 42, 68, 86, 52, 34, 60];

export function MilestoneHologramGraphic({
  milestoneId,
}: HologramGraphicProps) {
  if (milestoneId === 'xr-hackathon') {
    return (
      <div className="relative flex h-full w-full flex-col justify-between">
        <div className="flex items-center justify-between font-mono-tabular text-[9.5px] tracking-[0.15em] uppercase">
          <span className="inline-flex items-center gap-1.5 text-[#FF4D1C] font-semibold">
            <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D1C] animate-pulse" />
            ASL // ENSEMBLE
          </span>
          <span className="text-[#8E96AA]">21 LANDMARKS</span>
        </div>

        <svg
          viewBox="0 0 260 140"
          className="h-[126px] w-full overflow-visible"
          aria-hidden="true"
        >
          {/* Calibration axis hairlines */}
          <line
            x1="24"
            y1="70"
            x2="236"
            y2="70"
            stroke="rgba(244,242,236,0.08)"
            strokeDasharray="3 4"
          />
          <line
            x1="130"
            y1="8"
            x2="130"
            y2="132"
            stroke="rgba(244,242,236,0.08)"
            strokeDasharray="3 4"
          />

          <g className="animate-holo-hand">
            {/* Palm wireframe polygon */}
            <polygon
              points="130,122 108,77 127,73 146,76 163,86"
              fill="rgba(255, 77, 28, 0.1)"
              stroke="rgba(255, 77, 28, 0.32)"
              strokeWidth="1"
            />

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
                  stroke="rgba(244, 242, 236, 0.68)"
                  strokeWidth="1.45"
                  strokeLinecap="round"
                />
              );
            })}

            {HAND_POINTS.map(([x, y], idx) => {
              const isTip = HAND_TIPS.has(idx);
              return (
                <g key={idx}>
                  {isTip && (
                    <circle
                      cx={x}
                      cy={y}
                      r="6.2"
                      fill="rgba(255, 77, 28, 0.28)"
                      className="animate-holo-pulse"
                      style={{ animationDelay: `${idx * 60}ms` }}
                    />
                  )}
                  <circle
                    cx={x}
                    cy={y}
                    r={isTip ? 3.1 : idx === 0 ? 3.3 : 2.2}
                    fill={isTip || idx === 0 ? '#FF4D1C' : '#F4F2EC'}
                    stroke="#0A0D14"
                    strokeWidth="0.9"
                  />
                </g>
              );
            })}
          </g>
        </svg>

        <div className="flex items-center justify-between border-t border-[#F4F2EC]/10 pt-2 font-mono-tabular text-[9px] tracking-[0.13em] uppercase text-[#8E96AA]">
          <span>EFFNETV2-S + MOBILENETV2</span>
          <span className="text-[#F4F2EC]">1ST PLACE</span>
        </div>
      </div>
    );
  }

  if (milestoneId === 'coderush-26') {
    const diffLines = [
      { sign: '+', text: 'fn solve_dag(g: &Graph)', tone: 'text-[#FF4D1C]' },
      { sign: '-', text: '  scan_naive(nodes);', tone: 'text-[#737B8E]' },
      { sign: '+', text: '  topo_heap(nodes, k);', tone: 'text-[#F4F2EC]' },
      { sign: '+', text: 'assert!(p99_ms < 8.0);', tone: 'text-[#38BDF8]' },
      { sign: '✓', text: '48/48 SUITE · PASS', tone: 'text-[#FF4D1C]' },
      { sign: '+', text: 'fn solve_dag(g: &Graph)', tone: 'text-[#FF4D1C]' },
      { sign: '-', text: '  scan_naive(nodes);', tone: 'text-[#737B8E]' },
      { sign: '+', text: '  topo_heap(nodes, k);', tone: 'text-[#F4F2EC]' },
    ];

    return (
      <div className="relative flex h-full w-full flex-col justify-between gap-2">
        <div className="flex items-center justify-between font-mono-tabular text-[9.5px] tracking-[0.15em] uppercase">
          <span className="inline-flex items-center gap-1.5 text-[#FF4D1C] font-semibold">
            <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D1C] animate-pulse" />
            COMP // 2026
          </span>
          <span className="text-[#8E96AA]">BENCHMARK LIVE</span>
        </div>

        {/* Kinetic Code-Diff Terminal */}
        <div className="relative h-[78px] overflow-hidden rounded-lg border border-[#F4F2EC]/10 bg-[#07090F] px-2.5 py-1.5 font-mono-tabular text-[9.5px] leading-[1.68]">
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
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-2.5 bg-gradient-to-b from-[#07090F] to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-3.5 bg-gradient-to-t from-[#07090F] to-transparent"
          />
        </div>

        {/* Benchmark Waveform Visualizer */}
        <div
          aria-hidden="true"
          className="flex h-7 items-end justify-between gap-1 rounded-md border border-[#F4F2EC]/8 bg-[#07090F]/80 px-2 py-1"
        >
          {WAVEFORM_BARS.map((pct, i) => (
            <span
              key={i}
              className="flex-1 rounded-full animate-holo-pulse"
              style={{
                height: `${pct}%`,
                backgroundColor:
                  i === 5 || i === 10
                    ? '#FF4D1C'
                    : i % 3 === 0
                      ? 'rgba(56, 189, 248, 0.72)'
                      : 'rgba(244, 242, 236, 0.28)',
                animationDelay: `${i * 110}ms`,
              }}
            />
          ))}
        </div>

        <div className="flex items-center justify-between border-t border-[#F4F2EC]/10 pt-1.5 font-mono-tabular text-[9px] tracking-[0.13em] uppercase text-[#8E96AA]">
          <span>SYSTEMS PROTOTYPING</span>
          <span className="inline-flex items-center gap-1 text-[#F4F2EC]">
            <span>OK</span>
            <span className="inline-block h-2 w-1.5 bg-[#FF4D1C] animate-pulse" />
          </span>
        </div>
      </div>
    );
  }

  // Default: itu-bscs (Isometric systems-architecture node matrix)
  return (
    <div className="relative flex h-full w-full flex-col justify-between">
      <div className="flex items-center justify-between font-mono-tabular text-[9.5px] tracking-[0.15em] uppercase">
        <span className="inline-flex items-center gap-1.5 text-[#FF4D1C] font-semibold">
          <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D1C] animate-pulse" />
          ITU // CS-CORE
        </span>
        <span className="text-[#8E96AA]">NODE MATRIX</span>
      </div>

      <svg
        viewBox="0 0 260 132"
        className="h-[120px] w-full overflow-visible"
        aria-hidden="true"
      >
        {/* Outer isometric drafting plane */}
        <polygon
          points="130,14 226,66 130,118 34,66"
          fill="rgba(244,242,236,0.03)"
          stroke="rgba(244,242,236,0.14)"
          strokeWidth="1"
        />

        {/* Animated dashed Ember data links */}
        <g
          stroke="#FF4D1C"
          strokeWidth="1.45"
          strokeDasharray="4 4"
          className="animate-holo-dash"
        >
          <line x1="130" y1="30" x2="192" y2="66" />
          <line x1="192" y1="66" x2="130" y2="102" />
          <line x1="130" y1="102" x2="68" y2="66" />
          <line x1="68" y1="66" x2="130" y2="30" />
        </g>

        {/* Cross-plane telemetry axes */}
        <line
          x1="68"
          y1="66"
          x2="192"
          y2="66"
          stroke="rgba(244,242,236,0.22)"
          strokeWidth="1"
          strokeDasharray="2 3"
        />
        <line
          x1="130"
          y1="30"
          x2="130"
          y2="102"
          stroke="rgba(244,242,236,0.22)"
          strokeWidth="1"
          strokeDasharray="2 3"
        />

        {/* Center hub */}
        <circle
          cx="130"
          cy="66"
          r="9"
          fill="#0D111B"
          stroke="rgba(255,77,28,0.65)"
          strokeWidth="1.1"
        />
        <circle cx="130" cy="66" r="2.6" fill="#F4F2EC" />

        {/* 4 Isometric Wireframe System Nodes */}
        {[
          { cx: 130, cy: 30, label: 'OS', delay: '0ms' },
          { cx: 192, cy: 66, label: 'NET', delay: '320ms' },
          { cx: 130, cy: 102, label: 'CV', delay: '640ms' },
          { cx: 68, cy: 66, label: 'ARCH', delay: '960ms' },
        ].map((node) => (
          <g key={node.label}>
            <polygon
              points={`${node.cx},${node.cy - 12} ${node.cx + 17},${node.cy} ${node.cx},${node.cy + 12} ${node.cx - 17},${node.cy}`}
              fill="#111622"
              stroke="rgba(244,242,236,0.55)"
              strokeWidth="1.15"
            />
            <circle
              cx={node.cx}
              cy={node.cy}
              r="6"
              fill="rgba(255,77,28,0.28)"
              className="animate-holo-pulse"
              style={{ animationDelay: node.delay }}
            />
            <circle cx={node.cx} cy={node.cy} r="2.7" fill="#FF4D1C" />
            <text
              x={node.cx}
              y={node.cy - 16}
              textAnchor="middle"
              fill="#CFD5E2"
              fontSize="8"
              fontFamily="ui-monospace, SFMono-Regular, monospace"
              letterSpacing="0.12em"
            >
              {node.label}
            </text>
          </g>
        ))}
      </svg>

      <div className="flex items-center justify-between border-t border-[#F4F2EC]/10 pt-2 font-mono-tabular text-[9px] tracking-[0.13em] uppercase text-[#8E96AA]">
        <span>BS COMPUTER SCIENCE</span>
        <span className="text-[#F4F2EC]">ITU LAHORE</span>
      </div>
    </div>
  );
}

/** Compact inline SVG icon badge for mobile / touch cards */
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
