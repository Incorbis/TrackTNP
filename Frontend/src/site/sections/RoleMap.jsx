import { useState } from "react";
import { AnimatePresence, motion as Motion } from "motion/react";
import { ROLES, STOPS } from "../data/product";
import useMedia from "../motion/useMedia";

const X0 = 40;
const DX = 148;
const Y0 = 150;
const DY = 66;
const W = X0 * 2 + DX * (STOPS.length - 1) + 40;
const H = Y0 + DY * (ROLES.length - 0.5);

function WideMap({ active, setActive }) {
  return (
    <svg className="netmap" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Map of which roles use each part of TrackTNP. The same information is listed under each role.">
      {STOPS.map((s, i) => {
        const rows = ROLES.map((r, n) => (s.access[r.id] ? n : -1)).filter((n) => n >= 0);
        const x = X0 + i * DX;
        return (
          <g key={s.id}>
            <line x1={x} x2={x} y1={Y0 + rows[0] * DY} y2={Y0 + rows.at(-1) * DY} stroke="#101828" strokeWidth="26" strokeLinecap="round" opacity="0.08" />
            <text transform={`translate(${x - 8} ${Y0 - 36}) rotate(-38)`} fontSize="22" fontWeight="700" fill="#101828">{s.name}</text>
          </g>
        );
      })}
      {ROLES.map((r, n) => {
        const y = Y0 + n * DY;
        const stops = STOPS.map((s, i) => [s, i]).filter(([s]) => s.access[r.id]);
        const from = X0 + stops[0][1] * DX;
        const to = X0 + stops.at(-1)[1] * DX;
        const on = active === n;
        return (
          <g key={r.id} className="netmap__line" opacity={on ? 1 : 0.32} onPointerEnter={() => setActive(n)} onClick={() => setActive(n)}>
            <rect x="0" y={y - DY / 2} width={W} height={DY} fill="transparent" />
            <Motion.line
              x1={from} x2={to} y1={y} y2={y} stroke={r.color} strokeWidth={on ? 15 : 10} strokeLinecap="round"
              initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true }} transition={{ duration: 1.2, delay: n * 0.12, ease: "easeInOut" }}
            />
            {stops.map(([s, i]) => {
              const act = s.access[r.id] === "act";
              return <circle key={s.id} cx={X0 + i * DX} cy={y} r={act ? 14 : 10} fill={act ? r.color : "#fff"} stroke={act ? "#fff" : r.color} strokeWidth={act ? 4 : 5} />;
            })}
          </g>
        );
      })}
    </svg>
  );
}

export default function RoleMap() {
  const [active, setActive] = useState(0);
  const wide = useMedia("(min-width: 1024px)");
  const role = ROLES[active];

  return (
    <section className="section rolemap view view--feature" aria-labelledby="roles-title">
      <div className="wrap">
        <div className="rolemap__head">
          <h2 id="roles-title" className="display">Five roles ride the same network.</h2>
          <p className="lead">Everyone signs in at the same door and gets the stops their role needs. Choose a line to follow it.</p>
        </div>
        <div className="rolemap__grid">
          <div className="rolemap__roles" role="group" aria-label="Choose a role">
            {ROLES.map((r, i) => (
              <button key={r.id} type="button" aria-pressed={i === active} style={{ "--c": r.color }} onClick={() => setActive(i)}>{r.name}</button>
            ))}
          </div>
          {wide && <WideMap active={active} setActive={setActive} />}
          <AnimatePresence mode="wait" initial={false}>
            <Motion.div key={role.id} className="rolemap__detail" style={{ "--c": role.color }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.22 }}>
              <p className="sub">{role.line}</p>
              <ul className={wide ? "sr-only" : "rolemap__stops"}>
                {STOPS.filter((s) => s.access[role.id]).map((s) => (
                  <li key={s.id} className={s.access[role.id]}><b>{s.name}</b> <span>{s.access[role.id] === "act" ? "Can update" : "Can view"}</span></li>
                ))}
              </ul>
              {wide && (
                <div className="rolemap__key note" aria-hidden="true">
                  <span className="act">Can update</span><span className="see">Can view</span>
                </div>
              )}
            </Motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
