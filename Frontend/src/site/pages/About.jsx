import { useRef } from "react";
import { motion as Motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import logo from "../../assets/LightLogo.png";
import SocialIcon from "../art/SocialIcon";
import ClosingCall from "../layout/ClosingCall";
import Kinetic from "../motion/Kinetic";
import Reveal from "../motion/Reveal";
import Role from "../ui/Role";
import { ROLES } from "../data/product";
import { SOCIAL } from "../data/site";
import usePageMeta from "../data/usePageMeta";
import "../styles/about.css";

// Tangled threads on the left resolve into five parallel lines on the right.
const THREADS = [
  "M0 60C120 20 160 330 290 250S420 40 520 90 640 100 700 100H1200",
  "M0 150C90 260 190 10 300 90S400 340 520 250 640 160 700 160H1200",
  "M0 230C130 200 150 60 260 180S450 200 500 130 630 220 700 220H1200",
  "M0 310C110 330 210 120 310 300S430 120 530 320 640 280 700 280H1200",
  "M0 380C140 390 170 210 280 130S440 380 540 200 640 340 700 340H1200",
];

function Thread({ d, color, progress, i }) {
  const pathLength = useTransform(progress, [i * 0.05, 0.75 + i * 0.05], [0.1, 1]);
  return <Motion.path d={d} fill="none" stroke={color} strokeWidth="11" style={{ pathLength }} />;
}

function Untangle() {
  const ref = useRef(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.95", "end 0.7"] });
  const done = useTransform(scrollYProgress, () => 1);
  return (
    <figure className="untangle">
      <svg ref={ref} viewBox="0 0 1200 440" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Five tangled lines straighten into five parallel tracks">
        {THREADS.map((d, i) => <Thread key={d} d={d} i={i} color={ROLES[i].color} progress={reduced ? done : scrollYProgress} />)}
      </svg>
      <figcaption><span>Before: five versions of the truth</span><span>After: one record, five views</span></figcaption>
    </figure>
  );
}

export default function About() {
  usePageMeta("About", "TrackTNP is a training and placement management platform and an Incorbis product. Read why it exists and where it is heading.");
  return (
    <>
      <section className="opening about-open view view--fold">
        <div className="wrap">
          <Kinetic lines={["Every career", "starts with", { text: "someone's list.", blue: true }]} />
          <p className="lead">We think that list should be right, up to date, and visible to the person whose name is on it.</p>
        </div>
      </section>

      <section className="about-why">
        <div className="wrap">
          <Untangle />
          <div className="about-why__text">
            <h2 className="title">Why TrackTNP exists</h2>
            <div>
              <p>Campus placement is a relay. Student data starts with the department, moves to the placement cell, goes out to a company, comes back as a shortlist, and ends as an offer letter in somebody&rsquo;s inbox.</p>
              <p>Every hand-over is a chance to lose something: an outdated mark, a missed deadline, a name left off a sheet. Coordinators spend the season reconciling files, and students spend it wondering what happened.</p>
              <p>TrackTNP keeps the baton in one place. The same record moves through every stage, and each person sees the part they are responsible for.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="section about-name view view--feature" aria-labelledby="name-title">
        <div className="wrap">
          <h2 id="name-title" className="sr-only">What the name means</h2>
          <Reveal className="about-name__row">
            <div><span className="about-name__big">Track</span><p>Follow a student, a drive or an offer from start to finish.</p></div>
            <div><span className="about-name__big blue">TNP</span><p>Training and Placement, the office that makes the season happen.</p></div>
            <img src={logo} alt="TrackTNP logo: a figure with a briefcase leaping along a rising arrow" width="365" height="365" />
          </Reveal>
        </div>
      </section>

      <section className="section about-vision view view--feature" aria-labelledby="vision-title">
        <div className="wrap">
          <h2 id="vision-title" className="display">A future where every student gets an equal look at every opportunity.</h2>
          <div className="about-vision__cols">
            <p>Equal starts with visible. If the criteria are written down and checked the same way for everyone, a student knows where they stand and what to work on.</p>
            <p>For institutions, the goal is a season that leaves a record behind: who applied, who cleared which round and who was placed, ready for the next batch to learn from.</p>
          </div>
          <div className="about-vision__roles">{ROLES.map((r) => <Role key={r.id} role={r} />)}</div>
        </div>
      </section>

      <section className="section view view--balanced" aria-labelledby="incorbis-title">
        <div className="wrap split">
          <h2 id="incorbis-title" className="display">An Incorbis product</h2>
          <div className="incorbis">
            <p className="sub">TrackTNP is built and supported by Incorbis. For news about the company and the product, follow Incorbis.</p>
            <ul>{SOCIAL.map((s) => <li key={s.id}><a href={s.href} target="_blank" rel="noreferrer"><SocialIcon id={s.id} />{s.label.replace("Incorbis on ", "")}</a></li>)}</ul>
          </div>
        </div>
      </section>

      <ClosingCall lines={["Come and", "build it with us."]} text="Placement cells shape what we work on next. Tell us what would help yours." primary={{ to: "/contact", label: "Start a conversation" }} secondary={{ to: "/platform", label: "See the platform" }} />
    </>
  );
}
