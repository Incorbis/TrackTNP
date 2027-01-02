import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { motion as Motion } from "motion/react";
import { Eye, EyeOff } from "lucide-react";
import { apiClient, SESSION_EXPIRED_KEY } from "../../Utils/api/client";
import { useAuth } from "../../Utils/context/AuthContext";
import IsoAscent from "../art/IsoAscent";
import Button from "../ui/Button";
import Field from "../ui/Field";
import { homeFor } from "../data/site";
import usePageMeta from "../data/usePageMeta";
import "../styles/login.css";

function validate({ email, password }) {
  const errors = {};
  if (!email.trim()) errors.email = "Enter your email address.";
  else if (!/^\S+@\S+\.\S+$/.test(email.trim())) errors.email = "Enter a full email address, like name@college.edu.";
  if (!password) errors.password = "Enter your password.";
  return errors;
}

function messageFor(error) {
  const detail = error.response?.data?.detail;
  if (typeof detail === "string" && error.response.status < 500) return detail;
  if (error.response) return "Sign-in failed because of a server problem. Try again in a few minutes.";
  return "TrackTNP could not be reached. Check your connection and try again.";
}

export default function Login() {
  usePageMeta("Sign in", "Sign in to your TrackTNP dashboard.");
  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [remember, setRemember] = useState(false);
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [googleNotice, setGoogleNotice] = useState(false);
  const [expired] = useState(() => sessionStorage.getItem(SESSION_EXPIRED_KEY) === "true");
  const { user, login } = useAuth();

  useEffect(() => sessionStorage.removeItem(SESSION_EXPIRED_KEY), []);

  // Covers a fresh sign-in and anyone who opens this page already signed in.
  if (user) return <Navigate to={homeFor(user)} replace />;

  const bind = (name) => ({
    name,
    value: form[name],
    error: errors[name],
    required: true,
    onChange: (event) => {
      setForm((prev) => ({ ...prev, [name]: event.target.value }));
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    },
  });

  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    setError("");
    const found = validate(form);
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      event.currentTarget.elements[first]?.focus();
      return;
    }
    setBusy(true);
    try {
      const { data } = await apiClient.post("/auth/login/", { email: form.email.trim(), password: form.password });
      login(data, remember);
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
          {expired && !error && <p className="login__note" role="status">Your session has expired. Sign in again to continue.</p>}
          <form onSubmit={submit} noValidate>
            <button
              type="button"
              className="login__google"
              onClick={() => setGoogleNotice(true)}
            >
              <svg viewBox="0 0 48 48" aria-hidden="true">
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
              </svg>
              Continue with Google
            </button>
            {googleNotice && (
              <p className="login__google-note" role="status">
                Google sign-in isn&rsquo;t available yet. Use your email and password below.
              </p>
            )}
            <p className="login__divider">or sign in with email</p>
            <Field label="Email" type="email" autoComplete="email" {...bind("email")} />
            <div className="login__pw">
              <Field label="Password" type={visible ? "text" : "password"} autoComplete="current-password" {...bind("password")} />
              <button type="button" aria-label={visible ? "Hide password" : "Show password"} onClick={() => setVisible(!visible)}>
                {visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
              </button>
            </div>
            <label className="login__keep"><input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> Keep me signed in</label>
            <div role="alert">{error && <p className="login__error">{error}</p>}</div>
            <Button type="submit" disabled={busy} arrow={!busy}>{busy ? "Signing in" : "Sign in"}</Button>
          </form>
          <p className="login__help">New to TrackTNP? <Link to="/signup">Get started</Link></p>
          <p className="small muted login__help">Forgot your password? It can&rsquo;t be reset here yet. Ask your placement cell or administrator to set a new one. <Link to="/resources#faq">Get help</Link></p>
        </Motion.div>
      </div>
      <div className="login__art"><IsoAscent delay={0.1} /></div>
    </section>
  );
}
