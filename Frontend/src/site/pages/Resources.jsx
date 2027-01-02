import { useDeferredValue, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion as Motion } from "motion/react";
import { ArrowUpRight, Search, X } from "lucide-react";
import ClosingCall from "../layout/ClosingCall";
import Kinetic from "../motion/Kinetic";
import Accordion from "../ui/Accordion";
import { FAQS, GUIDES } from "../data/help";
import { EMAIL, HOURS } from "../data/site";
import usePageMeta from "../data/usePageMeta";
import "../styles/resources.css";

const AUDIENCES = ["Everything", "Student", "Institution"];
const LABEL = { Everything: "Everything", Student: "For students", Institution: "For institutions" };
const POPULAR = ["CGPA", "import", "resume", "password"];

const matches = (query, ...text) => {
  const hay = text.flat(3).join(" ").toLowerCase();
  return query.toLowerCase().split(/\s+/).every((term) => hay.includes(term));
};
// "Getting started" questions apply to both audiences.
const faqFits = (faq, audience) => audience === "Everything" || faq.tag === "Getting started" || faq.tag.startsWith(audience);

export default function Resources() {
  usePageMeta("Resources", "Search TrackTNP guides and frequently asked questions for students and institutions, or contact support.");
  const [query, setQuery] = useState("");
  const [audience, setAudience] = useState("Everything");
  const q = useDeferredValue(query.trim());

  const { guides, faqs } = useMemo(() => ({
    guides: GUIDES.filter((g) => (audience === "Everything" || g.audience === audience) && matches(q, g.title, g.summary, g.steps)),
    faqs: FAQS.filter((f) => faqFits(f, audience) && matches(q, f.q, f.a)),
  }), [q, audience]);
  const total = guides.length + faqs.length;

  return (
    <>
      <section className="opening res-open view view--balanced">
        <div className="wrap">
          <Kinetic lines={["What are you", { text: "trying to do?", blue: true }]} />
          <div className="res-search" role="search">
            <Search aria-hidden="true" />
            <label className="sr-only" htmlFor="res-q">Search guides and questions</label>
            <input id="res-q" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search guides and questions" autoComplete="off" />
            {query && <button type="button" onClick={() => setQuery("")} aria-label="Clear search"><X aria-hidden="true" /></button>}
          </div>
          <div className="res-popular">
            <span className="muted">Try</span>
            {POPULAR.map((p) => <button key={p} type="button" onClick={() => setQuery(p)}>{p}</button>)}
          </div>
        </div>
      </section>

      <section id="guides" className="res-body">
        <div className="wrap">
          <div className="res-bar">
            <div className="res-filter" role="group" aria-label="Filter by audience">
              {AUDIENCES.map((a) => <button key={a} type="button" aria-pressed={audience === a} onClick={() => setAudience(a)}>{LABEL[a]}</button>)}
            </div>
            <p className="small muted" role="status">{q ? `${total} ${total === 1 ? "result" : "results"} for “${q}”` : `${guides.length} guides, ${faqs.length} questions`}</p>
          </div>

          {guides.length > 0 && (
            <>
              <h2 className="title">Guides</h2>
              <ul className="res-guides">
                <AnimatePresence mode="popLayout" initial={false}>
                  {guides.map((g) => (
                    <Motion.li key={g.slug} layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.28 }}>
                      <Link to={`/resources/${g.slug}`} className={`res-guide res-guide--${g.audience.toLowerCase()}`}>
                        <span className="res-guide__stops" aria-hidden="true">{g.steps.map((s) => <i key={s[0]} />)}</span>
                        <h3>{g.title}</h3>
                        <p>{g.summary}</p>
                        <span className="res-guide__foot"><span>{g.audience}, {g.steps.length} steps</span><ArrowUpRight aria-hidden="true" /></span>
                      </Link>
                    </Motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            </>
          )}

          {total === 0 && (
            <div className="res-none">
              <h2 className="title">Nothing matches &ldquo;{q}&rdquo;</h2>
              <p className="lead">Try a shorter word, or write to <a className="blue" href={`mailto:${EMAIL}`}>{EMAIL}</a>.</p>
            </div>
          )}
        </div>
      </section>

      <section id="faq" className="section res-faq" hidden={faqs.length === 0}>
        <div className="wrap split">
          <h2 className="display split__stick">Frequently asked</h2>
          {faqs.length > 0 && <Accordion key={`${q}-${audience}`} items={faqs} firstOpen={Boolean(q)} />}
        </div>
      </section>

      <section className="section res-help" aria-labelledby="help-title">
        <div className="wrap res-help__grid">
          <h2 id="help-title" className="title">Still stuck?</h2>
          <div><h3>Your placement cell</h3><p>First stop for accounts, passwords, eligibility and drive details. They can change things we cannot.</p></div>
          <div><h3>TrackTNP support</h3><p>For something that looks broken, write to <a href={`mailto:${EMAIL}`}>{EMAIL}</a>. {HOURS}.</p></div>
          <div><h3>Privacy</h3><p>For questions about personal data, write to <a href={`mailto:${EMAIL}`}>{EMAIL}</a> or read the <Link to="/privacy">policy</Link>.</p></div>
        </div>
      </section>

      <ClosingCall lines={["Rather talk", "it through?"]} text="Write to us and a person will answer." primary={{ to: "/contact", label: "Contact us" }} />
    </>
  );
}
