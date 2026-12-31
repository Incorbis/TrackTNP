import { Fragment } from "react";
import { Check, Construction } from "lucide-react";
import IsoCampus from "../art/IsoCampus";
import { AttendanceCard, CalendarCard, DriveCard, EligibilityCard, NoticeStack, OfferCard, RosterCard, RoundsCard, SemesterCard } from "../art/mocks";
import ClosingCall from "../layout/ClosingCall";
import Kinetic from "../motion/Kinetic";
import Reveal from "../motion/Reveal";
import Role from "../ui/Role";
import { PLANNED, ROLES } from "../data/product";
import usePageMeta from "../data/usePageMeta";
import "../styles/platform.css";

const role = Object.fromEntries(ROLES.map((r) => [r.id, r]));

function Totals() {
  return (
    <div className="ui totals">
      {[["Companies", "38"], ["Staff", "26"], ["Students", "1,240"], ["Placements", "312"], ["Average package", "₹6.4 LPA"]].map(([l, v]) => (
        <div key={l}><span>{l}</span><strong>{v}</strong></div>
      ))}
    </div>
  );
}

function Season() {
  return (
    <div className="ui">
      <div className="ui__top"><div className="ui__name">Drive progress</div><span className="chip">Sample Systems</span></div>
      <div className="season">
        {[["Registered", 86, 100], ["Present", 74, 86], ["Cleared rounds", 21, 34], ["Selected", 12, 20]].map(([l, n, w]) => (
          <div key={l} style={{ "--w": `${w}%` }}><span>{l}</span><strong>{n}</strong></div>
        ))}
      </div>
    </div>
  );
}

const CHAPTERS = [
  {
    title: "Know every student", tint: "blue",
    modules: [
      { id: "students", name: "Student management", Mock: RosterCard, who: ["admin", "college", "department"], text: "Add students individually or import a sheet of them. Coordinators see the students in their own college or department, and nobody else's." },
      { id: "academics", name: "Academic and placement records", Mock: SemesterCard, who: ["student", "admin"], text: "Semester results, SSC, HSC or diploma marks, backlogs, internships, certifications and projects sit on one profile." },
    ],
  },
  {
    title: "Run every drive", tint: "teal",
    modules: [
      { id: "drives", name: "Recruitment drives", Mock: DriveCard, who: ["admin"], text: "Set the role, pay, venue, documents and deadline. Pick a placement, an internship, or an internship with a PPO." },
      { id: "applications", name: "Applications", Mock: EligibilityCard, who: ["student"], text: "Eligibility is checked before an application is accepted, and a resume can be made mandatory for the drive." },
      { id: "placement", name: "Placement management", Mock: AttendanceCard, wide: true, who: ["admin", "volunteer"], text: "Assign volunteers to a drive and let them take attendance. The register decides who can move into the first round." },
    ],
  },
  {
    title: "Close every loop", tint: "coral",
    modules: [
      { id: "results", name: "Results", Mock: RoundsCard, who: ["admin", "volunteer", "college", "department"], text: "Rounds are recorded in sequence. A placement can only be confirmed once every configured round is passed." },
      { id: "offers", name: "Offer letters", Mock: OfferCard, who: ["student", "department"], text: "Each offer keeps its package, type, status and documents. Marking one as final requires the joining letter." },
    ],
  },
  {
    title: "Keep everyone in step", tint: "gold",
    modules: [
      { id: "notices", name: "Notifications", Mock: NoticeStack, who: ["admin"], text: "Send general, drive, result or urgent notices to a college, department or year. Read counts come from real opens inside TrackTNP." },
      { id: "calendar", name: "Calendar and scheduling", Mock: CalendarCard, who: ["admin"], text: "Administrators add drives, interviews, meetings, deadlines and exams. Every other role reads the same calendar." },
      { id: "admin", name: "Reporting and administration", Mock: Totals, Extra: Season, wide: true, who: ["admin"], text: "The overview totals companies, students, staff, placements and packages. Completed drives keep their candidates, rounds and outcomes. Volunteers can export a drive's applicants as CSV." },
    ],
  },
];

export default function Platform() {
  usePageMeta("Platform", "Ten modules for running campus placements: student records, drives, applications, results, offer letters, notifications, calendar and administration.");
  return (
    <>
      <section className="opening platform-open view view--hero">
        <div className="wrap platform-open__grid">
          <div>
            <Kinetic lines={["A whole campus", "of tools,", { text: "one address.", blue: true }]} />
            <p className="lead">Ten modules share the same student records. Pick a building to jump to it.</p>
          </div>
          <IsoCampus />
        </div>
      </section>

      {CHAPTERS.map((ch) => (
        <section key={ch.title} className={`section chapter chapter--${ch.tint}`} aria-label={ch.title}>
          <div className="wrap chapter__grid">
            <h2 className="display chapter__title">{ch.title}</h2>
            <div className="chapter__mods">
              {ch.modules.map(({ id, name, text, who, wide, ...art }) => (
                <Reveal as="article" key={id} id={id} className={`plate${wide ? " plate--wide" : ""}`}>
                  <div className="plate__art" aria-hidden="true"><art.Mock />{art.Extra && <art.Extra />}</div>
                  <div className="plate__copy">
                    <h3>{name}</h3>
                    <p>{text}</p>
                    <div className="plate__who">{who.map((w) => <Role key={w} role={role[w]} />)}</div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      ))}

      <section className="section" aria-labelledby="status-title">
        <div className="wrap">
          <h2 id="status-title" className="display status__title">What works today, and what doesn&rsquo;t yet</h2>
          <div className="status">
            <div>
              <h3><Check aria-hidden="true" /> Available now</h3>
              <ul>{CHAPTERS.map((c) => <Fragment key={c.title}>{c.modules.map((m) => <li key={m.id}><a href={`#${m.id}`}>{m.name}</a></li>)}</Fragment>)}</ul>
            </div>
            <div className="status__plan">
              <h3><Construction aria-hidden="true" /> Planned</h3>
              <ul>{PLANNED.map((p) => <li key={p.name}><strong>{p.name}</strong><p>{p.text}</p></li>)}</ul>
              <p className="note">Planned items are on the roadmap and carry no release date.</p>
            </div>
          </div>
          <p className="note status__note">Interface illustrations on this page use sample data.</p>
        </div>
      </section>

      <ClosingCall lines={["See it with", "your own drives."]} text="Bring a recent drive to the conversation and we will map it onto TrackTNP together." primary={{ to: "/contact", label: "Talk to us" }} secondary={{ to: "/institutions", label: "For institutions" }} />
    </>
  );
}
