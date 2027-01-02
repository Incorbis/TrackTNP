import { useState } from "react";
import { AnimatePresence, motion as Motion } from "motion/react";
import { ArrowRight, Check, Copy, Mail } from "lucide-react";
import Kinetic from "../motion/Kinetic";
import Button from "../ui/Button";
import Field from "../ui/Field";
import SocialIcon from "../art/SocialIcon";
import { EMAIL, HOURS, SOCIAL } from "../data/site";
import usePageMeta from "../data/usePageMeta";
import "../styles/contact.css";

const TOPICS = ["Bring TrackTNP to our campus", "Help with an existing setup", "Something else"];
const EMPTY = { name: "", email: "", institution: "", message: "" };

function validate(form) {
  const errors = {};
  if (!form.name.trim()) errors.name = "Enter your name.";
  if (!form.email.trim()) errors.email = "Enter your email address.";
  else if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) errors.email = "Enter a full email address, like name@college.edu.";
  if (!form.message.trim()) errors.message = "Write a short message.";
  return errors;
}

/**
 * There is no contact endpoint in the API, so the form writes the email and
 * hands it to the visitor's own mail app. It never claims a message was sent.
 */
export default function Contact() {
  usePageMeta("Contact", "Talk to the TrackTNP team about bringing the platform to your campus, or get help with an existing setup.");
  const [topic, setTopic] = useState(TOPICS[0]);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [draft, setDraft] = useState(null);
  const [copy, setCopy] = useState("Copy message");

  const bind = (name) => ({
    name,
    value: form[name],
    error: errors[name],
    onChange: (event) => {
      setForm((prev) => ({ ...prev, [name]: event.target.value }));
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    },
  });

  const submit = (event) => {
    event.preventDefault();
    const found = validate(form);
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      event.currentTarget.elements[first]?.focus();
      return;
    }
    const body = [form.message.trim(), "", form.name.trim(), form.institution.trim(), form.email.trim()].filter((l, i) => i < 2 || l).join("\n");
    setCopy("Copy message");
    setDraft({ to: EMAIL, body });
    window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(topic)}&body=${encodeURIComponent(body)}`;
  };

  const copyDraft = async () => {
    try {
      await navigator.clipboard.writeText(`To: ${draft.to}\nSubject: ${topic}\n\n${draft.body}`);
      setCopy("Copied");
    } catch {
      setCopy("Copying is blocked. Select the text above.");
    }
  };

  return (
    <section className="opening contact view view--hero">
      <div className="wrap contact__grid">
        <div className="contact__side">
          <Kinetic lines={["Say hello,", { text: "or help.", blue: true }]} />
          <p className="lead">Tell us about your campus or the thing that isn&rsquo;t working. A person reads every message.</p>
          <dl>
            <div><dt>Email</dt><dd><a href={`mailto:${EMAIL}`}>{EMAIL}</a></dd></div>
            <div><dt>Hours</dt><dd>{HOURS}</dd></div>
          </dl>
          <div className="foot__social">{SOCIAL.map((s) => <a key={s.id} href={s.href} aria-label={s.label} target="_blank" rel="noreferrer"><SocialIcon id={s.id} /></a>)}</div>
        </div>

        <Motion.div className="letter" initial={{ opacity: 0, y: 70, rotate: 3 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ type: "spring", stiffness: 80, damping: 15, delay: 0.25 }}>
          <svg className="letter__stamp" viewBox="0 0 90 90" aria-hidden="true"><rect x="5" y="5" width="80" height="80" rx="4" fill="#e8edff" stroke="#fff" strokeWidth="7" strokeDasharray="7 6" /><path d="M20 66H36V50H52V34H68V22" fill="none" stroke="#465fff" strokeWidth="7" strokeLinejoin="round" strokeLinecap="round" /></svg>
          <AnimatePresence mode="wait" initial={false}>
            {draft ? (
              <Motion.div key="draft" className="letter__draft" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="status">
                <h2 className="title">Your email is ready to send</h2>
                <p>It should have opened in your mail app. Press send there to reach us. If nothing opened, copy the message and send it to <strong>{draft.to}</strong>.</p>
                <pre>{draft.body}</pre>
                <div className="btn-row">
                  <Button onClick={copyDraft}>{copy === "Copied" ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}{copy}</Button>
                  <Button variant="quiet" onClick={() => setDraft(null)}>Edit message</Button>
                </div>
              </Motion.div>
            ) : (
              <Motion.form key="form" noValidate onSubmit={submit} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <fieldset>
                  <legend>What is this about?</legend>
                  <div className="letter__topics">
                    {TOPICS.map((t) => <label key={t}><input type="radio" name="topic" checked={topic === t} onChange={() => setTopic(t)} /><span>{t}</span></label>)}
                  </div>
                </fieldset>
                <div className="letter__two">
                  <Field label="Name" autoComplete="name" {...bind("name")} />
                  <Field label="Email" type="email" autoComplete="email" {...bind("email")} />
                </div>
                <Field label="College or institution (optional)" autoComplete="organization" {...bind("institution")} />
                <Field label="Message" as="textarea" {...bind("message")} />
                <Button type="submit"><Mail aria-hidden="true" />Write the email<ArrowRight aria-hidden="true" /></Button>
                <p className="note">This opens a ready-written email in your own mail app. Nothing is sent or stored by this page.</p>
              </Motion.form>
            )}
          </AnimatePresence>
        </Motion.div>
      </div>
    </section>
  );
}
