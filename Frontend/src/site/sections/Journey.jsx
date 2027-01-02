import { useEffect, useRef, useState } from "react";
import { motion as Motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { JOURNEY } from "../data/product";
import useMedia from "../motion/useMedia";

const STEP = 400;
const START = 180;
const HIGH = 130;
const LOW = 250;
const WIDTH = START + STEP * JOURNEY.length + 260;
const yOf = (i) => (i % 2 ? HIGH : LOW);

// A transit line: flat through each station, 45 degrees between them.
const LINE = JOURNEY.reduce((d, _, i) => {
  const x = START + i * STEP;
  if (i === 0) return `M0 ${yOf(0)}H${x + 90}`;
  const rise = Math.abs(yOf(i) - yOf(i - 1));
  return `${d}H${x - 90 - rise}L${x - 90} ${yOf(i)}H${x + 90}`;
}, "") + `H${WIDTH}`;

function Rail() {
  const section = useRef(null);
  const [travel, setTravel] = useState(0);
  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end end"] });
  const x = useTransform(scrollYProgress, (v) => -v * travel);
  const drawn = useTransform(scrollYProgress, [0, 0.96], [0.16, 1]);

  useEffect(() => {
    const measure = () => setTravel(Math.max(0, WIDTH - document.documentElement.clientWidth));
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  return (
    <div ref={section} className="rail" style={{ height: `calc(var(--screen) + ${travel}px)` }}>
      <div className="rail__pin">
        <div className="wrap"><Heading /></div>
        <Motion.div className="rail__move" style={{ x, width: WIDTH }}>
          <svg width={WIDTH} height="380" viewBox={`0 0 ${WIDTH} 380`} aria-hidden="true">
            <path d={LINE} fill="none" stroke="#cfd9ff" strokeWidth="14" strokeLinejoin="round" />
            <Motion.path d={LINE} fill="none" stroke="#465fff" strokeWidth="14" strokeLinejoin="round" style={{ pathLength: drawn }} />
            {JOURNEY.map((s, i) => (
              <circle key={s.name} cx={START + i * STEP} cy={yOf(i)} r="19" fill="#fff" stroke="#101828" strokeWidth="9" />
            ))}
          </svg>
          <ol>
            {JOURNEY.map((s, i) => (
              <li key={s.name} style={{ left: START + i * STEP - 20, top: yOf(i) + 46 }}>
                <h3>{s.name}</h3>
                <span className="note">{s.who}</span>
                <p className="small">{s.text}</p>
              </li>
            ))}
          </ol>
        </Motion.div>
      </div>
    </div>
  );
}

function Stack() {
  const list = useRef(null);
  const { scrollYProgress } = useScroll({ target: list, offset: ["start 0.7", "end 0.6"] });
  return (
    <div className="wrap stackline">
      <Heading />
      <ol ref={list}>
        <Motion.span className="stackline__fill" style={{ scaleY: scrollYProgress }} aria-hidden="true" />
        {JOURNEY.map((s) => (
          <li key={s.name}>
            <h3>{s.name}</h3>
            <span className="note">{s.who}</span>
            <p>{s.text}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Heading() {
  return <h2 className="display journey__title">Seven stops from account to offer.</h2>;
}

/** Wide screens ride a pinned horizontal line; everything else gets a vertical one. */
export default function Journey() {
  const wide = useMedia("(min-width: 1024px) and (min-height: 700px)");
  const reduced = useReducedMotion();
  return <section className="journey" aria-label="Placement journey">{wide && !reduced ? <Rail /> : <Stack />}</section>;
}
