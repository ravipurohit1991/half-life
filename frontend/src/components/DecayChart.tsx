import type { DecayPoint } from "../api/types";

interface Props {
  points: DecayPoint[];
}

/**
 * Decay proxy: average current confidence of open beliefs, bucketed by age.
 * Shows how confidence drifts (or holds) as beliefs get older and unattended.
 */
export function DecayChart({ points }: Props) {
  const W = 320;
  const H = 260;
  const pad = 36;
  const plotW = W - pad * 2;
  const plotH = H - pad * 2;

  const x = (i: number) => pad + (points.length <= 1 ? plotW / 2 : (i / (points.length - 1)) * plotW);
  const y = (c: number) => pad + plotH - c * plotH;

  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const linePath = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${x(i)} ${y(p.confidence)}`)
    .join(" ");

  return (
    <svg width={W} height={H} role="img" aria-label="Confidence decay by age">
      <line x1={pad} y1={pad} x2={pad} y2={pad + plotH} stroke="#6b6f76" strokeWidth={1} />
      <line x1={pad} y1={pad + plotH} x2={pad + plotW} y2={pad + plotH} stroke="#6b6f76" strokeWidth={1} />

      {ticks.map((t) => (
        <g key={t}>
          <line x1={pad - 4} y1={y(t)} x2={pad} y2={y(t)} stroke="#6b6f76" />
          <text x={pad - 7} y={y(t) + 3} fontSize={9} fill="#a9aeb8" textAnchor="end">
            {Math.round(t * 100)}%
          </text>
        </g>
      ))}

      {points.length > 1 && (
        <path d={linePath} fill="none" stroke="#62a8ff" strokeWidth={2} />
      )}

      {points.map((p, i) => (
        <g key={p.label}>
          <circle cx={x(i)} cy={y(p.confidence)} r={4} fill="#62a8ff" />
          <text x={x(i)} y={pad + plotH + 14} fontSize={8} fill="#a9aeb8" textAnchor="middle">
            {p.label}
          </text>
          <text x={x(i)} y={y(p.confidence) - 8} fontSize={9} fill="#cfd2d6" textAnchor="middle">
            {Math.round(p.confidence * 100)}%
          </text>
        </g>
      ))}

      <text x={pad + plotW / 2} y={H - 4} fontSize={9} fill="#a9aeb8" textAnchor="middle">
        age of open beliefs
      </text>
    </svg>
  );
}