import { AlertTriangle } from "lucide-react";
import { formatAllNeeds, formatClockIST } from "../../lib/routes";
import type { ActiveRequest, ResourceKey } from "../../types/caregrid";

interface CaseDetailCardProps {
  caseRef?: string;
  unit?: string;
  stage: string;
  needs: ResourceKey[];
  extraNeeds?: string[];
  revision: number;
  req: ActiveRequest;
  incidentDetails?: string;
  assessmentNote?: string;
}

export function CaseDetailCard({
  caseRef,
  unit,
  stage,
  needs,
  extraNeeds,
  revision,
  req,
  incidentDetails,
  assessmentNote,
}: CaseDetailCardProps) {
  const reqEta = req.eta ?? null;
  const needsReview = req.answer === "Review required";
  const allNeeds = formatAllNeeds(needs, extraNeeds);
  const requiredResourcesText =
    allNeeds.length > 0 ? allNeeds.join(", ") : "Pending crew assessment";

  return (
    <div
      className={`apple-grouped-card${needsReview ? " hosp-card--urgent" : ""}`}
      style={{ display: "flex", flexDirection: "column", gap: 12 }}
    >
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <div>
          <div className="preview-section-label">Active pre-alert · {caseRef}</div>
          <h1
            className="tabular"
            style={{ margin: "4px 0 0", fontSize: 26, fontWeight: 600, letterSpacing: "-0.025em" }}
          >
            {unit} · expected {reqEta !== null ? `${formatClockIST(reqEta)} IST` : "Unknown"}
          </h1>
        </div>
        <span className="cg-pill cg-pill--blue">{stage}</span>
      </div>

      {/* Patient & crew brief + required resources presented clearly as clinical text */}
      <div
        className="phone-box"
        style={{ background: "#f2f2f7", border: 0, display: "flex", flexDirection: "column", gap: 8 }}
      >
        <div style={{ fontSize: 14, lineHeight: 1.45 }}>
          <strong>Required resources:</strong> {requiredResourcesText}{" "}
          <span className="cg-subtle tabular" style={{ fontSize: 13 }}>
            (Rev {revision} · Alerted {formatClockIST(req.at)} IST)
          </span>
        </div>

        <div style={{ fontSize: 14, lineHeight: 1.45 }}>
          <strong>Crew brief (what happened):</strong>{" "}
          {assessmentNote ? (
            <span>{assessmentNote}</span>
          ) : (
            <span className="cg-subtle">No additional crew observations recorded.</span>
          )}
        </div>

        {incidentDetails && (
          <div style={{ fontSize: 13, lineHeight: 1.45, color: "#4b6173" }}>
            <strong>108 dispatch report:</strong> {incidentDetails}
          </div>
        )}

        <div style={{ fontSize: 13, lineHeight: 1.45, color: "#4b6173" }}>
          <strong>Last change:</strong> {req.change || "Pre-alert received"}
        </div>
      </div>

      {needsReview && (
        <div className="apple-notice-card apple-notice-card--amber" role="status">
          <AlertTriangle size={20} strokeWidth={1.75} style={{ flexShrink: 0, marginTop: 1 }} />
          <div style={{ fontSize: 14, display: "flex", flexDirection: "column", gap: 4 }}>
            <strong>
              {req.reply
                ? `Arrival changed from ${formatClockIST(req.reply.start + 5)} to ${formatClockIST(reqEta)}. Earlier reply covered ${formatClockIST(req.reply.start)}–${formatClockIST(req.reply.end)}. Can you still receive this case?`
                : "Case details changed — can you still receive this case?"}
            </strong>
            <div style={{ fontSize: 13 }}>
              {req.conflict && "A needed service report conflicts with this request. "}
              {req.reply && req.reply.revision !== revision && "Requested services changed since your earlier reply. "}
              The earlier confirmation remains historical. Submit one fresh response below.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
