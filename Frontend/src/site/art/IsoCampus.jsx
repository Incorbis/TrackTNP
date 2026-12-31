import { motion as Motion } from "motion/react";
import { box, onTop } from "./iso";

const T = 150;
const GAP = 26;
const TONES = {
  pale: ["#ffffff", "#d3dcff", "#b9c7ff", "#101828"],
  mid: ["#a9baff", "#6f88ff", "#5a74ff", "#101828"],
  deep: ["#5f78ff", "#3450fa", "#1d41f5", "#ffffff"],
  warm: ["#ffc65c", "#f59f0a", "#d98800", "#101828"],
};
// Ten modules, laid out on a 4 x 3 campus plan
const BLOCKS = [
  { id: "students", label: ["Student", "records"], c: 0, r: 0, h: 120, tone: "deep" },
  { id: "academics", label: ["Academics"], c: 1, r: 0, h: 112, tone: "mid" },
  { id: "drives", label: ["Drives"], c: 2, r: 0, h: 150, tone: "deep" },
  { id: "applications", label: ["Applied"], c: 3, r: 0, h: 70, tone: "pale" },
  { id: "placement", label: ["Placement", "ops"], c: 0, r: 1, h: 56, tone: "pale" },
  { id: "results", label: ["Results"], c: 1, r: 1, h: 66, tone: "deep" },
  { id: "offers", label: ["Offers"], c: 2, r: 1, h: 50, tone: "warm" },
  { id: "calendar", label: ["Calendar"], c: 3, r: 1, h: 36, tone: "mid" },
  { id: "notices", label: ["Notices"], c: 1, r: 2, h: 30, tone: "pale" },
  { id: "admin", label: ["Admin"], c: 2, r: 2, h: 20, tone: "mid" },
];

/** Platform page opening: every module as a building. Each one jumps to its section. */
export default function IsoCampus() {
  const unit = T + GAP;
  return (
    <svg className="campus" viewBox="-480 -165 1110 720" role="group" aria-label="Map of platform modules">
      {BLOCKS.map((b, i) => {
        const [top, left, right, ink] = TONES[b.tone];
        const f = box(b.c * unit, b.r * unit, 0, T, T, b.h);
        return (
          <Motion.a
            key={b.id} href={`#${b.id}`} aria-label={`Go to ${b.label.join(" ")}`}
            initial={{ y: 90, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
            transition={{ type: "spring", stiffness: 90, damping: 14, delay: 0.2 + i * 0.06 }}
          >
            <g className="campus__block">
              <polygon points={f.left} fill={left} />
              <polygon points={f.right} fill={right} />
              <polygon points={f.top} fill={top} />
              {b.label.map((l, n) => (
                <text key={l} transform={onTop(b.c * unit, b.r * unit, b.h)} x="12" y={34 + n * 28} fontSize="29" fontWeight="700" fill={ink}>
                  {l}
                </text>
              ))}
            </g>
          </Motion.a>
        );
      })}
    </svg>
  );
}
