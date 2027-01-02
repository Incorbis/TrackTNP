import { Link, Navigate } from "react-router-dom";
import { motion as Motion } from "motion/react";
import { useAuth } from "../../Utils/context/AuthContext";
import IsoAscent from "../art/IsoAscent";
import Button from "../ui/Button";
import { homeFor } from "../data/site";
import usePageMeta from "../data/usePageMeta";
import "../styles/login.css";

const PATHS = [
  ["Students", "Your placement cell adds you with your PRN, college and department. Ask them for your sign-in details, then complete your profile the first time you sign in."],
  ["Coordinators and volunteers", "Your TrackTNP administrator creates your account and sets what you can see."],
  ["Colleges and universities", "Not on TrackTNP yet? Talk to us and we will help you set up your campus."],
];

/**
 * The API has no registration endpoint: accounts are created by an
 * administrator. This page says so instead of showing a form that cannot work.
 */
export default function Signup() {
  usePageMeta("Get started", "How to get a TrackTNP account as a student, coordinator, volunteer or institution.");
  const { user } = useAuth();
  if (user) return <Navigate to={homeFor(user)} replace />;

  return (
    <section className="login">
      <div className="login__form">
        <Motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }}>
          <h1 className="display">Get started</h1>
          <p className="lead">TrackTNP accounts are created by your institution, so there is no form to fill in here.</p>
          <dl className="signup__paths">
            {PATHS.map(([who, how]) => <div key={who}><dt>{who}</dt><dd>{how}</dd></div>)}
          </dl>
          <div className="btn-row">
            <Button to="/contact" arrow>Bring it to your campus</Button>
          </div>
          <p className="login__help">Already have an account? <Link to="/login">Sign in</Link></p>
        </Motion.div>
      </div>
      <div className="login__art"><IsoAscent delay={0.1} /></div>
    </section>
  );
}
