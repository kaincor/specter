// Specter's mark: a head in profile, solid where it faces you and breaking into
// dither pixels behind. Drawn on a 9-row grid and slanted 10°, in whites and greys only.

// Pixels behind the head, left to right, top to bottom: 3 white, 2 light grey, 1 grey
const PIXELS = [
  "0001023",
  "0000230",
  "1002333",
  "0012030",
  "0100233",
  "0001303",
  "0010230",
  "1002033",
  "0001233",
];

const SHADES: Record<string, string> = {
  "3": "#f5f5f5",
  "2": "#bdbdbd",
  "1": "#7a7a7a",
};

// Head outline with the eye and two notches cut out (even-odd fill)
const HEAD =
  "M7 0H9A2 2 0 0 1 11 2V6.2H10V8.4Q10 9 9.4 9H7Z" +
  "M9.2 3.6h0.9v0.9h-0.9Z" + // eye
  "M7 1h1v1h-1Z" +
  "M7 4h1v1h-1Z";

const VIEW_W = 12.8;
const VIEW_H = 9;

export function Mark({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={(size * VIEW_W) / VIEW_H}
      height={size}
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      aria-hidden
      shapeRendering="crispEdges"
    >
      <g transform="translate(1.8 0) skewX(-10)">
        {PIXELS.flatMap((row, y) =>
          [...row].map((v, x) =>
            v === "0" ? null : <rect key={`${x}-${y}`} x={x} y={y} width="1.02" height="1.02" fill={SHADES[v]} />,
          ),
        )}
        <path d={HEAD} fill="#f5f5f5" fillRule="evenodd" />
      </g>
    </svg>
  );
}
