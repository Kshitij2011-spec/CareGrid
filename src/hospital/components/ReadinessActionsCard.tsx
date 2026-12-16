import { AlertTriangle, CheckCircle2, Eye, HelpCircle, XCircle } from "lucide-react";
import { formatClockIST } from "../../lib/routes";
import { HOSPITAL_REASONS, getRequestBadge, type ReadinessEvaluation } from "../helpers";
import type { ActiveRequest, ReasonValue } from "../../types/caregrid";

export interface ReplyDraftState {
  mode: "Limited" | "Unable";
  reason: ReasonValue | null;
  uid: string;
  eta: number | null;
  revision: number;
}

interface ReadinessActionsCardProps {
  req: ActiveRequest;
  revision: number;
  readiness: ReadinessEvaluation;
  busy: boolean;
  isOffline: boolean;
  draftReply: ReplyDraftState | null;
  onDraftChange: (next: ReplyDraftState | null) => void;
  onMarkSeen: () => Promise<void>;
  onSendReply: (value: string, reason?: ReasonValue) => Promise<void>;
}

export function ReadinessActionsCard({
  req,
  revision,
  readiness,
  busy,
  isOffline,
  draftReply,
  onDraftChange,
  onMarkSeen,
  onSendReply,
}: ReadinessActionsCardProps) {
  const reqEta = req.eta ?? null;
  const badge = getRequestBadge(req);

  return (
    <div className="apple-section-group">
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingInline: 16 }}>
        <span className="apple-section-title" style={{ paddingInline: 0 }}>
          1. Receipt &amp; 2. Receiving readiness
        </span>
        {req.seen !== null ? (
          <span className="cg-pill cg-pill--blue tabular">
            <Eye size={12} strokeWidth={2} /> Seen at {formatClockIST(req.seen)} IST
          </span>
        ) : (
          <span className="cg-pill cg-pill--neutral">Not yet marked seen</span>
        )}
      </div>

      <div className="apple-grouped-list">
        {/* Row 1: Acknowledge receipt (Seen) */}
        <div className="apple-list-row" style={{ cursor: "default", minHeight: 68, flexWrap: "wrap" }}>
          <div style={{ flex: 1, minWidth: 210 }}>
            <strong style={{ fontSize: 16, fontWeight: 600 }}>Acknowledge receipt</strong>
            <div className="cg-subtle" style={{ fontSize: 13 }}>
              Seen tells Dispatch and Crew you read the alert. It does not confirm readiness.
            </div>
          </div>
          <button
            type="button"
            className={req.seen !== null ? "apple-small-btn" : "apple-small-btn apple-small-btn--primary"}
            style={{ minHeight: 40, paddingInline: 14, fontSize: 14 }}
            disabled={busy || isOffline || req.seen !== null}
            onClick={onMarkSeen}
          >
            <Eye size={15} strokeWidth={1.75} />
            {req.seen !== null ? `Seen (${formatClockIST(req.seen)})` : "Mark as Seen"}
          </button>
        </div>

        {/* Row 2: Proposed window & current server answer */}
        <div className="apple-list-row" style={{ cursor: "default", minHeight: 68, flexWrap: "wrap" }}>
          <div style={{ flex: 1, minWidth: 210 }}>
            <strong style={{ fontSize: 16, fontWeight: 600 }}>Proposed arrival window</strong>
            <div className="cg-subtle tabular" style={{ fontSize: 13 }}>
              {readiness.readyWindow
                ? `${readiness.readyWindow} (±5 min around current ETA ${formatClockIST(reqEta)} IST)`
                : "Unavailable until an open route ETA is known"}
            </div>
            {req.responded !== undefined && (
              <div className="cg-subtle tabular" style={{ fontSize: 12, marginTop: 2 }}>
                Last hospital reply recorded at {formatClockIST(req.responded)} IST.
              </div>
            )}
          </div>
          <span className={`cg-pill cg-pill--${badge.tone}`}>
            <badge.Icon size={12} strokeWidth={2} /> {badge.label}
          </span>
        </div>
      </div>

      {readiness.blockedReason && (
        <div className="apple-notice-card apple-notice-card--blue" role="status">
          <AlertTriangle size={18} strokeWidth={1.75} style={{ flexShrink: 0, marginTop: 1 }} />
          <div style={{ fontSize: 13 }}>{readiness.blockedReason}</div>
        </div>
      )}

      {/* Explicit response buttons — Ready is never preselected */}
      <div className="apple-grouped-card" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div className="hosp-btn-row">
          <button
            type="button"
            className="apple-prominent-btn"
            disabled={busy || isOffline || !readiness.canConfirmReady}
            onClick={() => {
              onDraftChange(null);
              onSendReply("Ready");
            }}
          >
            <CheckCircle2 size={17} strokeWidth={1.75} />
            {readiness.readyWindow
              ? `Ready ${formatClockIST(reqEta! - 5)}–${formatClockIST(reqEta! + 5)}`
              : "Ready"}
          </button>

          <button
            type="button"
            className="apple-bordered-btn"
            disabled={busy || isOffline}
            onClick={() => {
              onDraftChange(null);
              onSendReply("Cannot confirm yet");
            }}
          >
            <HelpCircle size={17} strokeWidth={1.75} /> Cannot confirm yet
          </button>
        </div>

        <div className="hosp-btn-row">
          <button
            type="button"
            className="apple-bordered-btn"
            disabled={busy || isOffline}
            onClick={() =>
              onDraftChange({
                mode: "Limited",
                reason: null,
                uid: req.uid,
                eta: reqEta,
                revision,
              })
            }
          >
            Limited…
          </button>

          <button
            type="button"
            className="apple-destructive-btn"
            disabled={busy || isOffline}
            onClick={() =>
              onDraftChange({
                mode: "Unable",
                reason: null,
                uid: req.uid,
                eta: reqEta,
                revision,
              })
            }
          >
            <XCircle size={17} strokeWidth={1.75} /> Unable…
          </button>
        </div>

        {draftReply && (
          <div
            style={{
              marginTop: 4,
              padding: 14,
              borderRadius: 20,
              background: "#f2f2f7",
              display: "flex",
              flexDirection: "column",
              gap: 10,
            }}
            role="region"
            aria-label={`Select reason for ${draftReply.mode}`}
          >
            <div style={{ fontSize: 15, fontWeight: 600 }}>
              Select reason for &ldquo;{draftReply.mode}&rdquo;
            </div>
            <div className="ios-segmented-3">
              {HOSPITAL_REASONS.map((r) => (
                <button
                  key={r}
                  type="button"
                  className="ios-segment-btn"
                  aria-pressed={draftReply.reason === r}
                  onClick={() => onDraftChange({ ...draftReply, reason: r })}
                >
                  {r}
                </button>
              ))}
            </div>
            <div className="apple-alert-actions">
              <button
                type="button"
                className="apple-alert-btn apple-alert-btn--cancel"
                onClick={() => onDraftChange(null)}
                disabled={busy}
              >
                Cancel
              </button>
              <button
                type="button"
                className={`apple-alert-btn ${
                  draftReply.mode === "Unable" ? "apple-alert-btn--danger" : "apple-alert-btn--primary"
                }`}
                disabled={busy || isOffline || !draftReply.reason}
                onClick={() => {
                  const current = draftReply;
                  if (!current.reason) return;
                  onDraftChange(null);
                  onSendReply(current.mode, current.reason);
                }}
              >
                Send {draftReply.mode}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
