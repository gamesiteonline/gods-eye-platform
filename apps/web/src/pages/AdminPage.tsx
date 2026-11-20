import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Clipboard, KeyRound, LogOut, RefreshCw, ShieldCheck, UserPlus, Users } from "lucide-react";
import { Link, useNavigate, useOutletContext } from "react-router-dom";
import { apiFetch, ApiRequestError } from "../lib/api";
import type { OrganizationAccess } from "../types";
import type { ShellContext } from "../components/AppShell";

interface OrganizationsResponse { organizations: OrganizationAccess[] }
interface MemberRecord {
  id: string;
  user_id: string;
  role: "admin" | "operator";
  status: "active" | "suspended";
  created_at: string;
  profile?: { email?: string; display_name?: string } | null;
}
interface MembersResponse { members: MemberRecord[] }
interface InvitationRecord {
  id: string;
  invited_email: string;
  role: "operator";
  expires_at: string;
  accepted_at: string | null;
  revoked_at: string | null;
  created_at: string;
}
interface InvitationsResponse { invitations: InvitationRecord[] }
interface AuditEvent {
  id: number;
  actor_user_id: string | null;
  action: string;
  resource_type: string;
  resource_id: string | null;
  details: Record<string, unknown>;
  occurred_at: string;
}
interface AuditResponse { events: AuditEvent[] }
interface CreatedInvitation {
  path: string;
  invitation: { invited_email: string; expires_at: string };
}

function friendlyError(caught: unknown): string {
  return caught instanceof ApiRequestError ? caught.message : "The request could not be completed.";
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

export function AdminPage() {
  const context = useOutletContext<ShellContext>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const userId = context.session?.user?.id;
  const [selectedOrganizationId, setSelectedOrganizationId] = useState("");
  const [organizationName, setOrganizationName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [createdInvitation, setCreatedInvitation] = useState<CreatedInvitation | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyKey, setBusyKey] = useState("");
  const [drafts, setDrafts] = useState<Record<string, { role: "admin" | "operator"; status: "active" | "suspended" }>>({});

  const organizationsQuery = useQuery({
    queryKey: ["organizations", userId],
    queryFn: () => apiFetch<OrganizationsResponse>("/api/v1/organizations"),
    enabled: Boolean(userId),
  });
  const organizations = organizationsQuery.data?.organizations ?? [];
  const access = organizations.find((item) => item.organization_id === selectedOrganizationId) ?? organizations[0];
  const organizationId = access?.organization_id ?? "";
  const canAdminister = access?.role === "admin" && access.status === "active";
  const membersQuery = useQuery({
    queryKey: ["org-members", userId, organizationId],
    queryFn: () => apiFetch<MembersResponse>(`/api/v1/organizations/${organizationId}/members`),
    enabled: Boolean(organizationId && canAdminister),
  });
  const invitationsQuery = useQuery({
    queryKey: ["org-invitations", userId, organizationId],
    queryFn: () => apiFetch<InvitationsResponse>(`/api/v1/organizations/${organizationId}/invitations`),
    enabled: Boolean(organizationId && canAdminister),
  });
  const auditQuery = useQuery({
    queryKey: ["org-audit", userId, organizationId],
    queryFn: () => apiFetch<AuditResponse>(`/api/v1/organizations/${organizationId}/audit`),
    enabled: Boolean(organizationId && canAdminister),
  });

  async function invalidateOrganizationData() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["organizations"] }),
      queryClient.invalidateQueries({ queryKey: ["org-members", userId, organizationId] }),
      queryClient.invalidateQueries({ queryKey: ["org-invitations", userId, organizationId] }),
      queryClient.invalidateQueries({ queryKey: ["org-audit", userId, organizationId] }),
    ]);
    await context.refreshAuth();
  }

  async function createOrganization(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(""); setNotice(""); setBusyKey("organization");
    try {
      const result = await apiFetch<{ organizationId: string }>("/api/v1/organizations", {
        method: "POST", body: JSON.stringify({ name: organizationName }),
      });
      setSelectedOrganizationId(result.organizationId);
      setOrganizationName("");
      await invalidateOrganizationData();
      setNotice("Organization created. Your account has administrator access.");
    } catch (caught) { setError(friendlyError(caught)); }
    finally { setBusyKey(""); }
  }

  async function saveMember(member: MemberRecord) {
    const draft = drafts[member.id] ?? { role: member.role, status: member.status };
    setError(""); setNotice(""); setBusyKey(`member-${member.id}`);
    try {
      await apiFetch(`/api/v1/organizations/${organizationId}/members/${member.id}`, {
        method: "PATCH", body: JSON.stringify(draft),
      });
      setDrafts((current) => { const next = { ...current }; delete next[member.id]; return next; });
      await invalidateOrganizationData();
      setNotice("Membership permissions updated.");
    } catch (caught) { setError(friendlyError(caught)); }
    finally { setBusyKey(""); }
  }

  async function removeMember(member: MemberRecord) {
    const label = member.profile?.email || member.user_id;
    if (!window.confirm(`Remove ${label} from this organization?`)) return;
    setError(""); setNotice(""); setBusyKey(`remove-${member.id}`);
    try {
      await apiFetch(`/api/v1/organizations/${organizationId}/members/${member.id}`, { method: "DELETE" });
      await invalidateOrganizationData();
      setNotice("Organization membership removed.");
    } catch (caught) { setError(friendlyError(caught)); }
    finally { setBusyKey(""); }
  }

  async function createInvitation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(""); setNotice(""); setCreatedInvitation(null); setBusyKey("invite");
    try {
      const result = await apiFetch<CreatedInvitation>(`/api/v1/organizations/${organizationId}/invitations`, {
        method: "POST", body: JSON.stringify({ email: inviteEmail }),
      });
      setCreatedInvitation(result);
      setInviteEmail("");
      await invalidateOrganizationData();
      setNotice("A single-use operator invitation was created. Copy and send the link yourself; no email was sent by this app.");
    } catch (caught) { setError(friendlyError(caught)); }
    finally { setBusyKey(""); }
  }

  async function revokeInvitation(invitation: InvitationRecord) {
    if (!window.confirm(`Revoke the invitation for ${invitation.invited_email}?`)) return;
    setError(""); setNotice(""); setBusyKey(`revoke-${invitation.id}`);
    try {
      await apiFetch(`/api/v1/organizations/${organizationId}/invitations/${invitation.id}`, { method: "DELETE" });
      await invalidateOrganizationData();
      setNotice("Invitation revoked.");
    } catch (caught) { setError(friendlyError(caught)); }
    finally { setBusyKey(""); }
  }

  async function signOut() {
    setError(""); setBusyKey("sign-out");
    try {
      await apiFetch("/api/v1/auth/sign-out", { method: "POST" });
      await context.refreshAuth();
      queryClient.removeQueries({ queryKey: ["organizations"] });
      queryClient.removeQueries({ queryKey: ["org-members"] });
      queryClient.removeQueries({ queryKey: ["org-invitations"] });
      queryClient.removeQueries({ queryKey: ["org-audit"] });
      queryClient.removeQueries({ queryKey: ["organization-locations"] });
      navigate("/login", { replace: true });
    } catch (caught) { setError(friendlyError(caught)); }
    finally { setBusyKey(""); }
  }

  async function copyInviteLink() {
    if (!createdInvitation) return;
    const url = `${window.location.origin}${createdInvitation.path}`;
    try {
      await navigator.clipboard.writeText(url);
      setNotice("Invitation link copied. Send it only to the invited email address.");
    } catch {
      setNotice("Select and copy the invitation link shown below; send it only to the invited email address.");
    }
  }

  if (context.isSessionLoading) return <section className="module-page admin-page"><p className="page-loading">Checking secure session…</p></section>;
  if (!context.session?.configured) {
    return (
      <section className="module-page admin-page">
        <header className="module-hero"><div><span className="eyebrow">PHASE 1 · IDENTITY</span><h1>Administration</h1><p>Real organization management is available after Supabase Auth is configured on the server.</p></div></header>
        <p className="auth-inline-warning">The public demo remains available. No account or database credentials are sent to the browser.</p>
      </section>
    );
  }
  if (!context.session.user) {
    return (
      <section className="module-page admin-page">
        <header className="module-hero"><div><span className="eyebrow">PHASE 1 · IDENTITY</span><h1>Administration</h1><p>Sign in to manage organization memberships, invitations and audit history.</p></div></header>
        <Link className="primary-link-button" to="/login?returnTo=/admin">Sign in securely <ArrowRight size={14} /></Link>
      </section>
    );
  }

  return (
    <section className="module-page admin-page" aria-labelledby="admin-title">
      <header className="module-hero admin-hero">
        <div><span className="eyebrow">PHASE 1 · DATABASE & AUTHENTICATION</span><h1 id="admin-title">Organization administration</h1><p>Tenant access, operator invitations and audit history are enforced by Supabase Auth, PostgreSQL row-level security and PostGIS-backed records.</p></div>
        <button className="secondary-action" type="button" onClick={() => void signOut()} disabled={Boolean(busyKey)}><LogOut size={13} /> {busyKey === "sign-out" ? "SIGNING OUT…" : "SIGN OUT"}</button>
      </header>

      <div className="admin-user-line"><ShieldCheck size={14} /><span>AUTHENTICATED AS</span><strong>{context.session.user.email}</strong><span className="auth-cookie-badge">HTTP-ONLY SESSION</span></div>
      {error && <p className="form-message error" role="alert">{error}</p>}
      {notice && <p className="form-message success" role="status">{notice}</p>}
      {organizationsQuery.isError && <p className="form-message error">{friendlyError(organizationsQuery.error)}</p>}
      {organizationsQuery.isLoading ? <p className="page-loading">Loading organization access…</p> : organizations.length === 0 ? (
        <div className="admin-create-card">
          <div className="admin-panel-heading"><div><span className="eyebrow">FIRST ORGANIZATION</span><h2>Create your organization</h2></div><Users size={18} /></div>
          <p>Your verified account becomes the first active administrator. Each account can bootstrap one organization; further members join through a one-time, email-matched invitation.</p>
          <form className="admin-inline-form" onSubmit={(event) => void createOrganization(event)}>
            <label className="form-field"><span>ORGANIZATION NAME</span><input minLength={2} maxLength={120} required value={organizationName} onChange={(event) => setOrganizationName(event.target.value)} /></label>
            <button className="auth-submit" type="submit" disabled={Boolean(busyKey)}>{busyKey === "organization" ? "CREATING…" : "CREATE ORGANIZATION"}<ArrowRight size={14} /></button>
          </form>
        </div>
      ) : (
        <>
          <div className="admin-toolbar">
            <label className="admin-org-select"><span>ORGANIZATION</span><select value={access?.organization_id ?? ""} onChange={(event) => setSelectedOrganizationId(event.target.value)}>
              {organizations.map((item) => <option key={item.organization_id} value={item.organization_id}>{item.organization?.name ?? "Organization"} · {item.role.toUpperCase()}</option>)}
            </select></label>
            <button className="secondary-action" type="button" onClick={() => void invalidateOrganizationData()} disabled={Boolean(busyKey)}><RefreshCw size={13} /> REFRESH</button>
          </div>

          {!canAdminister ? (
            <div className="admin-create-card"><div className="admin-panel-heading"><div><span className="eyebrow">OPERATOR ACCESS</span><h2>{access?.organization?.name ?? "Organization"}</h2></div><ShieldCheck size={18} /></div><p>Your account has operator access. Organization membership is active, but administration controls are restricted to administrators.</p></div>
          ) : (
            <div className="admin-grid">
              <section className="admin-panel admin-wide" aria-labelledby="members-title">
                <div className="admin-panel-heading"><div><span className="eyebrow">TENANT MEMBERSHIP</span><h2 id="members-title">Members & roles</h2></div><Users size={18} /></div>
                {membersQuery.isLoading ? <p className="page-loading">Loading members…</p> : membersQuery.isError ? <p className="form-message error">{friendlyError(membersQuery.error)}</p> : (
                  <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>MEMBER</th><th>ROLE</th><th>STATUS</th><th>JOINED</th><th>ACTIONS</th></tr></thead><tbody>
                    {(membersQuery.data?.members ?? []).map((member) => {
                      const draft = drafts[member.id] ?? { role: member.role, status: member.status };
                      const changed = draft.role !== member.role || draft.status !== member.status;
                      return <tr key={member.id}>
                        <td><strong>{member.profile?.display_name || member.profile?.email || "Organization member"}</strong><small>{member.profile?.email || member.user_id}</small></td>
                        <td><select aria-label={`Role for ${member.profile?.email ?? member.user_id}`} value={draft.role} onChange={(event) => setDrafts((current) => ({ ...current, [member.id]: { ...draft, role: event.target.value as "admin" | "operator" } }))}><option value="admin">Administrator</option><option value="operator">Operator</option></select></td>
                        <td><select aria-label={`Status for ${member.profile?.email ?? member.user_id}`} value={draft.status} onChange={(event) => setDrafts((current) => ({ ...current, [member.id]: { ...draft, status: event.target.value as "active" | "suspended" } }))}><option value="active">Active</option><option value="suspended">Suspended</option></select></td>
                        <td>{formatDate(member.created_at)}</td>
                        <td className="admin-row-actions"><button type="button" className="small-action" disabled={!changed || Boolean(busyKey)} onClick={() => void saveMember(member)}>{busyKey === `member-${member.id}` ? "SAVING…" : "SAVE"}</button><button type="button" className="small-action danger" disabled={Boolean(busyKey)} onClick={() => void removeMember(member)}>REMOVE</button></td>
                      </tr>;
                    })}
                  </tbody></table></div>
                )}
                <p className="admin-note">An organization always retains at least one active administrator. Operators cannot read administration or audit data.</p>
              </section>

              <section className="admin-panel" aria-labelledby="invite-title">
                <div className="admin-panel-heading"><div><span className="eyebrow">OPERATOR ONBOARDING</span><h2 id="invite-title">Invite an operator</h2></div><UserPlus size={18} /></div>
                <form className="admin-invite-form" onSubmit={(event) => void createInvitation(event)}><label className="form-field"><span>VERIFIED EMAIL ADDRESS</span><input type="email" autoComplete="email" maxLength={320} required value={inviteEmail} onChange={(event) => setInviteEmail(event.target.value)} /></label><button className="auth-submit" type="submit" disabled={Boolean(busyKey)}>{busyKey === "invite" ? "CREATING…" : "CREATE SECURE LINK"}<ArrowRight size={14} /></button></form>
                {createdInvitation && <div className="invite-link-panel"><span className="eyebrow">ONE-TIME · EXPIRES {formatDate(createdInvitation.invitation.expires_at)}</span><input aria-label="New operator invitation link" readOnly value={`${window.location.origin}${createdInvitation.path}`} onFocus={(event) => event.currentTarget.select()} /><button type="button" className="small-action" onClick={() => void copyInviteLink()}><Clipboard size={12} /> COPY LINK</button></div>}
                <p className="admin-note">The link is stored as a hash, expires within seven days, and only the matching confirmed email can redeem it. GOD'S EYE does not send invitation email yet.</p>
              </section>

              <section className="admin-panel" aria-labelledby="invites-title">
                <div className="admin-panel-heading"><div><span className="eyebrow">INVITATION REGISTER</span><h2 id="invites-title">Recent invitations</h2></div><KeyRound size={17} /></div>
                {invitationsQuery.isLoading ? <p className="page-loading">Loading invitations…</p> : <div className="admin-list">{(invitationsQuery.data?.invitations ?? []).map((invitation) => <div className="admin-list-row" key={invitation.id}><div><strong>{invitation.invited_email}</strong><small>{invitation.accepted_at ? `Accepted ${formatDate(invitation.accepted_at)}` : invitation.revoked_at ? "Revoked" : `Expires ${formatDate(invitation.expires_at)}`}</small></div>{!invitation.accepted_at && !invitation.revoked_at && <button type="button" className="small-action danger" disabled={Boolean(busyKey)} onClick={() => void revokeInvitation(invitation)}>{busyKey === `revoke-${invitation.id}` ? "REVOKING…" : "REVOKE"}</button>}</div>)}{(invitationsQuery.data?.invitations.length ?? 0) === 0 && <p className="empty-admin-list">No invitations issued yet.</p>}</div>}
              </section>

              <section className="admin-panel admin-wide" aria-labelledby="audit-title">
                <div className="admin-panel-heading"><div><span className="eyebrow">IMMUTABLE CHANGE HISTORY</span><h2 id="audit-title">Recent audit events</h2></div><ShieldCheck size={18} /></div>
                {auditQuery.isLoading ? <p className="page-loading">Loading audit history…</p> : auditQuery.isError ? <p className="form-message error">{friendlyError(auditQuery.error)}</p> : <div className="admin-list audit-list">{(auditQuery.data?.events ?? []).map((event) => <div className="admin-list-row" key={event.id}><div><strong>{event.action.toUpperCase()} · {event.resource_type}</strong><small>{event.actor_user_id ? `Actor ${event.actor_user_id.slice(0, 8)} · ` : "System · "}{formatDate(event.occurred_at)}</small></div><span className="audit-resource">{event.resource_id?.slice(0, 8) ?? "—"}</span></div>)}{(auditQuery.data?.events.length ?? 0) === 0 && <p className="empty-admin-list">No audited changes have been recorded yet.</p>}</div>}
                <p className="admin-note">This view returns the latest 50 organization events. Audit records are written by database triggers and are not directly editable by users.</p>
              </section>
            </div>
          )}
        </>
      )}
      <div className="admin-footer-note"><ShieldCheck size={13} /> Real organization data is protected by Supabase Auth, scoped roles and row-level security. <Link to="/">Public demo remains available.</Link></div>
    </section>
  );
}
