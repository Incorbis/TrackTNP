import { motion as Motion } from "motion/react";

/** Content rises into place once, when it first enters the viewport. */
export default function Reveal({ as = "div", delay = 0, y = 28, children, ...rest }) {
  const Tag = Motion[as];
  return (
    <Tag
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      transition={{ duration: 0.7, delay, ease: [0.2, 0.8, 0.2, 1] }}
      {...rest}
    >
      {children}
    </Tag>
  );
}
