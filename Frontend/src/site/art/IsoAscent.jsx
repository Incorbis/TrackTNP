import { motion as Motion } from "motion/react";
import logo from "../../assets/LightLogo.png";
import { box, onLeft, path, pt } from "./iso";

const W = 200;
const D = 150;
const R = 54;
const TX = W * 0.79; // the track runs beside the step labels
const STEPS = [
  { label: "Profile", top: "#ffffff", left: "#dbe2ff", right: "#c3cfff", text: "#1d41f5" },
  { label: "Eligible", top: "#eef1ff", left: "#b9c7ff", right: "#9fb2ff", text: "#101828" },
  { label: "Applied", top: "#d3dcff", left: "#8ea4ff", right: "#7592ff", text: "#101828" },
  { label: "Rounds", top: "#a9baff", left: "#5f78ff", right: "#465fff", text: "#ffffff" },
  { label: "Offer", top: "#7f97ff", left: "#3450fa", right: "#1d41f5", text: "#ffffff" },
];
const EASE = [0.2, 0.8, 0.2, 1];

// The track climbs each tread and riser.
const TRACK = STEPS.flatMap((_, i) => [
  [TX, -i * D, (i + 1) * R],
  [TX, -(i + 1) * D + (i === STEPS.length - 1 ? D / 2 : 0), (i + 1) * R],
]);

/** The staircase from the hero: five stages, one track, and the TrackTNP climber on top. */
export default function IsoAscent({ delay = 0.25 }) {
  const crown = pt(W / 2, -4.5 * D, 5 * R);
  return (
    <svg className="ascent" viewBox="-30 -870 900 990" role="img" aria-label="A staircase with five steps, profile, eligible, applied, rounds and offer, with the TrackTNP climber on the top step">
      <defs>
        {STEPS.map((s) => (
          <linearGradient key={s.label} id={`asc-${s.label}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={s.right} />
            <stop offset="1" stopColor={s.right} stopOpacity="0" />
          </linearGradient>
        ))}
      </defs>
      {STEPS.map((_, n) => {
        const i = STEPS.length - 1 - n; // paint back to front
        const s = STEPS[i];
        const f = box(0, -(i + 1) * D, 0, W, D, (i + 1) * R);
        return (
          <Motion.g
            key={s.label}
            initial={{ y: 130, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 1, ease: EASE, delay: delay + i * 0.11 }}
          >
            <polygon points={f.right} fill="#ffffff" />
            <polygon points={f.right} fill={`url(#asc-${s.label})`} />
            <polygon points={f.left} fill={s.left} />
            <polygon points={f.top} fill={s.top} />
            <text transform={onLeft(0, -i * D, (i + 1) * R)} x="16" y="37" fontSize="31" fontWeight="700" fill={s.text}>
              {s.label}
            </text>
          </Motion.g>
        );
      })}
      <Motion.path
        d={path(...TRACK)}
        fill="none" stroke="#101828" strokeWidth="9" strokeLinejoin="round" strokeLinecap="round"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ pathLength: { duration: 1.8, ease: "easeInOut", delay: delay + 0.8 }, opacity: { duration: 0.1, delay: delay + 0.8 } }}
      />
      <path className="ascent__pulse" d={path(...TRACK)} pathLength="100" fill="none" stroke="#ffae1f" strokeWidth="9" strokeLinejoin="round" strokeLinecap="round" />
      {STEPS.slice(0, 4).map((s, i) => {
        const [cx, cy] = pt(TX, -(i + 0.5) * D, (i + 1) * R);
        return (
          <Motion.ellipse
            key={s.label} cx={cx} cy={cy} rx="21" ry="12" fill="#ffffff" stroke="#101828" strokeWidth="7"
            initial={{ scale: 0 }} animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 260, damping: 16, delay: delay + 1 + i * 0.32 }}
          />
        );
      })}
      <ellipse cx={crown[0]} cy={crown[1]} rx="74" ry="38" fill="#101828" opacity="0.2" />
      <Motion.g
        initial={{ opacity: 0, x: -130, y: 130 }}
        animate={{ opacity: 1, x: 0, y: 0 }}
        transition={{ type: "spring", stiffness: 70, damping: 13, delay: delay + 1.5 }}
      >
        <image className="ascent__climber" href={logo} x={crown[0] - 118} y={crown[1] - 262} width="276" height="276" />
      </Motion.g>
    </svg>
  );
}
