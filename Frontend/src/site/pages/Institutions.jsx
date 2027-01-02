import { motion as Motion } from "motion/react";
import IsoLayers from "../art/IsoLayers";
import { AttendanceCard, NoticeStack } from "../art/mocks";
import ClosingCall from "../layout/ClosingCall";
import Kinetic from "../motion/Kinetic";
import Reveal from "../motion/Reveal";
import Button from "../ui/Button";
import Role from "../ui/Role";
import { ROLES } from "../data/product";
import usePageMeta from "../data/usePageMeta";
import "../styles/institutions.css";

const LANES = [
  { role: "admin", bars: [[1, 3, "Import students, add staff"], [3, 6, "Open drives, set criteria"], [9, 13, "Record outcomes"]] },
  { role: "volunteer", bars: [[6, 8, "Attendance"], [8, 10, "Rounds"]] },
  { role: "student", bars: [[2, 4, "Profiles"], [4, 6, "Applications"], [10, 13, "Offer letters"]] },
  { role: "department", bars: [[2, 13, "Students, results and offer letters for one department"]] },
  { role: "college", bars: [[2, 13, "Students, drives and results for one college"]] },
];
const byId = Object.fromEntries(ROLES.map((r) => [r.id, r]));

const FUNNEL = [["Registered", 86], ["Present", 74], ["Aptitude", 41], ["Technical", 21], ["HR", 12]];

const READY = [
  ["Your student list", "One row per student with PRN, name, email, mobile, college, department and year, as .xlsx or .csv."],
  ["Your people", "Which coordinator looks after which college or department, and who volunteers on drive days."],
  ["Your rules", "The criteria you use most: batches, branches, marks, CGPA and backlogs."],
  ["Your next drive", "A real company, date, venue and list of rounds makes the best first run."],
];

export default function Institutions() {
  usePageMeta("For institutions", "Placement operations for colleges: students, coordinators, volunteers, recruitment drives, results and records with role-based access.");
  return (
    <>
      <section className="opening inst-open view view--hero">
        <div className="wrap">
          <Kinetic lines={["Run placements", "like you run", { text: "the campus.", blue: true }]} />
          <div className="inst-open__row">
            <p className="lead">Several colleges, dozens of departments and one season. TrackTNP gives each person their own view and keeps the records in one place.</p>
            <Button to="/contact" arrow magnetic>Bring it to your campus</Button>
          </div>
          <div className="gantt" role="img" aria-label="A placement season by role: administrators import students and open drives, students complete profiles and apply, volunteers run attendance and rounds, administrators record outcomes, and coordinators follow throughout.">
            {LANES.map((lane, n) => (
              <div className="gantt__lane" key={lane.role} style={{ "--c": byId[lane.role].color }}>
                <Role role={byId[lane.role]} />
                <div className="gantt__bars">
                  {lane.bars.map(([from, to, label], i) => (
                    <Motion.span
                      key={label} className={`gantt__bar gantt__bar--${lane.role}`} style={{ gridColumn: `${from} / ${to}`, originX: 0 }}
                      initial={{ scaleX: 0, opacity: 0 }} animate={{ scaleX: 1, opacity: 1 }}
                      transition={{ duration: 0.8, ease: [0.2, 0.8, 0.2, 1], delay: 0.4 + n * 0.08 + i * 0.18 }}
                    >
                      {label}
                    </Motion.span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section view view--feature" aria-labelledby="layers-title">
        <div className="wrap inst-layers">
          <div>
            <h2 id="layers-title" className="display">Access follows the org chart</h2>
            <p className="lead">Each role sees the level it is responsible for. A department coordinator never has to filter out another department.</p>
            <dl>
              {ROLES.filter((r) => r.id !== "volunteer").map((r) => (
                <div key={r.id}><dt><Role role={r} /></dt><dd>{r.line}</dd></div>
              ))}
            </dl>
          </div>
          <IsoLayers />
        </div>
      </section>

      <section className="section inst-day" aria-labelledby="day-title">
        <div className="wrap">
          <h2 id="day-title" className="display">Drive day, minus the clipboards</h2>
          <div className="inst-day__grid">
            <Reveal className="inst-day__reg"><div aria-hidden="true"><AttendanceCard /></div><p>Volunteers open the drives assigned to them and mark the register from any browser.</p></Reveal>
            <Reveal className="inst-day__funnel" delay={0.1}>
              <div className="funnel" aria-hidden="true">
                {FUNNEL.map(([l, n], i) => (
                  <div key={l}>
                    <Motion.i style={{ originY: 1 }} initial={{ scaleY: 0 }} whileInView={{ scaleY: 1 }} viewport={{ once: true }} transition={{ duration: 0.8, delay: 0.15 + i * 0.1, ease: [0.2, 0.8, 0.2, 1] }}><span style={{ height: `${(n / 86) * 15}rem` }} /></Motion.i>
                    <strong>{n}</strong><small>{l}</small>
                  </div>
                ))}
              </div>
              <p>Rounds unlock in order, so the shortlist is always the people who cleared the one before. Sample data shown.</p>
            </Reveal>
            <Reveal className="inst-day__notes" delay={0.05}><p>When the venue changes, tell the right batch and see who has read it.</p><div aria-hidden="true"><NoticeStack /></div></Reveal>
          </div>
        </div>
      </section>

      <section className="section view view--balanced" aria-labelledby="ready-title">
        <div className="wrap split">
          <div className="split__stick">
            <h2 id="ready-title" className="display">What to have ready</h2>
            <p className="lead">Four things make the first week easier.</p>
          </div>
          <dl className="ready">{READY.map(([t, d]) => <Reveal key={t}><dt>{t}</dt><dd>{d}</dd></Reveal>)}</dl>
        </div>
      </section>

      <ClosingCall lines={["Let's plan", "your season."]} text="Tell us about your colleges, your departments and your next drive." primary={{ to: "/contact", label: "Talk to us" }} secondary={{ to: "/platform", label: "See every module" }} />
    </>
  );
}
