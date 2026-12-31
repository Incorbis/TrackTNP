import { useRef } from "react";
import { motion as Motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { Award, BellRing, Briefcase, CalendarDays, FileText, FolderGit2, MessageSquareText } from "lucide-react";
import logo from "../../assets/LightLogo.png";
import { DriveCard, NoticeCard, OfferCard } from "../art/mocks";
import ClosingCall from "../layout/ClosingCall";
import Kinetic from "../motion/Kinetic";
import Reveal from "../motion/Reveal";
import EligibilityLab from "../sections/EligibilityLab";
import Button from "../ui/Button";
import usePageMeta from "../data/usePageMeta";
import "../styles/students.css";

const PASS = [["Department", "Computer"], ["Year", "BE"], ["CGPA", "7.7"], ["Live backlogs", "0"]];

function Passport() {
  return (
    <Motion.div className="pass" aria-hidden="true" initial={{ opacity: 0, rotate: 14, y: 90 }} animate={{ opacity: 1, rotate: 5, y: 0 }} whileHover={{ rotate: 0, scale: 1.02 }} transition={{ type: "spring", stiffness: 80, damping: 13, delay: 0.35 }}>
      <div className="pass__head"><span>TRACKTNP</span><span>Season pass</span></div>
      <div className="pass__body">
        <img src={logo} alt="" />
        <div><small>Student</small><strong>Asha P.</strong></div>
      </div>
      <dl>{PASS.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      <div className="pass__stub">
        <ol className="stops"><li className="done">Profile</li><li className="done">Applied</li><li>Rounds</li><li>Offer</li></ol>
      </div>
    </Motion.div>
  );
}

const TEMPLATES = ["ATS", "Modern", "Creative"];
/** Miniature pages that echo the three template families in the resume builder. */
function Sheet({ kind, tone }) {
  return (
    <div className={`sheet sheet--${kind}`} style={{ "--c": tone }}>
      <i className="sheet__name" /><i className="sheet__sub" />
      <div>{[92, 78, 86, 0, 95, 70, 88, 0, 82, 64].map((w, i) => (w ? <i key={i} style={{ width: `${w}%` }} /> : <i key={i} className="sheet__h" />))}</div>
    </div>
  );
}

function ResumeFan() {
  const ref = useRef(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.95", "center 0.5"] });
  const spread = useTransform(scrollYProgress, [0, 1], reduced ? [1, 1] : [0, 1]);
  const left = useTransform(spread, (v) => `translateX(${-58 * v}%) rotate(${-11 * v}deg)`);
  const right = useTransform(spread, (v) => `translateX(${58 * v}%) rotate(${11 * v}deg)`);
  return (
    <div ref={ref} className="fan" aria-hidden="true">
      <Motion.div style={{ transform: left }}><Sheet kind="ATS" tone="#101828" /></Motion.div>
      <Motion.div style={{ transform: right }}><Sheet kind="Creative" tone="#ff6847" /></Motion.div>
      <div><Sheet kind="Modern" tone="#465fff" /></div>
    </div>
  );
}

const SHELF = [
  { Icon: Award, name: "Certifications", text: "Platform, duration and the certificate itself." },
  { Icon: FolderGit2, name: "Projects", text: "Technologies, team size, description and a link." },
  { Icon: Briefcase, name: "Internships", text: "Company, dates, stipend and offer letter." },
  { Icon: CalendarDays, name: "Calendar", text: "Drives, interviews, deadlines and exams." },
  { Icon: BellRing, name: "Notifications", text: "Notices meant for your college, department and year." },
  { Icon: MessageSquareText, name: "Drive feedback", text: "Rate a drive you attended and describe its rounds." },
];

export default function Students() {
  usePageMeta("For students", "One profile for the whole placement season. See which drives you qualify for, apply, build a resume and keep your offer letters.");
  return (
    <>
      <section className="opening stu-open view view--hero">
        <div className="wrap stu-open__grid">
          <div>
            <Kinetic lines={["Your season", "starts with", { text: "one profile.", blue: true }]} />
            <p className="lead">Fill it in once. TrackTNP uses it to show the drives you qualify for, and keeps every application and offer that follows.</p>
            <div className="btn-row">
              <Button to="/login" arrow magnetic>Sign in</Button>
              <Button to="/resources/first-sign-in" variant="quiet">Read the first sign-in guide</Button>
            </div>
          </div>
          <Passport />
        </div>
      </section>

      <section className="section view view--feature" aria-labelledby="lab-title">
        <div className="wrap">
          <div className="duo-head">
            <h2 id="lab-title" className="display">Know where you stand before you apply</h2>
            <p className="lead">Each drive tells you whether you are eligible, and exactly why if you are not. Try it: move the sliders.</p>
          </div>
          <EligibilityLab />
        </div>
      </section>

      <section className="section stu-week" aria-labelledby="week-title">
        <div className="wrap">
          <h2 id="week-title" className="display">From open drive to signed offer</h2>
          <ol className="stu-week__steps">
            <Reveal as="li"><div aria-hidden="true"><DriveCard /></div><h3>Register for the company</h3><p>Read the role, the pay and the criteria, attach a resume if it is asked for, and apply.</p></Reveal>
            <Reveal as="li" delay={0.08}><div aria-hidden="true"><NoticeCard /></div><h3>Follow your progress</h3><p>See which drives you have applied to. Deadlines, venue changes and results arrive as notices.</p></Reveal>
            <Reveal as="li" delay={0.16}><div aria-hidden="true"><OfferCard /></div><h3>Keep the letter</h3><p>Store the offer with its package and type, then add the joining letter when it becomes final.</p></Reveal>
          </ol>
        </div>
      </section>

      <section className="section view view--feature" aria-labelledby="resume-title">
        <div className="wrap stu-resume">
          <ResumeFan />
          <div>
            <h2 id="resume-title" className="display">Write it once, try nine looks</h2>
            <p className="lead">The resume builder holds your education, skills, projects and experience, then pours them into three kinds of template.</p>
            <ul className="stu-resume__kinds">{TEMPLATES.map((t) => <li key={t}><FileText aria-hidden="true" />3 {t}</li>)}</ul>
            <p className="small muted">Export as PDF or LaTeX. Drafts are not saved to your account yet, so export before you leave.</p>
          </div>
        </div>
      </section>

      <section className="section stu-shelf" aria-labelledby="shelf-title">
        <div className="wrap split">
          <h2 id="shelf-title" className="display split__stick">Everything you&rsquo;ve earned, kept together</h2>
          <ul>
            {SHELF.map((item) => (
              <li key={item.name}><item.Icon aria-hidden="true" /><h3>{item.name}</h3><p>{item.text}</p></li>
            ))}
          </ul>
        </div>
      </section>

      <ClosingCall lines={["Your account", "is waiting."]} text="Your placement cell creates student accounts. If you have your details, sign in and finish your profile." primary={{ to: "/login", label: "Sign in" }} secondary={{ to: "/resources", label: "Student guides" }} />
    </>
  );
}
