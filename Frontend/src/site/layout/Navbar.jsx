import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { AnimatePresence, motion as Motion } from "motion/react";
import { useAuth } from "../../Utils/context/AuthContext";
import logo from "../../assets/LightLogo.png";
import Button from "../ui/Button";
import { DASHBOARD_BY_ROLE, homeFor, NAV } from "../data/site";

export default function Navbar() {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const [stuck, setStuck] = useState(false);
  const [open, setOpen] = useState(false);
  const [hovered, setHovered] = useState(null);
  const toggle = useRef(null);

  useEffect(() => {
    const onScroll = () => setStuck(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      toggle.current?.focus();
    };
    const desktop = window.matchMedia("(min-width: 1024px)");
    const onDesktop = () => desktop.matches && setOpen(false);
    document.documentElement.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    desktop.addEventListener("change", onDesktop);
    return () => {
      document.documentElement.style.overflow = "";
      window.removeEventListener("keydown", onKey);
      desktop.removeEventListener("change", onDesktop);
    };
  }, [open]);

  const signedIn = Boolean(user && DASHBOARD_BY_ROLE[user.role]);
  const current = NAV.find((n) => pathname.startsWith(n.to))?.to;
  const pillOn = hovered ?? current;

  return (
    <>
      <header className={`nav${stuck ? " is-stuck" : ""}${open ? " is-open" : ""}`}>
        <div className="nav__bar">
          <Link to="/" className="logo" aria-label="TrackTNP home">
            <img src={logo} alt="" width="40" height="40" />
            TRACKTNP
          </Link>
          <nav className="nav__links" aria-label="Main" onPointerLeave={() => setHovered(null)}>
            {NAV.map((item) => (
              <NavLink key={item.to} to={item.to} onPointerEnter={() => setHovered(item.to)}>
                {pillOn === item.to && (
                  <Motion.span layoutId="nav-pill" className="nav__pill" transition={{ type: "spring", stiffness: 420, damping: 34 }} />
                )}
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="nav__end">
            <span className="nav__contact"><Button to="/contact" variant="quiet" small>Contact</Button></span>
            {signedIn ? <Button to={homeFor(user)} small>Open dashboard</Button> : (
              <>
                <Button to="/login" variant="quiet" small>Sign in</Button>
                <span className="nav__start"><Button to="/signup" small>Get started</Button></span>
              </>
            )}
            <button
              ref={toggle} type="button" className="nav__toggle"
              aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="site-menu"
              onClick={() => setOpen(!open)}
            >
              <span /><span />
            </button>
          </div>
        </div>
      </header>
      <AnimatePresence>
        {open && (
          <Motion.div
            id="site-menu" className="menu"
            initial={{ opacity: 0, y: -24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -24 }}
            transition={{ duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }}
          >
            <nav className="menu__list" aria-label="Mobile">
              {[...NAV, { to: "/contact", label: "Contact" }].map((item) => (
                <NavLink key={item.to} to={item.to}>{item.label}</NavLink>
              ))}
            </nav>
            {signedIn ? <Button to={homeFor(user)} arrow>Open dashboard</Button> : (
              <div className="menu__account">
                <Button to="/signup" arrow>Get started</Button>
                <Button to="/login" variant="quiet">Sign in</Button>
              </div>
            )}
          </Motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
