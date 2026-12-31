import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import Magnet from "../motion/Magnet";

/** Renders a router link, an external link or a button, depending on its props. */
export default function Button({ to, href, variant = "primary", small, arrow, magnetic, children, ...rest }) {
  const className = `btn btn--${variant}${small ? " btn--small" : ""}`;
  const body = (
    <>
      {children}
      {arrow && <ArrowRight aria-hidden="true" />}
    </>
  );
  let el;
  if (to) el = <Link to={to} className={className} {...rest}>{body}</Link>;
  else if (href) el = <a href={href} className={className} {...rest}>{body}</a>;
  else el = <button type="button" className={className} {...rest}>{body}</button>;
  return magnetic ? <Magnet>{el}</Magnet> : el;
}
