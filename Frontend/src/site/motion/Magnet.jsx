import { motion as Motion, useMotionValue, useReducedMotion, useSpring } from "motion/react";

const SPRING = { stiffness: 220, damping: 16, mass: 0.4 };

/** Pulls its child a few pixels toward a mouse pointer. Ignores touch. */
export default function Magnet({ children, strength = 0.22 }) {
  const reduced = useReducedMotion();
  const x = useSpring(useMotionValue(0), SPRING);
  const y = useSpring(useMotionValue(0), SPRING);

  const move = (event) => {
    if (reduced || event.pointerType !== "mouse") return;
    const box = event.currentTarget.getBoundingClientRect();
    x.set((event.clientX - box.left - box.width / 2) * strength);
    y.set((event.clientY - box.top - box.height / 2) * strength);
  };
  const reset = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <Motion.span className="magnet" style={{ x, y }} onPointerMove={move} onPointerLeave={reset}>
      {children}
    </Motion.span>
  );
}
