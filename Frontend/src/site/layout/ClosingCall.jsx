import { motion as Motion } from "motion/react";
import Button from "../ui/Button";
import Kinetic from "../motion/Kinetic";

/** Final call to action. Each page passes its own words. */
export default function ClosingCall({ lines, text, primary, secondary }) {
  return (
    <section className="closing">
      <div className="wrap">
        <div className="closing__panel">
          <svg className="closing__art" viewBox="0 0 900 560" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
            {[0, 1, 2, 3, 4].map((i) => (
              <rect key={i} x={120 + i * 160} y={470 - i * 92} width="800" height="600" fill="#fff" opacity="0.07" />
            ))}
            <Motion.path
              d="M225 470H280V378H440V286H600V194H760V102H900" fill="none" stroke="#fff" strokeWidth="8" strokeLinejoin="round"
              initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 1.8, ease: "easeInOut" }}
            />
            {[1, 2, 3].map((i) => <circle key={i} cx={200 + i * 160} cy={470 - i * 92} r="13" fill="#1d41f5" stroke="#fff" strokeWidth="7" />)}
          </svg>
          <Kinetic as="h2" className="display" lines={lines} onView />
          <div className="closing__foot">
            <p>{text}</p>
            <div className="btn-row">
              <Button to={primary.to} variant="white" arrow magnetic>{primary.label}</Button>
              {secondary && <Button to={secondary.to} variant="ghost">{secondary.label}</Button>}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
