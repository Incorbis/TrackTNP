import { useId } from "react";

/** Labelled control with an error message wired up for assistive tech. */
export default function Field({ label, error, as = "input", children, ...rest }) {
  const Control = as;
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <Control
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-err` : undefined}
        {...rest}
      >
        {children}
      </Control>
      {error && <span className="field__err" id={`${id}-err`}>{error}</span>}
    </div>
  );
}
