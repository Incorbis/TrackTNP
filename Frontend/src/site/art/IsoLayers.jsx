import { useRef } from "react";
import { motion as Motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { box, onLeft, poly, pt } from "./iso";

const W = 380;
const LAYERS = [
  { name: "Student", c: ["#ffffff", "#465fff", "#3450fa"], cells: 6 },
  { name: "Department", c: ["#fff3ef", "#ff6847", "#e4502f"], cells: 4 },
  { name: "College", c: ["#e6f8f6", "#0fae9e", "#0b9385"], cells: 2 },
  { name: "Administration", c: ["#e8edff", "#101828", "#1f2a44"], cells: 1 },
];

function Layer({ layer, index, lift }) {
  const y = useTransform(lift, (v) => -index * v);
  const f = box(0, 0, 0, W, W, 40);
  const step = W / layer.cells;
  const lines = [];
  for (let n = 1; n < layer.cells; n++) {
    lines.push(poly([n * step, 0, 40], [n * step, W, 40]), poly([0, n * step, 40], [W, n * step, 40]));
  }
  return (
    <Motion.g style={{ y }}>
      <polygon points={f.left} fill={layer.c[1]} />
      <polygon points={f.right} fill={layer.c[2]} />
      <polygon points={f.top} fill={layer.c[0]} fillOpacity="0.94" stroke={layer.c[1]} strokeWidth="2" />
      {lines.map((l) => <polyline key={l} points={l} stroke={layer.c[1]} strokeWidth="2" opacity="0.4" fill="none" />)}
      <text transform={onLeft(0, W, 40)} x="16" y="29" fontSize="28" fontWeight="700" fill="#ffffff">{layer.name}</text>
    </Motion.g>
  );
}

/** Institution page: the four levels of access pull apart as you scroll. */
export default function IsoLayers() {
  const ref = useRef(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "center center"] });
  const lift = useTransform(scrollYProgress, [0, 1], reduced ? [132, 132] : [48, 132]);
  const [left] = pt(0, W);
  return (
    <svg ref={ref} className="layers" viewBox={`${left - 20} -470 ${-left * 2 + 40} 870`} role="img" aria-label="Four stacked layers: administration on top, then college, department and student">
      {LAYERS.map((l, i) => <Layer key={l.name} layer={l} index={i} lift={lift} />)}
    </svg>
  );
}
