import { useRef } from "react";
import { motion as Motion, useReducedMotion, useScroll, useTransform } from "motion/react";

const TEXT = "A placement season usually lives in spreadsheets, group chats and notice boards. Lists drift apart. Deadlines slip past. *TrackTNP* puts every student, drive, round and offer on *one shared track*, so everyone sees the same season.";

// Words between asterisks are set in blue.
const WORDS = TEXT.split("*").flatMap((part, i) => part.trim().split(" ").filter(Boolean).map((word) => ({ word, blue: i % 2 === 1 })));

function Word({ word, blue, progress, range }) {
  const opacity = useTransform(progress, range, [0.16, 1]);
  return <>{/^[,.]/.test(word) ? "" : " "}<Motion.span className={blue ? "blue" : undefined} style={{ opacity }}>{word}</Motion.span></>;
}

/** The problem statement inks itself in as you scroll through it. */
export default function Manifesto() {
  const ref = useRef(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "end 0.5"] });
  return (
    <section className="section manifesto view view--feature">
      <div className="wrap">
        <p ref={ref} className="manifesto__text">
          <span className="sr-only">{TEXT.replaceAll("*", "")}</span>
          <span aria-hidden="true">
            {WORDS.map((w, i) => (
              <Word key={i} {...w} progress={scrollYProgress} range={reduced ? [-1, 0] : [i / WORDS.length, (i + 1.5) / WORDS.length]} />
            ))}
          </span>
        </p>
      </div>
    </section>
  );
}
