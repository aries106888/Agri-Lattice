import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, FormEvent, InputHTMLAttributes, ReactNode } from "react";
import { Icon } from "./icons";
import type { IconName } from "./icons";

export type AuthMode = "signin" | "signup" | "forgot" | "reset";

const COPY: Record<AuthMode, { title: string; sub: string; cta: string }> = {
  signin: {
    title: "Welcome back!",
    sub: "Log in to continue your journey.",
    cta: "Log in",
  },
  signup: {
    title: "Create your account",
    sub: "Start with one block — scale the whole cooperative.",
    cta: "Create account",
  },
  forgot: {
    title: "Forgot password?",
    sub: "Enter the email tied to your farm and we'll send a reset link.",
    cta: "Send reset link",
  },
  reset: {
    title: "Set a new password",
    sub: "Choose a strong password you haven't used before.",
    cta: "Update password",
  },
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function strengthOf(pw: string) {
  const checks = [
    pw.length >= 8,
    /[A-Z]/.test(pw) && /[a-z]/.test(pw),
    /\d/.test(pw),
    /[^A-Za-z0-9]/.test(pw),
  ];
  const score = checks.filter(Boolean).length;
  const label = ["Too short", "Weak", "Fair", "Good", "Strong"][score];
  const tone = score <= 1 ? "low" : score === 2 ? "mid" : score === 3 ? "good" : "strong";
  return { score, label, tone };
}

function Field({
  label,
  icon,
  error,
  trailing,
  ...input
}: {
  label: string;
  icon: IconName;
  error?: string;
  trailing?: ReactNode;
} & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={`field ${error ? "has-error" : ""}`}>
      <span className="field__label">{label}</span>
      <span className="field__control">
        <Icon name={icon} className="field__icon" />
        <input
          className="field__input"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${input.id}-error` : undefined}
          {...input}
        />
        {trailing}
      </span>
      {error && (
        <span className="field__error" id={`${input.id}-error`} role="alert">
          {error}
        </span>
      )}
    </label>
  );
}

export default function AuthPage({
  mode,
  onAuth,
}: {
  mode: AuthMode;
  onAuth: (name: string) => void;
}) {
  const [values, setValues] = useState({
    name: "",
    farm: "",
    email: "",
    password: "",
    confirm: "",
    remember: true,
    terms: false,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showPw, setShowPw] = useState(false);
  const [status, setStatus] = useState<"idle" | "loading" | "done">("idle");
  const [socialNote, setSocialNote] = useState<string | null>(null);
  const timer = useRef<number | null>(null);

  const strength = strengthOf(values.password);
  const copy = COPY[mode];

  useEffect(() => {
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, []);

  const set = (key: keyof typeof values) => (e: ChangeEvent<HTMLInputElement>) => {
    const value = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setValues((v) => ({ ...v, [key]: value }) as typeof v);
    if (errors[key]) setErrors((err) => ({ ...err, [key]: "" }));
    setSocialNote(null);
  };

  const validate = () => {
    const next: Record<string, string> = {};
    if (mode === "signup" && !values.name.trim()) next.name = "Tell us your name.";
    if (mode === "signup" && !values.farm.trim()) next.farm = "Add the farm or cooperative name.";

    if (mode !== "reset" && !EMAIL_RE.test(values.email.trim())) {
      next.email = "Enter a valid email address.";
    }

    if (mode === "signin" && !values.password) {
      next.password = "Enter your password.";
    }

    if (mode === "signup" || mode === "reset") {
      if (strength.score < 2) next.password = "Use 8+ characters with a number.";
      if (values.password && values.confirm !== values.password) {
        next.confirm = "Passwords don't match yet.";
      }
      if (mode === "reset" && !values.confirm) next.confirm = "Re-enter the new password.";
    }

    if (mode === "signup" && !values.terms) {
      next.terms = "Please accept the data and privacy terms.";
    }

    return next;
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (status !== "idle") return;

    const next = validate();
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setStatus("loading");
    timer.current = window.setTimeout(() => {
      setStatus("done");
      if (mode === "signin" || mode === "signup") {
        const display = values.name.trim() || values.email.split("@")[0];
        onAuth(display);
      }
    }, 950);
  };

  const enter = () => {
    window.location.hash = "#twin";
    window.setTimeout(() => {
      document.getElementById("twin")?.scrollIntoView({ behavior: "smooth" });
    }, 120);
  };

  const google = () => {
    setSocialNote("Google sign-in isn't connected in this demo. Use the form instead.");
  };

  const resetDoneCopy =
    mode === "forgot"
      ? {
          title: "Check your inbox",
          text: `If an account exists for ${values.email}, a reset link is on its way. (Demo only — no email is sent.)`,
        }
      : mode === "reset"
        ? {
            title: "Password updated",
            text: "Your new password is set. Log in to pick up where you left off.",
          }
        : mode === "signup"
          ? {
              title: "Account created",
              text: "Your farm is provisioned with a demo twin, a solar node and a ledger. Welcome to AgriLattice.",
            }
          : {
              title: "You're in",
              text: "Your demo session is active. The field twin is ready when you are.",
            };

  return (
    <div className="auth">
      <aside className="auth__visual">
        <div className="auth__photo" />
        <span className="auth__veil" />
        <span className="auth__grain" />

        <a className="auth__brand" href="#overview">
          <span className="auth__brandmark"><Icon name="leaf" /></span>
          <span>AgriLattice</span>
        </a>

        <div className="auth__visual-copy">
          <span className="auth__leaf"><Icon name="leaf" /></span>
          <h2>
            Growing
            <br />a better
            <br />
            <em>tomorrow</em>
          </h2>
          <span className="auth__underline" />
          <p>
            Smart sensing for modern smallholder farming. Monitor every plant,
            track soil molecules and act before pests or disease spread.
          </p>
        </div>

        <div className="auth__features">
          <div>
            <Icon name="scan" />
            <b>Smart farming</b>
            <span>Data-driven decisions</span>
          </div>
          <div>
            <Icon name="leaf" />
            <b>Crop health</b>
            <span>Monitor &amp; protect</span>
          </div>
          <div>
            <Icon name="chart" />
            <b>Better yield</b>
            <span>Grow more, waste less</span>
          </div>
        </div>

        <div className="auth__ticker" aria-hidden="true">
          <div className="auth__ticker-track">
            {[0, 1].map((n) => (
              <span key={n}>
                Soil molecules <i /> Motion sensing <i /> Disease radar <i />
                Per-plant triage <i /> Offline-first <i />
              </span>
            ))}
          </div>
        </div>

        <span className="auth__particle auth__particle--1" />
        <span className="auth__particle auth__particle--2" />
        <span className="auth__particle auth__particle--3" />
        <span className="auth__particle auth__particle--4" />
        <span className="auth__particle auth__particle--5" />
      </aside>

      <main className="auth__panel">
        <div className="auth__top">
          <a className="auth__back" href="#overview">
            <Icon name="arrowLeft" /> Back to site
          </a>
          <span className="auth__locale"><Icon name="globe" /> EN · Kenya</span>
        </div>

        <div className="auth__inner">
          <div className="auth__mark"><Icon name="leaf" /></div>
          <h1 className="auth__wordmark">AgriLattice</h1>
          <p className="auth__tagline">Connect. Cultivate. Thrive.</p>
          <span className="auth__rule" />

          {status === "done" ? (
            <div className="auth__success">
              <span className="auth__check">
                <svg viewBox="0 0 52 52" aria-hidden="true">
                  <circle cx="26" cy="26" r="24" />
                  <path d="M15 27l7.5 7.5L38 19" />
                </svg>
              </span>
              <h2>{resetDoneCopy.title}</h2>
              <p>{resetDoneCopy.text}</p>
              {mode === "signin" || mode === "signup" ? (
                <button className="auth__submit" onClick={enter}>
                  Open the field twin <Icon name="arrowRight" />
                </button>
              ) : mode === "reset" ? (
                <a className="auth__submit" href="#/signin">
                  Continue to sign in <Icon name="arrowRight" />
                </a>
              ) : (
                <button
                  className="auth__submit"
                  onClick={() => setStatus("idle")}
                >
                  Send another link <Icon name="arrowRight" />
                </button>
              )}
              {mode === "forgot" && (
                <a className="auth__switch-link" href="#/reset">
                  Open the reset screen (demo)
                </a>
              )}
              <a className="auth__switch-link" href="#overview">
                Back to the site
              </a>
            </div>
          ) : (
            <>
              <h2 className="auth__title">{copy.title}</h2>
              <p className="auth__sub">{copy.sub}</p>

              <form className="auth__form" onSubmit={submit} noValidate>
                {mode === "signup" && (
                  <div className="auth__grid">
                    <Field
                      id="name"
                      label="Full name"
                      icon="user"
                      placeholder="Amina Wanjiku"
                      autoComplete="name"
                      value={values.name}
                      onChange={set("name")}
                      error={errors.name}
                    />
                    <Field
                      id="farm"
                      label="Farm / cooperative"
                      icon="building"
                      placeholder="Green Ridge Farm"
                      autoComplete="organization"
                      value={values.farm}
                      onChange={set("farm")}
                      error={errors.farm}
                    />
                  </div>
                )}

                {mode !== "reset" && (
                  <Field
                    id="email"
                    label={mode === "signin" ? "Email or phone" : "Email address"}
                    icon="mail"
                    type="email"
                    inputMode="email"
                    placeholder="you@farm.co"
                    autoComplete="email"
                    value={values.email}
                    onChange={set("email")}
                    error={errors.email}
                  />
                )}

                {mode !== "forgot" && (
                  <Field
                    id="password"
                    label={mode === "reset" ? "New password" : "Password"}
                    icon="lock"
                    type={showPw ? "text" : "password"}
                    placeholder={mode === "signin" ? "Your password" : "8+ characters"}
                    autoComplete={mode === "signin" ? "current-password" : "new-password"}
                    value={values.password}
                    onChange={set("password")}
                    error={errors.password}
                    trailing={
                      <button
                        type="button"
                        className="field__toggle"
                        onClick={() => setShowPw((v) => !v)}
                        aria-label={showPw ? "Hide password" : "Show password"}
                      >
                        <Icon name={showPw ? "eyeOff" : "eye"} />
                      </button>
                    }
                  />
                )}

                {(mode === "signup" || mode === "reset") && values.password.length > 0 && (
                  <div className={`strength is-${strength.tone}`}>
                    <div className="strength__bars">
                      {[1, 2, 3, 4].map((n) => (
                        <i key={n} className={n <= strength.score ? "is-on" : ""} />
                      ))}
                    </div>
                    <span>{strength.label}</span>
                  </div>
                )}

                {(mode === "signup" || mode === "reset") && (
                  <Field
                    id="confirm"
                    label="Confirm password"
                    icon="lock"
                    type={showPw ? "text" : "password"}
                    placeholder="Repeat password"
                    autoComplete="new-password"
                    value={values.confirm}
                    onChange={set("confirm")}
                    error={errors.confirm}
                  />
                )}

                {mode === "signin" && (
                  <div className="auth__row">
                    <label className="remember">
                      <input
                        type="checkbox"
                        checked={values.remember}
                        onChange={set("remember")}
                      />
                      <span>Remember me</span>
                    </label>
                    <a className="auth__link" href="#/forgot">Forgot password?</a>
                  </div>
                )}

                {mode === "signup" && (
                  <label className="remember remember--terms">
                    <input type="checkbox" checked={values.terms} onChange={set("terms")} />
                    <span>
                      I agree to the <a href="#/signup">data &amp; privacy terms</a>.
                    </span>
                  </label>
                )}
                {errors.terms && (
                  <span className="field__error field__error--standalone" role="alert">
                    {errors.terms}
                  </span>
                )}

                <button className="auth__submit" type="submit" disabled={status === "loading"}>
                  {status === "loading" ? (
                    <>
                      <span className="auth__spinner" /> Working…
                    </>
                  ) : (
                    <>
                      {copy.cta} <Icon name="arrowRight" />
                    </>
                  )}
                </button>

                {mode === "signin" && (
                  <>
                    <div className="auth__divider"><span>or</span></div>
                    <div className="auth__social">
                      <button type="button" onClick={google}>
                        <span className="google-g">G</span> Continue with Google
                      </button>
                      <button type="button" onClick={google}>
                        <Icon name="mail" /> Continue with email OTP
                      </button>
                    </div>
                    {socialNote && (
                      <p className="auth__social-note" role="status">{socialNote}</p>
                    )}
                  </>
                )}

                <p className="auth__switch">
                  {mode === "signin" && (
                    <>New to AgriLattice? <a href="#/signup">Create an account</a></>
                  )}
                  {mode === "signup" && (
                    <>Already have an account? <a href="#/signin">Log in</a></>
                  )}
                  {mode === "forgot" && (
                    <>Remembered it? <a href="#/signin">Back to log in</a></>
                  )}
                  {mode === "reset" && (
                    <>Need a new link? <a href="#/forgot">Request another</a></>
                  )}
                </p>
              </form>
            </>
          )}

          <div className="auth__secure">
            <span className="auth__secure-icon"><Icon name="shield" /></span>
            <div>
              <b>Your data is secure with us</b>
              <p>Demo experience — form entries stay in your browser and are never uploaded.</p>
            </div>
            <Icon name="leaf" className="auth__secure-leaf" />
          </div>

          <p className="auth__legal">
            © 2026 AgriLattice · <a href="#overview">Privacy</a> · <a href="#overview">Terms</a>
          </p>
        </div>
      </main>
    </div>
  );
}
