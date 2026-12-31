import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion as Motion } from "motion/react";
import { Eye, EyeOff } from "lucide-react";
import { apiClient } from "../../Utils/api/client";
import { useAuth } from "../../Utils/context/AuthContext";
import IsoAscent from "../art/IsoAscent";
import Button from "../ui/Button";
import Field from "../ui/Field";
import { DASHBOARD_BY_ROLE } from "../data/site";
import usePageMeta from "../data/usePageMeta";
import "../styles/login.css";

function messageFor(error) {
  if (error.response?.data?.detail) return error.response.data.detail;
  if (error.response) return "Sign-in failed because of a server problem. Try again in a few minutes.";
  return "TrackTNP could not be reached. Check your connection and try again.";
}

export default function Login() {
  usePageMeta("Sign in", "Sign in to your TrackTNP dashboard.");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const { login } = useAuth();

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const { data } = await apiClient.post("/auth/login/", { email, password });
      login(data, remember);
      // Students finish their profile before they reach the dashboard.
      if (data.user.role === "student" && !data.user.is_verified) navigate("/firstlogin");
      else navigate(DASHBOARD_BY_ROLE[data.user.role] || "/");
    } catch (err) {
      setError(messageFor(err));
      setBusy(false);
    }
  };

  return (
    <section className="login">
      <div className="login__form">
        <Motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }}>
          <h1 className="display">Welcome back</h1>
          <p className="lead">One sign-in for every role. We&rsquo;ll take you to the right dashboard.</p>
          <form onSubmit={submit}>
            <Field label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            <div className="login__pw">
              <Field label="Password" type={visible ? "text" : "password"} autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
              <button type="button" aria-label={visible ? "Hide password" : "Show password"} onClick={() => setVisible(!visible)}>
                {visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
              </button>
            </div>
            <label className="login__keep"><input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> Keep me signed in</label>
            <div role="alert">{error && <p className="login__error">{error}</p>}</div>
            <Button type="submit" disabled={busy} arrow={!busy}>{busy ? "Signing in" : "Sign in"}</Button>
          </form>
          <p className="small muted login__help">Accounts and password changes are handled by your placement cell or administrator. <Link to="/resources">Get help</Link></p>
        </Motion.div>
      </div>
      <div className="login__art"><IsoAscent delay={0.1} /></div>
    </section>
  );
}
