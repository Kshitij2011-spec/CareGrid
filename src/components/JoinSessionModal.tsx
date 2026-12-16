import { useEffect, useState, type FormEvent } from "react";
import { X, KeyRound } from "lucide-react";
import { api } from "../../convex/_generated/api";
import { convexHttp } from "../lib/convexClient";
import { extractSecretFromInput, routeForRole, storeSecret } from "../lib/auth";
import type { CareGridSnapshot } from "../types/caregrid";

interface JoinSessionModalProps {
  open: boolean;
  onClose: () => void;
  onJoined: (path: string) => void;
}

export function JoinSessionModal({ open, onClose, onJoined }: JoinSessionModalProps) {
  const [value, setValue] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !submitting) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose, submitting]);

  if (!open) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    const secret = extractSecretFromInput(value);
    if (!secret) {
      setError("Enter a valid CareGrid invitation link or 64-character access code.");
      return;
    }

    setSubmitting(true);
    try {
      const snap = (await convexHttp.query(api.demo.snapshot, {
        secret,
      })) as CareGridSnapshot | null;

      if (!snap) {
        setError("This invitation is invalid, expired, or has been revoked.");
        setSubmitting(false);
        return;
      }

      if (snap.role === "Crew") {
        window.location.assign(`/design-system/field-home.html#join=${secret}`);
        return;
      }

      storeSecret(secret);
      onClose();
      onJoined(routeForRole(snap.role));
    } catch {
      setError("Could not verify this invitation with the simulation server. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="join-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="modal-sheet">
        <div className="modal-header">
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <span
              className="role-icon-box"
              style={{ width: 38, height: 38, borderRadius: 12, border: 0, background: "var(--blue-soft)", color: "var(--blue)" }}
            >
              <KeyRound size={18} strokeWidth={1.75} />
            </span>
            <div>
              <h2 id="join-modal-title">Join an existing session</h2>
              <p className="cg-subtle" style={{ margin: "2px 0 0", fontSize: 13 }}>
                Paste a Studio invitation link or role access code.
              </p>
            </div>
          </div>
          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label="Close invitation sheet"
            disabled={submitting}
          >
            <X size={17} strokeWidth={2} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div className="apple-grouped-list" style={{ paddingTop: 10 }}>
            <label htmlFor="join-secret-input" className="cg-label" style={{ marginBottom: 0 }}>
              Invitation link or access code
            </label>
            <input
              id="join-secret-input"
              className="cg-input"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="https://.../run#join=... or 64-character hex code"
              autoComplete="off"
              autoFocus
            />
          </div>

          {error && (
            <div className="apple-notice-card apple-notice-card--red" role="alert">
              <span style={{ fontSize: "14px", fontWeight: 500 }}>{error}</span>
            </div>
          )}

          <p className="cg-subtle" style={{ margin: 0, paddingInline: 6 }}>
            Access is scoped to the invited role and stored only for this browser tab.
          </p>

          <div className="apple-alert-actions">
            <button type="button" className="apple-alert-btn apple-alert-btn--cancel" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="apple-alert-btn apple-alert-btn--primary" disabled={submitting}>
              {submitting ? "Verifying…" : "Continue"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
