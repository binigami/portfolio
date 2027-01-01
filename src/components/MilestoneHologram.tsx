'use client';

/*
 * Bespoke animated micro-SVG telemetry visuals for Section 02 / ABOUT:
 * 1. itu-bscs       -> Isometric 4-node systems matrix (ITU // CS-CORE)
 * 2. xr-hackathon   -> 21-point ASL hand-skeleton wireframe (ASL // FLUTTER + ENSEMBLE)
 * 3. jugaad-os-lead -> Jugaad OS desktop-to-Android encrypted continuity schematic (JUGAAD OS // CONTINUITY)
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

export function MilestoneHologramGraphic({
  milestoneId,
}: HologramGraphicProps) {
  if (milestoneId === 'xr-hackathon') {
    return (
      <div className="relative flex h-full w-full flex-col justify-between">
        <div className="flex items-center justify-between font-mono-tabular text-[9.5px] tracking-[0.15em] uppercase">
          <span className="inline-flex items-center gap-1.5 text-[#10B981] font-semibold">
            <span className="h-1.5 w-1.5 rounded-full bg-[#10B981] animate-pulse" />
            ASL // ON-DEVICE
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
              fill="rgba(16, 185, 129, 0.12)"
              stroke="rgba(16, 185, 129, 0.42)"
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
                      fill="rgba(16, 185, 129, 0.28)"
                      className="animate-holo-pulse"
                      style={{ animationDelay: `${idx * 60}ms` }}
                    />
                  )}
                  <circle
                    cx={x}
                    cy={y}
                    r={isTip ? 3.1 : idx === 0 ? 3.3 : 2.2}
                    fill={isTip || idx === 0 ? '#10B981' : '#F4F2EC'}
                    stroke="#0A0D14"
                    strokeWidth="0.9"
                  />
                </g>
              );
            })}
          </g>
        </svg>

        <div className="flex items-center justify-between border-t border-[#F4F2EC]/10 pt-2 font-mono-tabular text-[9px] tracking-[0.13em] uppercase text-[#8E96AA]">
          <span>EFFNETV2-S · FLUTTER</span>
          <span className="text-[#F4F2EC]">1ST PLACE</span>
        </div>
      </div>
    );
  }

  if (milestoneId === 'jugaad-os-lead') {
    return (
      <div className="relative flex h-full w-full flex-col justify-between">
        <div className="flex items-center justify-between font-mono-tabular text-[9.5px] tracking-[0.15em] uppercase">
          <span className="inline-flex items-center gap-1.5 text-[#FF4D1C] font-semibold">
            <span className="h-1.5 w-1.5 rounded-full bg-[#FF4D1C] animate-pulse" />
            JUGAAD OS // LINK
          </span>
          <span className="text-[#8E96AA]">AES-256-GCM</span>
        </div>

        <svg
          viewBox="0 0 260 132"
          className="h-[120px] w-full overflow-visible"
          aria-hidden="true"
        >
          {/* Subtle telemetry floor baseline */}
          <line
            x1="16"
            y1="112"
            x2="244"
            y2="112"
            stroke="rgba(244,242,236,0.1)"
            strokeDasharray="2 4"
          />

          {/* LEFT: Windows 11 Desktop Shell with Top-Edge Pill & Segmented Taskbar */}
          <g>
            <rect
              x="16"
              y="26"
              width="98"
              height="68"
              rx="6"
              fill="#111622"
              stroke="rgba(244,242,236,0.42)"
              strokeWidth="1.2"
            />
            {/* Living Top-Edge Pill HUD */}
            <rect
              x="47"
              y="30"
              width="36"
              height="6"
              rx="3"
              fill="#FF4D1C"
            />
            {/* Modular desktop surface cards */}
            <rect
              x="24"
              y="43"
              width="40"
              height="32"
              rx="3"
              fill="rgba(244,242,236,0.05)"
              stroke="rgba(244,242,236,0.16)"
              strokeWidth="0.8"
            />
            <rect
              x="68"
              y="43"
              width="38"
              height="15"
              rx="3"
              fill="rgba(255,77,28,0.14)"
              stroke="rgba(255,77,28,0.52)"
              strokeWidth="0.8"
            />
            <rect
              x="68"
              y="61"
              width="38"
              height="14"
              rx="3"
              fill="rgba(244,242,236,0.04)"
              stroke="rgba(244,242,236,0.14)"
              strokeWidth="0.8"
            />
            {/* Segmented Floating Glass Taskbar */}
            <rect
              x="36"
              y="84"
              width="58"
              height="5"
              rx="2.5"
              fill="rgba(244,242,236,0.2)"
            />
            <rect
              x="59"
              y="85.2"
              width="12"
              height="2.6"
              rx="1.3"
              fill="#FF4D1C"
            />
            {/* Stand */}
            <line
              x1="54"
              y1="94"
              x2="76"
              y2="94"
              stroke="rgba(244,242,236,0.38)"
              strokeWidth="2"
            />
            <line
              x1="44"
              y1="100"
              x2="86"
              y2="100"
              stroke="rgba(244,242,236,0.26)"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <text
              x="65"
              y="18"
              textAnchor="middle"
              fill="#CFD5E2"
              fontSize="7.5"
              fontFamily="ui-monospace, SFMono-Regular, monospace"
              letterSpacing="0.12em"
            >
              WIN32 SHELL
            </text>
          </g>

          {/* CENTER: 3 Encrypted PC <-> Android Failover Transport Arcs */}
          <g fill="none" strokeLinecap="round">
            {/* Tier 1: Wi-Fi LAN */}
            <path
              d="M 114 44 Q 154 18 194 42"
              stroke="#FF4D1C"
              strokeWidth="1.5"
              strokeDasharray="4 4"
              className="animate-holo-dash"
            />
            {/* Tier 2: BT RFCOMM */}
            <path
              d="M 114 60 Q 154 58 194 60"
              stroke="#38BDF8"
              strokeWidth="1.25"
              strokeDasharray="3 4"
              className="animate-holo-dash"
            />
            {/* Tier 3: USB ADB */}
            <path
              d="M 114 76 Q 154 98 194 78"
              stroke="rgba(244,242,236,0.45)"
              strokeWidth="1.15"
              strokeDasharray="3 5"
              className="animate-holo-dash"
            />
          </g>

          {/* Center Encryption Node */}
          <g>
            <circle
              cx="154"
              cy="60"
              r="14"
              fill="#0A0D14"
              stroke="rgba(255,77,28,0.68)"
              strokeWidth="1.1"
            />
            <circle
              cx="154"
              cy="60"
              r="18"
              fill="rgba(255,77,28,0.12)"
              className="animate-holo-pulse"
            />
            <text
              x="154"
              y="62.5"
              textAnchor="middle"
              fill="#F4F2EC"
              fontSize="6.8"
              fontFamily="ui-monospace, SFMono-Regular, monospace"
              fontWeight="700"
              letterSpacing="0.06em"
            >
              GCM
            </text>
          </g>

          {/* RIGHT: Paired Android Continuity Node */}
          <g>
            <rect
              x="194"
              y="26"
              width="48"
              height="74"
              rx="8"
              fill="#111622"
              stroke="rgba(244,242,236,0.45)"
              strokeWidth="1.2"
            />
            <rect
              x="210"
              y="30"
              width="16"
              height="3.5"
              rx="1.75"
              fill="#FF4D1C"
            />
            <rect
              x="201"
              y="40"
              width="34"
              height="20"
              rx="3"
              fill="rgba(255,77,28,0.14)"
              stroke="rgba(255,77,28,0.48)"
              strokeWidth="0.8"
            />
            <line
              x1="206"
              y1="48"
              x2="226"
              y2="48"
              stroke="#F4F2EC"
              strokeOpacity="0.65"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <line
              x1="206"
              y1="54"
              x2="219"
              y2="54"
              stroke="#FF4D1C"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <rect
              x="201"
              y="66"
              width="15"
              height="16"
              rx="2.5"
              fill="rgba(244,242,236,0.06)"
              stroke="rgba(244,242,236,0.16)"
              strokeWidth="0.8"
            />
            <rect
              x="220"
              y="66"
              width="15"
              height="16"
              rx="2.5"
              fill="rgba(244,242,236,0.06)"
              stroke="rgba(244,242,236,0.16)"
              strokeWidth="0.8"
            />
            <rect
              x="210"
              y="91"
              width="16"
              height="2.5"
              rx="1.25"
              fill="rgba(244,242,236,0.34)"
            />
            <text
              x="218"
              y="18"
              textAnchor="middle"
              fill="#CFD5E2"
              fontSize="7.5"
              fontFamily="ui-monospace, SFMono-Regular, monospace"
              letterSpacing="0.12em"
            >
              ANDROID
            </text>
          </g>
        </svg>

        <div className="flex items-center justify-between border-t border-[#F4F2EC]/10 pt-2 font-mono-tabular text-[9px] tracking-[0.13em] uppercase text-[#8E96AA]">
          <span>LAN · RFCOMM · USB ADB</span>
          <span className="text-[#F4F2EC]">RUST / TAURI</span>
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
        className="h-4 w-4 text-[#10B981]"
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

  if (milestoneId === 'jugaad-os-lead') {
    return (
      <svg
        viewBox="0 0 24 24"
        className="h-4 w-4 text-[#FF4D1C]"
        fill="none"
        aria-hidden="true"
      >
        <rect
          x="2.5"
          y="5.5"
          width="11"
          height="9"
          rx="1.5"
          stroke="currentColor"
          strokeWidth="1.4"
        />
        <rect
          x="16.5"
          y="6.5"
          width="5"
          height="11"
          rx="1.2"
          stroke="currentColor"
          strokeWidth="1.4"
        />
        <path
          d="M13.5 10h3"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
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
