import { useRef, useState } from "react";
import { AnimatePresence, motion as Motion } from "motion/react";
import { AttendanceCard, CalendarCard, DriveCard, NoticeStack, OfferCard, RoundsCard } from "../art/mocks";

const TABS = [
  { id: "drives", name: "Drives", Mock: DriveCard, tint: "#e8edff", text: "One page holds the role, criteria, venue, deadline and documents. When the end date passes, registration closes on its own." },
  { id: "attendance", name: "Attendance", Mock: AttendanceCard, tint: "#fff1d4", text: "Volunteers mark the register from the drives assigned to them, so the count is right before the first round starts." },
  { id: "rounds", name: "Rounds", Mock: RoundsCard, tint: "#dff5f2", text: "Name each round when you create the drive. Candidates clear them in order, and nobody skips ahead by accident." },
  { id: "offers", name: "Offers", Mock: OfferCard, tint: "#ffe9e3", text: "Students upload the offer, then the joining letter. Their department coordinator opens both without chasing anyone." },
  { id: "calendar", name: "Calendar", Mock: CalendarCard, tint: "#e8edff", text: "Drives, interviews, deadlines, meetings and exams share one calendar across every role." },
  { id: "notices", name: "Notices", Mock: NoticeStack, tint: "#fff1d4", text: "Send to a college, a department or a year, then see how many people have actually read it." },
];

export default function Explorer() {
  const [active, setActive] = useState(0);
  const refs = useRef([]);
  const { Mock, tint, text, id } = TABS[active];

  const onKey = (event) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (active + step + TABS.length) % TABS.length;
    setActive(next);
    refs.current[next]?.focus();
  };

  return (
    <section className="section explorer view view--feature" aria-labelledby="explorer-title">
      <div className="wrap explorer__grid">
        <div>
          <h2 id="explorer-title" className="sub muted">Pick a part of the season</h2>
          <div className="explorer__tabs" role="tablist" aria-label="Features" onKeyDown={onKey}>
            {TABS.map((t, i) => (
              <button
                key={t.id} ref={(el) => { refs.current[i] = el; }} type="button" role="tab" id={`tab-${t.id}`}
                aria-selected={i === active} aria-controls="explorer-stage" tabIndex={i === active ? 0 : -1}
                onClick={() => setActive(i)}
              >
                {t.name}
              </button>
            ))}
          </div>
        </div>
        <Motion.div id="explorer-stage" className="explorer__stage" role="tabpanel" aria-labelledby={`tab-${id}`} animate={{ backgroundColor: tint }} transition={{ duration: 0.5 }}>
          <AnimatePresence mode="wait">
            <Motion.div
              key={id} className="explorer__mock" aria-hidden="true"
              initial={{ opacity: 0, y: 60, rotate: 3 }} animate={{ opacity: 1, y: 0, rotate: 0 }} exit={{ opacity: 0, y: -40, rotate: -2 }}
              transition={{ duration: 0.32, ease: [0.2, 0.8, 0.2, 1] }}
            >
              <Mock />
            </Motion.div>
          </AnimatePresence>
          <p className="explorer__text">{text}</p>
        </Motion.div>
      </div>
    </section>
  );
}
