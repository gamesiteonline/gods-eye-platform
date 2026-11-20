import { useState } from "react";
import { ArrowRight, Link2, ShieldCheck } from "lucide-react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router-dom";
import { apiFetch, ApiRequestError } from "../lib/api";
import type { ShellContext } from "../components/AppShell";

export function InvitePage() {
  const { token = "" } = useParams();
  const navigate = useNavigate();
  const context = useOutletContext<ShellContext>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [accepted, setAccepted] = useState(false);

  async function acceptInvite() {
    setBusy(true);
    setError("");
    try {
      await apiFetch("/api/v1/invitations/redeem", { method: "POST", body: JSON.stringify({ token }) });
      setAccepted(true);
      await context.refreshAuth();
      await context.refreshOrganizations();
      window.setTimeout(() => navigate("/admin", { replace: true }), 900);
    } catch (caught) {
      setError(caught instanceof ApiRequestError ? caught.message : "The invitation could not be accepted.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="module-page auth-page" aria-labelledby="invite-title">
      <div className="auth-card invite-card">
        <div className="auth-icon"><Link2 size={18} /></div>
        <span className="eyebrow">ORGANIZATION INVITATION</span>
        <h1 id="invite-title">{accepted ? "Invitation accepted." : "Join a GOD'S EYE organization."}</h1>
        <p>{accepted ? "Your organization membership is active. Opening the administration workspace…" : "Operator invitations are single-use, expire after seven days, and can only be redeemed by the verified email address they were issued to."}</p>
        {error && <p className="form-message error" role="alert">{error}</p>}
        {!context.session?.configured && !context.isSessionLoading && <p className="auth-inline-warning">Authentication is not configured in the server runtime. Contact the project administrator.</p>}
        {context.isSessionLoading ? <p className="form-message">Checking your secure session…</p> : context.session?.user ? (
          <button className="auth-submit" type="button" disabled={busy || accepted} onClick={() => void acceptInvite()}>
            {accepted ? "MEMBERSHIP ACTIVE" : busy ? "VERIFYING INVITATION…" : "ACCEPT INVITATION"}
            <ArrowRight size={14} />
          </button>
        ) : (
          <Link className="primary-link-button" to={`/login?returnTo=${encodeURIComponent(`/invite/${token}`)}`}>Sign in or create an account <ArrowRight size={14} /></Link>
        )}
        <p className="auth-assurance"><ShieldCheck size={15} /> Email and organization membership are checked by the database before access is granted.</p>
        <Link className="auth-demo-link" to="/">Continue to the public demo instead</Link>
      </div>
    </section>
  );
}
