import Kinetic from "../motion/Kinetic";
import { LEGAL, LEGAL_UPDATED } from "../data/legal";
import { EMAIL } from "../data/site";
import usePageMeta from "../data/usePageMeta";
import "../styles/legal.css";

export default function Privacy() {
  usePageMeta("Privacy and terms", "Privacy policy, terms and conditions, data usage and cookies for TrackTNP.");
  return (
    <>
      <section className="opening">
        <div className="wrap">
          <Kinetic className="display" lines={["Privacy and terms"]} />
          <p className="lead">Last updated: {LEGAL_UPDATED}</p>
        </div>
      </section>
      <div className="wrap legal">
        <nav aria-label="On this page">
          <ul>{LEGAL.map((s) => <li key={s.id}><a href={`#${s.id}`}>{s.title}</a></li>)}</ul>
        </nav>
        <div>
          {LEGAL.map((s) => (
            <section key={s.id} id={s.id}>
              <h2 className="title">{s.title}</h2>
              {s.blocks.map((b, i) => (
                <div key={i}>
                  {b.h && <h3 className={b.minor ? "minor" : undefined}>{b.h}</h3>}
                  {b.p && [].concat(b.p).map((p) => <p key={p}>{p}</p>)}
                  {b.list && <ul>{b.list.map((l) => <li key={l}>{l}</li>)}</ul>}
                </div>
              ))}
              {s.id === "contact-support" && (
                <p><a className="blue" href={`mailto:${EMAIL}`}>{EMAIL}</a></p>
              )}
            </section>
          ))}
        </div>
      </div>
    </>
  );
}
