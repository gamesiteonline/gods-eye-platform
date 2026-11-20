import { useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, KeyRound, ShieldCheck } from "lucide-react";
import { Link, useLocation, useNavigate, useOutletContext } from "react-router-dom";
import { apiFetch, ApiRequestError } from "../lib/api";
import type { ShellContext } from "../components/AppShell";

interface AuthActionResponse {
  user: { id: string; email: string } | null;
  emailConfirmationRequired?: boolean;
  message?: string;
  accepted?: boolean;
}

type FormMode = "sign-in" | "sign-up" | "recovery";

export function LoginPage() {
  const context = useOutletContext<ShellContext>();
  const location = useLocation();
  const navigate = useNavigate();
  const [mode, setMode] = useState<FormMode>("sign-in");
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const returnTo = new URLSearchParams(location.search).get("returnTo");
  const safeReturnTo = returnTo?.startsWith("/") && !returnTo.startsWith("//") ? returnTo : "/";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    setBusy(true);
    try {
      let result: AuthActionResponse;
      if (mode === "recovery") {
        result = await apiFetch<AuthActionResponse>("/api/v1/auth/password/recovery", {
          method: "POST",
          body: JSON.stringify({ email }),
        });
      } else if (mode === "sign-up") {
        result = await apiFetch<AuthActionResponse>("/api/v1/auth/sign-up", {
          method: "POST",
          body: JSON.stringify({ email, password, displayName }),
        });
      } else {
        result = await apiFetch<AuthActionResponse>("/api/v1/auth/sign-in", {
          method: "POST",
          body: JSON.stringify({ email, password }),
        });
      }

      if (mode === "recovery") {
        setNotice(result.message ?? "If the account exists, recovery instructions will be sent.");
      } else if (mode === "sign-up" && result.emailConfirmationRequired) {
        setNotice(result.message ?? "Check your email to confirm the account before signing in.");
      } else {
        await context.refreshAuth();
        navigate(safeReturnTo, { replace: true });
      }
    } catch (caught) {
      setError(caught instanceof ApiRequestError ? caught.message : "The request could not be completed. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (context.session?.user) {
    return (
      <section className="module-page auth-page" aria-labelledby="auth-title">
        <div className="auth-card">
          <span className="eyebrow">IDENTITY VERIFIED</span>
          <h1 id="auth-title">You are signed in.</h1>
          <p>Authenticated as <strong>{context.session.user.email}</strong>. Organization data remains protected by membership roles and database policies.</p>
          <div className="module-actions"><Link className="primary-link-button" to="/admin">Open organization console <ArrowRight size={14} /></Link></div>
        </div>
      </section>
    );
  }

  return (
    <section className="module-page auth-page" aria-labelledby="auth-title">
      <div className="auth-layout">
        <div className="auth-intro">
          <span className="eyebrow">GOD'S EYE · SECURE ACCESS</span>
          <h1 id="auth-title">{mode === "sign-up" ? "Create an operator account." : mode === "recovery" ? "Recover access." : "Sign in to your organization."}</h1>
          <p>The global demonstration remains available without signing in. Authentication is required only for organization data and administration.</p>
          <div className="auth-assurance"><ShieldCheck size={17} /><span>Sessions use secure, HTTP-only cookies. Role and organization boundaries are enforced by Supabase RLS.</span></div>
          <Link className="auth-demo-link" to="/"><ArrowLeft size={13} /> Return to global demo</Link>
        </div>

        <form className="auth-card" onSubmit={(event) => void submit(event)}>
          <div className="auth-card-heading">
            <div className="auth-icon"><KeyRound size={18} /></div>
            <div><span className="eyebrow">{mode === "recovery" ? "ACCOUNT RECOVERY" : "SUPABASE AUTH"}</span><h2>{mode === "sign-up" ? "Register" : mode === "recovery" ? "Reset password" : "Welcome back"}</h2></div>
          </div>
          {!context.session?.configured && !context.isSessionLoading && (
            <p className="auth-inline-warning" role="status">Authentication is not configured in the server runtime yet. Demo access still works.</p>
          )}
          {mode === "sign-up" && <label className="form-field"><span>DISPLAY NAME</span><input autoComplete="name" maxLength={80} value={displayName} onChange={(event) => setDisplayName(event.target.value)} /></label>}
          <label className="form-field"><span>EMAIL</span><input autoComplete="email" type="email" required maxLength={320} value={email} onChange={(event) => setEmail(event.target.value)} /></label>
          {mode !== "recovery" && <label className="form-field"><span>PASSWORD <small>8–128 characters</small></span><input autoComplete={mode === "sign-up" ? "new-password" : "current-password"} type="password" minLength={8} maxLength={128} required value={password} onChange={(event) => setPassword(event.target.value)} /></label>}
          {error && <p className="form-message error" role="alert">{error}</p>}
          {notice && <p className="form-message success" role="status">{notice}</p>}
          <button className="auth-submit" type="submit" disabled={busy || (!context.session?.configured && !context.isSessionLoading)}>
            {busy ? "PLEASE WAIT…" : mode === "sign-up" ? "CREATE ACCOUNT" : mode === "recovery" ? "SEND RECOVERY INSTRUCTIONS" : "SIGN IN"}
            {!busy && <ArrowRight size={14} />}
          </button>
          <div className="auth-switches">
            {mode === "sign-in" && <button type="button" onClick={() => { setMode("recovery"); setError(""); setNotice(""); }}>Forgot password?</button>}
            <button type="button" onClick={() => { setMode(mode === "sign-up" ? "sign-in" : "sign-up"); setError(""); setNotice(""); }}>
              {mode === "sign-up" ? "Already have an account? Sign in" : mode === "recovery" ? "Back to sign in" : "Create an account"}
            </button>
          </div>
          <p className="auth-footnote">Account confirmation and recovery delivery depend on the configured Supabase Auth email templates and redirect URL.</p>
        </form>
      </div>
    </section>
  );
}
