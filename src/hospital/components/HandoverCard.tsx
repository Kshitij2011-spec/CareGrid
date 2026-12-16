import { useState } from "react";
import { CheckCircle2, ShieldAlert, X } from "lucide-react";
import { FACILITY_META, formatClockIST } from "../../lib/routes";
import type { FacilityId } from "../../types/caregrid";

interface HandoverCardProps {
  facilityId: FacilityId;
  caseRef?: string;
  unit?: string;
  stage: string;
  beforeArrival: boolean;
  handoverRecorded?: {
    at: number;
    recipient: string;
    note?: string;
  };
  busy: boolean;
  isOffline: boolean;
  onHandover: () => Promise<void>;
  onReceivingIssue: () => Promise<void>;
}

export function HandoverCard({
  facilityId,
  caseRef,
  unit,
  stage,
  beforeArrival,
  handoverRecorded,
  busy,
  isOffline,
  onHandover,
  onReceivingIssue,
}: HandoverCardProps) {
  const [confirmIssue, setConfirmIssue] = useState(false);
  const meta = FACILITY_META[facilityId];

  return (
    <div className="apple-section-group">
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingInline: 16 }}>
        <span className="apple-section-title" style={{ paddingInline: 0 }}>
          3. Arrival &amp; handover
        </span>
        <span className="cg-pill cg-pill--neutral">{stage}</span>
      </div>

      <div className="apple-grouped-card" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {beforeArrival && (
          <p className="cg-subtle" style={{ margin: 0, fontSize: 14 }}>
            Handover and receiving issue actions unlock only after the ambulance arrives at {meta.name}.
          </p>
        )}

        {!beforeArrival && handoverRecorded && (
          <div
            className="phone-box"
            style={{ background: "#f2f2f7", border: 0, display: "flex", flexDirection: "column", gap: 6 }}
          >
            <div style={{ fontSize: 14 }}>
              <strong>Receiving clinician / team:</strong> {handoverRecorded.recipient}{" "}
              <span className="cg-subtle tabular" style={{ fontSize: 12 }}>
                (recorded {formatClockIST(handoverRecorded.at)} IST)
              </span>
            </div>
            <div style={{ fontSize: 14 }}>
              <strong>Crew handover note:</strong>{" "}
              {handoverRecorded.note ? (
                <span>{handoverRecorded.note}</span>
              ) : (
                <span className="cg-subtle">No handover note entered by crew.</span>
              )}
            </div>
          </div>
        )}

        {stage === "Arrived" && (
          <>
            <div className="apple-notice-card apple-notice-card--blue" role="status">
              <CheckCircle2 size={18} strokeWidth={1.75} style={{ flexShrink: 0, marginTop: 1 }} />
              <div style={{ fontSize: 14 }}>
                <strong>
                  {unit} has arrived at {meta.name}.
                </strong>{" "}
                {handoverRecorded
                  ? "Review the crew handover details above and confirm handover, or record a receiving issue."
                  : "Confirm handover once receiving staff take over care, or record a receiving issue if the unit cannot be received."}
              </div>
            </div>

            <div className="hosp-btn-row">
              <button
                type="button"
                className="apple-prominent-btn"
                disabled={busy || isOffline}
                onClick={() => {
                  setConfirmIssue(false);
                  onHandover();
                }}
              >
                <CheckCircle2 size={17} strokeWidth={1.75} /> Confirm handover
              </button>
              <button
                type="button"
                className="apple-destructive-btn"
                disabled={busy || isOffline}
                onClick={() => setConfirmIssue(true)}
              >
                <ShieldAlert size={17} strokeWidth={1.75} /> Receiving issue…
              </button>
            </div>
          </>
        )}

        {stage === "Handed over" && (
          <div className="apple-notice-card apple-notice-card--green" role="status">
            <CheckCircle2 size={18} strokeWidth={1.75} style={{ flexShrink: 0, marginTop: 1 }} />
            <div style={{ fontSize: 14 }}>
              <strong>Handover confirmed.</strong> Receiving workflow for {caseRef} is complete.
            </div>
          </div>
        )}

        {["Receiving issue", "Transfer draft"].includes(stage) && (
          <div className="apple-notice-card apple-notice-card--red" role="status">
            <ShieldAlert size={18} strokeWidth={1.75} style={{ flexShrink: 0, marginTop: 1 }} />
            <div style={{ fontSize: 14 }}>
              <strong>Receiving issue recorded.</strong> 108 Command handles linked transfer destination selection.
            </div>
          </div>
        )}
      </div>

      {confirmIssue && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="issue-alert-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !busy) setConfirmIssue(false);
          }}
        >
          <div className="modal-sheet modal-sheet--alert">
            <div className="modal-header">
              <div>
                <h2 id="issue-alert-title">Confirm receiving issue?</h2>
                <p className="cg-subtle" style={{ margin: "6px 0 0", fontSize: 15, lineHeight: "20px" }}>
                  This marks {caseRef} as &ldquo;Receiving issue&rdquo; and prompts 108 Command to create a linked transfer draft. Family status hides the destination until a new hospital is confirmed.
                </p>
              </div>
              <button
                type="button"
                className="modal-close"
                onClick={() => setConfirmIssue(false)}
                aria-label="Cancel receiving issue"
              >
                <X size={17} strokeWidth={2} />
              </button>
            </div>
            <div className="apple-alert-actions">
              <button
                type="button"
                className="apple-alert-btn apple-alert-btn--cancel"
                onClick={() => setConfirmIssue(false)}
                disabled={busy}
              >
                Cancel
              </button>
              <button
                type="button"
                className="apple-alert-btn apple-alert-btn--danger"
                disabled={busy || isOffline}
                onClick={() => {
                  setConfirmIssue(false);
                  onReceivingIssue();
                }}
              >
                Record issue
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
