import { Link } from "react-router-dom";
import logo from "../../assets/LightLogo.png";
import SocialIcon from "../art/SocialIcon";
import { EMAIL, NAV, SOCIAL } from "../data/site";

const HELP = [
  { to: "/resources#guides", label: "Guides" },
  { to: "/resources#faq", label: "FAQs" },
  { to: "/privacy", label: "Privacy and terms" },
  { to: "/login", label: "Sign in" },
];

export default function Footer() {
  return (
    <footer className="foot">
      <div className="wrap">
        <div className="foot__grid">
          <div className="foot__about">
            <Link to="/" className="logo"><img src={logo} alt="" width="40" height="40" />TRACKTNP</Link>
            <p>Training and placement management for colleges, coordinators, volunteers and students.</p>
            <div className="foot__social">
              {SOCIAL.map((s) => (
                <a key={s.id} href={s.href} aria-label={s.label} target="_blank" rel="noreferrer"><SocialIcon id={s.id} /></a>
              ))}
            </div>
          </div>
          <nav aria-label="Explore">
            <h2>Explore</h2>
            <ul>{NAV.slice(0, 4).map((n) => <li key={n.to}><Link to={n.to}>{n.label}</Link></li>)}</ul>
          </nav>
          <nav aria-label="Help">
            <h2>Help</h2>
            <ul>{HELP.map((n) => <li key={n.to}><Link to={n.to}>{n.label}</Link></li>)}</ul>
          </nav>
          <div className="foot__talk">
            <h2>Talk to us</h2>
            <a className="foot__mail" href={`mailto:${EMAIL}`}>{EMAIL}</a><br />
            <Link className="textlink" to="/contact">Contact page</Link>
          </div>
        </div>
        <div className="foot__base">
          <span>© {new Date().getFullYear()} TRACKTNP. All rights reserved.</span>
          <span>An Incorbis product</span>
        </div>
      </div>
      <svg className="foot__mark" viewBox="0 0 1000 158" aria-hidden="true">
        <defs><linearGradient id="foot-ink" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#465fff" /><stop offset="1" stopColor="#7592ff" stopOpacity="0.35" /></linearGradient></defs>
        <text x="500" y="152" textAnchor="middle" textLength="960" lengthAdjust="spacingAndGlyphs" fontSize="205" fontWeight="700" fill="url(#foot-ink)">TRACKTNP</text>
      </svg>
    </footer>
  );
}
