import type { CalibrationPoint } from "../api/types";

interface Props {
  points: CalibrationPoint[];
}

/**
 * Calibration plot: each resolved belief is a dot at (confidence, outcome).
 * The diagonal y = x is perfect calibration. A point above the line means you
 * were under-confident; below means over-confident.
 */
export function CalibrationChart({ points }: Props) {
  const W = 320;
  const H = 260;
  const pad = 36;
  const plotW = W - pad * 2;
  const plotH = H - pad * 2;

  const x = (c: number) => pad + c * plotW;
  const y = (o: number) => pad + plotH - o * plotH;

  // Gridlines + labels at 0, .25, .5, .75, 1.
  const ticks = [0, 0.25, 0.5, 0.75, 1];

  return (
    <svg width={W} height={H} role="img" aria-label="Calibration chart">
      {/* axes */}
      <line x1={pad} y1={pad} x2={pad} y2={pad + plotH} stroke="#6b6f76" strokeWidth={1} />
      <line x1={pad} y1={pad + plotH} x2={pad + plotW} y2={pad + plotH} stroke="#6b6f76" strokeWidth={1} />

      {/* diagonal y = x (perfect calibration) */}
      <line
        x1={x(0)}
        y1={y(0)}
        x2={x(1)}
        y2={y(1)}
        stroke="#7f8593"
        strokeDasharray="4 4"
        strokeWidth={1.5}
      />

      {/* grid + tick labels */}
      {ticks.map((t) => (
        <g key={`x${t}`}>
          <line x1={x(t)} y1={pad + plotH} x2={x(t)} y2={pad + plotH + 4} stroke="#6b6f76" />
          <text x={x(t)} y={pad + plotH + 16} fontSize={9} fill="#a9aeb8" textAnchor="middle">
            {Math.round(t * 100)}%
          </text>
        </g>
      ))}
      {ticks.map((t) => (
        <g key={`y${t}`}>
          <line x1={pad - 4} y1={y(t)} x2={pad} y2={y(t)} stroke="#6b6f76" />
          <text x={pad - 7} y={y(t) + 3} fontSize={9} fill="#a9aeb8" textAnchor="end">
            {Math.round(t * 100)}
          </text>
        </g>
      ))}

      {/* dots: outcome 1 at top, 0 at bottom */}
      {points.map((p, i) => (
        <circle
          key={i}
          cx={x(p.confidence)}
          cy={y(p.outcome ? 1 : 0)}
          r={5}
          fill={p.outcome ? "#3bdf6f" : "#e63946"}
          fillOpacity={0.75}
          stroke="#0a0a0a"
          strokeWidth={0.5}
        />
      ))}

      <text x={pad + plotW / 2} y={H - 4} fontSize={9} fill="#a9aeb8" textAnchor="middle">
        confidence at resolution
      </text>
    </svg>
  );
}