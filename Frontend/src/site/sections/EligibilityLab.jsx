import { useId, useState } from "react";
import { AnimatePresence, motion as Motion } from "motion/react";
import { checkEligibility } from "../data/eligibility";
import { Tick } from "../art/mocks";

function Slider({ label, value, onChange, format = (v) => v, ...range }) {
  const id = useId();
  const fill = ((value - range.min) / (range.max - range.min)) * 100;
  return (
    <div className="slider">
      <label htmlFor={id}>{label}</label>
      <output htmlFor={id}>{format(value)}</output>
      <input id={id} type="range" value={value} style={{ "--fill": `${fill}%` }} onChange={(e) => onChange(Number(e.target.value))} {...range} />
    </div>
  );
}

/** Visitors adjust a sample profile and see the reasons the product would give. */
export default function EligibilityLab() {
  const [s, set] = useState({ branch: "Computer", hsc: 72, cgpa: 6.6, backlogs: 0 });
  const put = (key) => (value) => set((prev) => ({ ...prev, [key]: value }));
  const reasons = checkEligibility(s);
  const ok = reasons.length === 0;

  return (
    <div className={`lab${ok ? " is-ok" : ""}`}>
      <div className="lab__form">
        <h3>A sample student</h3>
        <fieldset>
          <legend>Branch</legend>
          <div className="lab__chips">
            {["Computer", "IT", "E&TC", "Mechanical"].map((b) => (
              <label key={b}><input type="radio" name="lab-branch" checked={s.branch === b} onChange={() => put("branch")(b)} /><span>{b}</span></label>
            ))}
          </div>
        </fieldset>
        <Slider label="Average CGPA" min={5} max={10} step={0.1} value={s.cgpa} onChange={put("cgpa")} format={(v) => v.toFixed(1)} />
        <Slider label="HSC percentage" min={40} max={100} step={1} value={s.hsc} onChange={put("hsc")} format={(v) => `${v}%`} />
        <Slider label="Live backlogs" min={0} max={4} step={1} value={s.backlogs} onChange={put("backlogs")} />
      </div>
      <div className="lab__out">
        <div>
          <p className="ui__name">Sample drive: Graduate Engineer</p>
          <p className="small muted">Computer, IT or E&amp;TC. CGPA 7.0, HSC 60%, no live backlogs.</p>
        </div>
        <div role="status">
          <Motion.p key={String(ok)} className="lab__verdict" initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 320, damping: 18 }}>
            {ok ? "Eligible" : "Not eligible"}
          </Motion.p>
          <ul>
            <AnimatePresence initial={false} mode="popLayout">
              {(ok ? ["Every criterion is met. You can apply."] : reasons).map((r) => (
                <Motion.li key={r} layout initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
                  <Tick no={!ok} />{r}
                </Motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </div>
      </div>
    </div>
  );
}
