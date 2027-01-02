import { useRef } from "react";
import { motion as Motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { DriveCard, EligibilityCard, NoticeCard, OverviewScreen } from "../art/mocks";

/** The admin overview tips up from the desk as it scrolls in, with a student's phone beside it. */
export default function Showcase() {
  const ref = useRef(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "center center"] });
  const rotateX = useTransform(scrollYProgress, [0, 1], reduced ? [0, 0] : [48, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], reduced ? [1, 1] : [0.86, 1]);
  const phoneY = useTransform(scrollYProgress, [0, 1], reduced ? [0, 0] : [180, 0]);

  return (
    <section className="section showcase view view--feature" aria-labelledby="showcase-title">
      <div className="wrap">
        <div className="showcase__head">
          <h2 id="showcase-title" className="display">The office sees the season. The student sees what&rsquo;s next.</h2>
          <p className="lead">Both read from the same records, so a change in one shows up in the other.</p>
        </div>
        <div ref={ref} className="showcase__desk">
          <Motion.div className="showcase__screen" style={{ rotateX, scale }}><OverviewScreen /></Motion.div>
          <Motion.div className="phone" style={{ y: phoneY }} aria-hidden="true">
            <div className="phone__in"><b>Hi Asha</b><NoticeCard /><EligibilityCard /><DriveCard /></div>
          </Motion.div>
        </div>
        <p className="note">Interface illustrations with sample data</p>
      </div>
    </section>
  );
}
