import { motion as Motion } from "motion/react";

const EASE = [0.2, 0.8, 0.2, 1];
const RISE = {
  hidden: { y: "112%" },
  shown: (delay) => ({ y: 0, transition: { duration: 0.9, ease: EASE, delay } }),
};

/**
 * Headline whose words rise out of a mask, one after another.
 * `lines` is an array of strings; a line given as { text, blue } is coloured.
 */
export default function Kinetic({ as = "h1", lines, className = "mega", delay = 0, onView = false }) {
  const Tag = as;
  const label = lines.map((l) => l.text ?? l).join(" ");
  let index = 0;
  // The wrapper is observed, not the words: a masked word never counts as in view.
  const trigger = onView
    ? { whileInView: "shown", viewport: { once: true, margin: "0px 0px -12% 0px" } }
    : { animate: "shown" };

  return (
    <Tag className={className}>
      <span className="sr-only">{label}</span>
      <Motion.span aria-hidden="true" style={{ display: "block" }} initial="hidden" {...trigger}>
        {lines.map((line) => {
          const text = line.text ?? line;
          return (
            <span key={text} className={`kin${line.blue ? " blue" : ""}`}>
              {text.split(" ").map((word) => {
                const i = index++;
                return (
                  <span key={word + i}>
                    <span className="kin__w">
                      <Motion.span variants={RISE} custom={delay + i * 0.07}>{word}</Motion.span>
                    </span>{" "}
                  </span>
                );
              })}
            </span>
          );
        })}
      </Motion.span>
    </Tag>
  );
}
