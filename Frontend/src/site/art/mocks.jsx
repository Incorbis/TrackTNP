/**
 * Interface illustrations. Field names and states match the product;
 * people, companies and figures are invented and captioned as sample data.
 */
import { BellRing, Check, FileText, X } from "lucide-react";

export function Tick({ no }) {
  const Icon = no ? X : Check;
  return <span className={`tick${no ? " tick--no" : ""}`}><Icon aria-hidden="true" strokeWidth={3.5} /></span>;
}

export function DriveCard() {
  return (
    <div className="ui">
      <div className="ui__top">
        <div><div className="ui__name">Graduate Engineer</div><div className="ui__meta">Sample Systems · Core</div></div>
        <span className="chip chip--ok">Open</span>
      </div>
      <div className="ui__rows">
        <div className="ui__row"><span>Drive type</span><span>Internship + PPO</span></div>
        <div className="ui__row"><span>Openings</span><span>24</span></div>
        <div className="ui__row"><span>Venue</span><span>Seminar Hall 2</span></div>
        <div className="ui__row"><span>Registration ends</span><span>14 Feb</span></div>
      </div>
      <div className="ui__btn">Apply</div>
    </div>
  );
}

export function EligibilityCard() {
  return (
    <div className="ui">
      <div className="ui__top">
        <div className="ui__name">Your eligibility</div>
        <span className="chip chip--ok">Eligible</span>
      </div>
      <div className="ui__rows">
        {["Batch and branch", "CGPA 7.0 or above", "No live backlogs"].map((t) => (
          <div className="ui__row" key={t}><span>{t}</span><Tick /></div>
        ))}
      </div>
    </div>
  );
}

export function RoundsCard() {
  return (
    <div className="ui">
      <div className="ui__top">
        <div><div className="ui__name">Asha P.</div><div className="ui__meta">Computer · Present</div></div>
        <span className="chip chip--wait">Round 3</span>
      </div>
      <ol className="stops">
        <li className="done">Aptitude<small>Passed</small></li>
        <li className="done">Technical<small>Passed</small></li>
        <li>HR<small>Pending</small></li>
      </ol>
    </div>
  );
}

export function OfferCard() {
  return (
    <div className="ui">
      <div className="ui__top">
        <div style={{ display: "flex", gap: "0.7rem" }}>
          <span className="tick" style={{ width: "2.5rem", height: "2.5rem", borderRadius: "0.6rem" }}><FileText style={{ width: "1.25rem", height: "1.25rem" }} aria-hidden="true" /></span>
          <div><div className="ui__name">Offer letter</div><div className="ui__meta">Sample Systems</div></div>
        </div>
        <span className="chip chip--ok">Final</span>
      </div>
      <div className="ui__rows">
        <div className="ui__row"><span>Offer type</span><span>Full-Time</span></div>
        <div className="ui__row"><span>Joining letter</span><span>Uploaded</span></div>
      </div>
    </div>
  );
}

export function NoticeCard() {
  return (
    <div className="ui">
      <div className="ui__top" style={{ justifyContent: "flex-start", gap: "0.75rem" }}>
        <span className="tick" style={{ width: "2.5rem", height: "2.5rem", background: "var(--wait-bg)", color: "var(--wait)" }}><BellRing style={{ width: "1.2rem", height: "1.2rem" }} aria-hidden="true" /></span>
        <div><div className="ui__name">Registration ends Friday</div><div className="ui__meta">Drive · Third and final year</div></div>
      </div>
    </div>
  );
}

export function NoticeStack() {
  const items = [
    ["Urgent", "chip--no", "Venue moved to Block C", "Computer, final year", "118 of 124 read"],
    ["Drive", "", "New drive open for registration", "All departments", "402 of 560 read"],
    ["Result", "chip--ok", "Technical round results are in", "IT, final year", "87 of 91 read"],
  ];
  return (
    <div className="mock-stack">
      {items.map(([type, tone, title, to, read]) => (
        <div className="ui" key={title}>
          <div className="ui__top"><div className="ui__name">{title}</div><span className={`chip ${tone}`}>{type}</span></div>
          <div className="ui__row" style={{ marginTop: "0.5rem" }}><span>{to}</span><span className="ui__meta">{read}</span></div>
        </div>
      ))}
    </div>
  );
}

export function AttendanceCard() {
  const rows = [["Asha P.", "Present", "chip--ok"], ["Rohan K.", "Present", "chip--ok"], ["Meera S.", "Absent", "chip--no"], ["Dev T.", "Pending", "chip--plain"]];
  return (
    <div className="ui">
      <div className="ui__top"><div><div className="ui__name">Drive-day register</div><div className="ui__meta">Assigned to you</div></div><span className="chip chip--plain">4 of 86</span></div>
      <div className="ui__rows">
        {rows.map(([n, s, tone]) => <div className="ui__row" key={n}><span style={{ color: "var(--ink)", fontWeight: 650 }}>{n}</span><span className={`chip ${tone}`}>{s}</span></div>)}
      </div>
    </div>
  );
}

const EVENTS = { 4: ["Exam", "#101828"], 11: ["Drive", "#465fff"], 14: ["Deadline", "#ff6847"], 19: ["Interview", "#0fae9e"], 24: ["Meeting", "#ffae1f"] };
export function CalendarCard() {
  return (
    <div className="ui cal">
      <div className="ui__top"><div className="ui__name">February</div><span className="ui__meta">5 events</span></div>
      <div className="cal__grid">
        {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => {
          const e = EVENTS[d];
          return (
            <span key={d} className={e ? "has" : undefined} style={e && { "--c": e[1] }}>
              {d}{e && <small>{e[0]}</small>}
            </span>
          );
        })}
      </div>
    </div>
  );
}

export function RosterCard() {
  const rows = [["Asha P.", "Computer", "8.4", "0"], ["Rohan K.", "IT", "7.6", "0"], ["Meera S.", "E&TC", "6.9", "1"], ["Dev T.", "Mechanical", "7.2", "0"]];
  return (
    <div className="ui roster">
      <table>
        <thead><tr><th>Student</th><th>Department</th><th>CGPA</th><th>Backlogs</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r[0]}>{r.map((c) => <td key={c}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

export function SemesterCard() {
  const marks = [7.1, 7.4, 7.2, 7.9, 8.1, 8.4];
  return (
    <div className="ui">
      <div className="ui__top"><div><div className="ui__name">Semester results</div><div className="ui__meta">Average used for eligibility</div></div><strong style={{ fontSize: "1.75rem", letterSpacing: "-0.04em", lineHeight: 1 }}>7.7</strong></div>
      <div className="sem">
        {marks.map((m, i) => <span key={i} style={{ "--h": `${(m - 5) * 25}%` }}><b>{m}</b><small>S{i + 1}</small></span>)}
      </div>
    </div>
  );
}

/** Full admin overview, drawn at desktop size for the product showcase. */
export function OverviewScreen() {
  const nav = ["Overview", "Company", "Volunteer Details", "Staff Details", "Students", "Notifications", "Calendar", "Settings"];
  const stats = [["Companies", "38"], ["Students", "1,240"], ["Placements", "312"], ["Highest package", "₹18 LPA"]];
  const drives = [["Sample Systems", "Graduate Engineer", "86", "Open"], ["Demo Motors", "Design Trainee", "54", "Open"], ["Placeholder Labs", "Data Analyst", "120", "Closed"], ["Example Works", "Site Engineer", "41", "Closed"]];
  return (
    <div className="screen" aria-hidden="true">
      <aside>
        <b>TRACKTNP</b>
        {nav.map((n, i) => <span key={n} className={i ? undefined : "on"}>{n}</span>)}
      </aside>
      <div className="screen__main">
        <div className="screen__title">Placement overview</div>
        <div className="screen__stats">{stats.map(([l, v]) => <div key={l}><small>{l}</small><strong>{v}</strong></div>)}</div>
        <div className="screen__cols">
          <div className="screen__card">
            <b>Recent drives</b>
            {drives.map(([n, r, c, s]) => (
              <div className="screen__row" key={n}><span><strong>{n}</strong><small>{r}</small></span><span>{c}</span><span className={`chip ${s === "Open" ? "chip--ok" : "chip--plain"}`}>{s}</span></div>
            ))}
          </div>
          <div className="screen__card">
            <b>Outcomes</b>
            {[["Placement", 72, "#465fff"], ["Internship", 46, "#0fae9e"], ["Not selected", 58, "#ff6847"], ["Pending", 24, "#c6cede"]].map(([l, w, c]) => (
              <div className="screen__bar" key={l}><small>{l}</small><i style={{ width: `${w}%`, background: c }} /></div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
