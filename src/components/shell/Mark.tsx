import { useId } from "react";

// Specter's mark: a small stack of dither pixels
const CELLS = [
  [1, 0], [2, 0],
  [0, 1], [1, 1], [2, 1], [3, 1],
  [0, 2], [2, 2], [3, 2],
  [1, 3], [3, 3],
];

export function Mark({ size = 18 }: { size?: number }) {
  const id = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff6a3d" />
          <stop offset="0.5" stopColor="#c04bff" />
          <stop offset="1" stopColor="#38d9ff" />
        </linearGradient>
      </defs>
      {CELLS.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x * 4.5 + 0.5} y={y * 4.5 + 0.5} width="3.5" height="3.5" rx="0.6" fill={`url(#${id})`} />
      ))}
    </svg>
  );
}
