import { useId } from "react";

// Specter's mark: a head in profile breaking into slanted pixels behind it.
// Drawn on a 512 × 396 canvas. The eye is cut out of the head and blinks now and then.

// The pixels behind the head
const CELLS = [
  "M150 43.5L157.5 0.5H200L192.5 43.5H150Z",
  "M236 43.5L243.5 0.5H286L278.5 43.5H236Z",
  "M279 43.5L286.5 0.5H329L321.5 43.5H279Z",
  "M142 87L149.5 44H192L184.5 87H142Z",
  "M271 87L278.5 44H321L313.5 87H271Z",
  "M99 87L106.5 44H149L141.5 87H99Z",
  "M314 87L321.5 44H364L356.5 87H314Z",
  "M134 131L141.5 88H184L176.5 131H134Z",
  "M177 131L184.5 88H227L219.5 131H177Z",
  "M220 131L227.5 88H270L262.5 131H220Z",
  "M263 131L270.5 88H313L305.5 131H263Z",
  "M48 131L55.5 88H98L90.5 131H48Z",
  "M126 175L133.5 132H176L168.5 175H126Z",
  "M255 175L262.5 132H305L297.5 175H255Z",
  "M83 175L90.5 132H133L125.5 175H83Z",
  "M298 175L305.5 132H348L340.5 175H298Z",
  "M110 263L117.5 220H160L152.5 263H110Z",
  "M196 263L203.5 220H246L238.5 263H196Z",
  "M282 263L289.5 220H332L324.5 263H282Z",
  "M102 307L109.5 264H152L144.5 307H102Z",
  "M188 307L195.5 264H238L230.5 307H188Z",
  "M231 307L238.5 264H281L273.5 307H231Z",
  "M137 351L144.5 308H187L179.5 351H137Z",
  "M8 351L15.5 308H58L50.5 351H8Z",
  "M266 351L273.5 308H316L308.5 351H266Z",
  "M309 351L316.5 308H359L351.5 351H309Z",
  "M172 395L179.5 352H222L214.5 395H172Z",
  "M215 395L222.5 352H265L257.5 395H215Z",
  "M118 219L125.5 176H168L160.5 219H118Z",
  "M161 219L168.5 176H211L203.5 219H161Z",
  "M204 219L211.5 176H254L246.5 219H204Z",
  "M247 219L254.5 176H297L289.5 219H247Z",
  "M75 219L82.5 176H125L117.5 219H75Z",
  "M32 219L39.5 176H82L74.5 219H32Z",
  "M290 219L297.5 176H340L332.5 219H290Z",
  "M333 219L340.5 176H383L375.5 219H333Z",
  "M376 219L383.5 176H426L418.5 219H376Z",
].join("");

const HEAD =
  "M300.5 395.5L372.5 0C372.5 0 395.509 2.47103 409.5 7C427.696 12.8902 437.799 17.893 453 29.5C472.056 44.0505 481.835 55.0267 492.5 76.5C500.72 93.0509 501.569 103.943 505.5 122C518.583 182.1 505.5 279.5 505.5 279.5H460.5L444.5 371C444.5 371 443.225 381.076 439.5 386C433.528 393.894 416 395.5 416 395.5H300.5Z";

// The eye opening, 419–469 × 176–219, is a parallelogram slanted like every pixel.
// It's drawn as a plain rectangle inside the same slant so a blink can squash it
// toward its bottom edge without changing the angle.
const SLANT = 7.5 / 43;
const EYE = { x: 419 + 219 * SLANT, y: 176, width: 42.5, height: 43 };

const VIEW_W = 512;
const VIEW_H = 396;

type MarkProps = {
  /** Height in pixels; width follows the logo's proportions */
  size?: number;
  /** Offsets the blink cycle so marks on the same screen don't blink in unison */
  blinkDelay?: number;
  className?: string;
};

export function Mark({ size = 18, blinkDelay = 0, className }: MarkProps) {
  const id = `specter-eye-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;

  return (
    <svg
      width={(size * VIEW_W) / VIEW_H}
      height={size}
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      fill="none"
      aria-hidden
      className={className}
    >
      <defs>
        <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width={VIEW_W} height={VIEW_H}>
          <rect width={VIEW_W} height={VIEW_H} fill="white" />
          <g transform={`matrix(1 0 ${-SLANT} 1 0 0)`}>
            <rect
              {...EYE}
              fill="black"
              className="specter-eye"
              style={{ animationDelay: `${blinkDelay}s` }}
            />
          </g>
        </mask>
      </defs>
      <g mask={`url(#${id})`} fill="currentColor">
        <path d={CELLS} stroke="currentColor" />
        <path d={HEAD} />
      </g>
    </svg>
  );
}
