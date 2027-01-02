import { motion as Motion } from "motion/react";
import { CAPABILITIES, ROLES } from "../data/product";
import Button from "../ui/Button";

const byId = Object.fromEntries(ROLES.map((r) => [r.id, r]));

/** Capabilities as a station board: one row per service, one colour per role it serves. */
export default function Board() {
  return (
    <section className="section board" aria-labelledby="board-title">
      <div className="wrap">
        <h2 id="board-title" className="display">Now running</h2>
        <ul className="board__rows">
          {CAPABILITIES.map((c, i) => (
            <Motion.li
              key={c.name}
              initial={{ rotateX: -88, opacity: 0 }} whileInView={{ rotateX: 0, opacity: 1 }} viewport={{ once: true, margin: "0px 0px -8% 0px" }}
              transition={{ duration: 0.55, delay: (i % 4) * 0.05, ease: [0.2, 0.8, 0.2, 1] }}
            >
              <h3>{c.name}</h3>
              <p>{c.text}</p>
              <span className="board__roles">
                {c.roles.map((id) => <i key={id} style={{ background: byId[id].color }} title={byId[id].name} />)}
                <span className="sr-only">Used by {c.roles.map((id) => byId[id].name).join(", ")}</span>
              </span>
            </Motion.li>
          ))}
        </ul>
        <div className="board__foot">
          <div className="board__legend">{ROLES.map((r) => <span className="role" key={r.id} style={{ "--c": r.color }}>{r.name}</span>)}</div>
          <Button to="/platform" variant="quiet" arrow>Explore each module</Button>
        </div>
      </div>
    </section>
  );
}
