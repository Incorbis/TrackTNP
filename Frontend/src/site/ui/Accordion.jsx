import { useId, useState } from "react";
import { AnimatePresence, motion as Motion } from "motion/react";

export default function Accordion({ items, firstOpen = false, level = "h3" }) {
  const Heading = level;
  const [open, setOpen] = useState(firstOpen ? items[0]?.q : null);
  const base = useId();

  return (
    <div className="acc">
      {items.map((item, i) => {
        const isOpen = open === item.q;
        const id = `${base}-${i}`;
        return (
          <div className="acc__item" key={item.q}>
            <Heading>
              <button
                type="button"
                className="acc__btn"
                aria-expanded={isOpen}
                aria-controls={id}
                onClick={() => setOpen(isOpen ? null : item.q)}
              >
                {item.q}
                <span className="acc__sign" aria-hidden="true" />
              </button>
            </Heading>
            <div id={id}>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <Motion.div
                    className="acc__body"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }}
                  >
                    <p>{item.a}</p>
                  </Motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        );
      })}
    </div>
  );
}
