import { motion as Motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import IsoAscent from "../art/IsoAscent";
import { EligibilityCard, OfferCard, RoundsCard } from "../art/mocks";
import Kinetic from "../motion/Kinetic";
import Button from "../ui/Button";

const SPRING = { stiffness: 60, damping: 18 };

/** A card pinned to the staircase. `depth` sets how far it drifts with the pointer. */
function Float({ className, depth, px, py, delay, children }) {
  const x = useTransform(px, (v) => v * depth);
  const y = useTransform(py, (v) => v * depth);
  return (
    <Motion.div className={`hero__card ${className}`} style={{ x, y }}>
      <Motion.div
        initial={{ opacity: 0, scale: 0.8, y: 40 }} animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 110, damping: 14, delay }}
      >
        {children}
      </Motion.div>
    </Motion.div>
  );
}

export default function Hero() {
  const reduced = useReducedMotion();
  const px = useSpring(useMotionValue(0), SPRING);
  const py = useSpring(useMotionValue(0), SPRING);
  const stairX = useTransform(px, (v) => v * -10);
  const { scrollY } = useScroll();
  const artY = useTransform(scrollY, [0, 900], reduced ? [0, 0] : [0, 90]);

  const onMove = (event) => {
    if (reduced || event.pointerType !== "mouse") return;
    px.set(event.clientX / window.innerWidth - 0.5);
    py.set(event.clientY / window.innerHeight - 0.5);
  };

  return (
    <section className="hero view view--hero" onPointerMove={onMove}>
      <div className="hero__sky" aria-hidden="true" />
      <div className="wrap hero__grid">
        <div className="hero__copy">
          <Kinetic lines={["Where campus", "talent meets", { text: "opportunity.", blue: true }]} />
          <Motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.55, ease: [0.2, 0.8, 0.2, 1] }}>
            <p className="lead">TrackTNP runs the whole placement season for a college: student records, recruitment drives, rounds, results and offer letters, all on one track.</p>
            <div className="btn-row">
              <Button to="/platform" arrow magnetic>See the platform</Button>
              <Button to="/contact" variant="quiet">Bring it to your campus</Button>
            </div>
          </Motion.div>
        </div>
        <Motion.div className="hero__art" style={{ y: artY }}>
          <Motion.div style={{ x: stairX }}><IsoAscent /></Motion.div>
          <div aria-hidden="true">
            <Float className="hero__card--a" depth={26} px={px} py={py} delay={1.35}><EligibilityCard /></Float>
            <Float className="hero__card--b" depth={42} px={px} py={py} delay={1.6}><RoundsCard /></Float>
            <Float className="hero__card--c" depth={34} px={px} py={py} delay={1.85}><OfferCard /></Float>
          </div>
          <p className="note hero__note">Interface illustrations with sample data</p>
        </Motion.div>
      </div>
    </section>
  );
}
