import { useEffect, useState } from "react";
import { Check, Copy, ExternalLink, Link2, ShieldOff, X } from "lucide-react";
import { buildInviteUrl, generateSecret, sha256Hex } from "../lib/auth";
import type { FacilityId, RoleName, SnapshotGrantLink } from "../types/caregrid";

interface StudioInvitesModalProps {
  open: boolean;
  onClose: () => void;
  links: SnapshotGrantLink[];
  onInvite: (digest: string, role: Exclude<RoleName, "Presenter">, facility: FacilityId) => Promise<void>;
  onRevoke: (id: string) => Promise<void>;
}

interface GeneratedInvite {
  idLabel: string;
  role: Exclude<RoleName, "Presenter">;
  facility: FacilityId;
  url: string;
}

export function StudioInvitesModal({
  open,
  onClose,
  links,
  onInvite,
  onRevoke,
}: StudioInvitesModalProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [generated, setGenerated] = useState<GeneratedInvite[]>([]);
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [busy, open, onClose]);

  if (!open) return null;

  async function createLink(role: Exclude<RoleName, "Presenter">, facility: FacilityId, idLabel: string) {
    setError("");
    setBusy(true);
    try {
      const secret = generateSecret();
      const digest = await sha256Hex(secret);
      await onInvite(digest, role, facility);
      const url = buildInviteUrl(role, secret);
      setGenerated((prev) => [{ idLabel, role, facility, url }, ...prev]);
      try {
        await navigator.clipboard.writeText(url);
        setCopiedUrl(url);
        setTimeout(() => setCopiedUrl((c) => (c === url ? null : c)), 2500);
      } catch {
        // Clipboard optional when browser restricts focus
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create invite link.");
    } finally {
      setBusy(false);
    }
  }

  async function copy(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(url);
      setTimeout(() => setCopiedUrl((c) => (c === url ? null : c)), 2500);
    } catch {
      setError("Copy failed — select and copy the link manually.");
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="studio-invites-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <div className="modal-sheet" style={{ maxWidth: 540, background: "rgba(242, 242, 247, 0.96)" }}>
        <div className="modal-header">
          <div>
            <h2 id="studio-invites-title">Role invitation links</h2>
            <p className="cg-subtle" style={{ margin: "2px 0 0", fontSize: 13 }}>
              Presenter-only Studio controls. Maximum 12 grants per run; Family links expire in 30 minutes.
            </p>
          </div>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Close Studio invites">
            <X size={17} strokeWidth={2} />
          </button>
        </div>

        <div className="chip-row">
          <button
            type="button"
            className="apple-bordered-btn"
            style={{ fontSize: 15 }}
            disabled={busy}
            onClick={() => createLink("Crew", "A", "Ambulance crew (Field)")}
          >
            <Link2 size={15} strokeWidth={1.75} /> Invite Crew
          </button>
          {(["A", "B", "C"] as FacilityId[]).map((fac) => (
            <button
              key={fac}
              type="button"
              className="apple-bordered-btn"
              style={{ fontSize: 15 }}
              disabled={busy}
              onClick={() => createLink("Hospital", fac, `Hospital ${fac} (Receive)`)}
            >
              <Link2 size={15} strokeWidth={1.75} /> Invite Hospital {fac}
            </button>
          ))}
          <button
            type="button"
            className="apple-bordered-btn"
            style={{ fontSize: 15 }}
            disabled={busy}
            onClick={() => createLink("Dispatch", "B", "108 Operator (Dispatch)")}
          >
            <Link2 size={15} strokeWidth={1.75} /> Invite Dispatch
          </button>
          <button
            type="button"
            className="apple-bordered-btn"
            style={{ fontSize: 15 }}
            disabled={busy}
            onClick={() => createLink("Family", "B", "Family status (30 min)")}
          >
            <Link2 size={15} strokeWidth={1.75} /> Invite Family
          </button>
        </div>

        {error && (
          <div className="apple-notice-card apple-notice-card--red" role="alert">
            <span style={{ fontSize: 14, fontWeight: 500 }}>{error}</span>
          </div>
        )}

        {generated.length > 0 && (
          <div className="apple-section-group">
            <span className="apple-section-title">Created in this browser tab (copy now)</span>
            <div className="apple-grouped-list">
              {generated.map((item) => (
                <div key={item.url} className="apple-list-row" style={{ minHeight: 68, cursor: "default" }}>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontSize: 16, fontWeight: 600, color: "#000000" }}>{item.idLabel}</div>
                    <div
                      className="cg-subtle"
                      style={{ fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
                    >
                      {item.url}
                    </div>
                  </div>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="apple-small-btn apple-small-btn--primary"
                    style={{ textDecoration: "none" }}
                  >
                    <ExternalLink size={14} strokeWidth={1.75} />
                    Open
                  </a>
                  <button
                    type="button"
                    className={copiedUrl === item.url ? "apple-small-btn apple-small-btn--primary" : "apple-small-btn"}
                    onClick={() => copy(item.url)}
                  >
                    {copiedUrl === item.url ? <Check size={14} strokeWidth={2} /> : <Copy size={14} strokeWidth={1.75} />}
                    {copiedUrl === item.url ? "Copied" : "Copy"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="apple-section-group">
          <span className="apple-section-title">Active grants ({links.length})</span>
          <div className="apple-grouped-list">
            {links.length === 0 ? (
              <div className="apple-list-row" style={{ cursor: "default", color: "var(--text-secondary)" }}>
                No external role links issued yet.
              </div>
            ) : (
              links.map((link) => (
                <div key={link.id} className="apple-list-row" style={{ cursor: "default" }}>
                  <span style={{ fontSize: 16, fontWeight: 500 }}>
                    {link.role}
                    {link.role === "Hospital" && link.facility ? ` · Facility ${link.facility}` : ""}
                  </span>
                  <button
                    type="button"
                    className="apple-small-btn apple-small-btn--danger"
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true);
                      try {
                        await onRevoke(link.id);
                      } finally {
                        setBusy(false);
                      }
                    }}
                  >
                    <ShieldOff size={14} strokeWidth={1.75} /> Revoke
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
