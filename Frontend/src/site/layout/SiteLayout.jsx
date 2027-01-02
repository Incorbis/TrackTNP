import { Suspense, useEffect, useLayoutEffect, useRef } from "react";
import { preload } from "react-dom";
import { Outlet, useLocation } from "react-router-dom";
import { MotionConfig } from "motion/react";
import Navbar from "./Navbar";
import Footer from "./Footer";
import "@fontsource-variable/space-grotesk/wght.css";
import "@fontsource-variable/inter/wght.css";
import "@fontsource-variable/sofia-sans-semi-condensed/wght.css";
import displayFont from "@fontsource-variable/space-grotesk/files/space-grotesk-latin-wght-normal.woff2?url";
import bodyFont from "@fontsource-variable/inter/files/inter-latin-wght-normal.woff2?url";
import "../styles/tokens.css";
import "../styles/base.css";
import "../styles/type.css";
import "../styles/sections.css";
import "../styles/components.css";
import "../styles/shell.css";
import "../styles/art.css";

/** Frame for every public page. `bare` drops the footer for the sign-in and sign-up screens. */
export default function SiteLayout({ bare = false }) {
  const { pathname, hash } = useLocation();
  const main = useRef(null);
  const first = useRef(true);

  // The two faces above the fold; the accent face follows from CSS.
  for (const font of [displayFont, bodyFont]) preload(font, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });

  // A dashboard may have left its dark class on <html>; the public site is light only.
  useLayoutEffect(() => {
    document.documentElement.classList.remove("dark");
  }, []);

  useEffect(() => {
    if (hash) return undefined;
    window.scrollTo({ top: 0, behavior: "instant" });
    if (first.current) first.current = false;
    else main.current?.focus({ preventScroll: true });
    return undefined;
  }, [pathname, hash]);

  // Lazy pages mount after navigation, so wait for the anchor to exist.
  useEffect(() => {
    if (!hash) return undefined;
    let tries = 0;
    const timer = setInterval(() => {
      const target = document.getElementById(decodeURIComponent(hash.slice(1)));
      if (target) target.scrollIntoView();
      if (target || ++tries > 30) clearInterval(timer);
    }, 60);
    return () => clearInterval(timer);
  }, [pathname, hash]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="site">
        <a className="skip" href="#content">Skip to content</a>
        <Navbar />
        <main id="content" ref={main} tabIndex={-1}>
          <Suspense fallback={<div style={{ minHeight: "var(--screen)" }} aria-busy="true" />}>
            <Outlet />
          </Suspense>
        </main>
        {!bare && <Footer />}
      </div>
    </MotionConfig>
  );
}
