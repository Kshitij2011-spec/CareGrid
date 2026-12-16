import { AlertTriangle } from "lucide-react";
import { FACILITY_META, formatAllNeeds, formatClockIST } from "../../lib/routes";
import { getRequestBadge } from "../helpers";
import type { HospitalSnapshotData } from "../../types/caregrid";

interface InboundQueueCardProps {
  data: HospitalSnapshotData;
}

export function InboundQueueCard({ data }: InboundQueueCardProps) {
  const meta = FACILITY_META[data.id];
  const req = data.request ?? null;
  const needs = data.needs ?? [];
  const revision = data.revision ?? 0;
  const stage = data.stage ?? "";
  const reqEta = req?.eta ?? null;
  const badge = req ? getRequestBadge(req) : null;

  return (
    <section className="apple-section-group" aria-label="Inbound ambulance queue">
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingInline: 16 }}>
        <span className="apple-section-title" style={{ paddingInline: 0 }}>
          Inbound queue · {meta.name}
        </span>
        <span className="cg-subtle tabular" style={{ fontSize: 12 }}>
          {req ? "1 active" : "0 active"}
        </span>
      </div>

      {req && badge ? (
        <div className="apple-grouped-list">
          <div className="apple-hosp-row is-alerted" style={{ cursor: "default" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
              <strong className="tabular" style={{ fontSize: 17, fontWeight: 600 }}>
                {data.unit} · {reqEta !== null ? `expected ${formatClockIST(reqEta)}` : "ETA unknown"}
              </strong>
              <span className="cg-pill cg-pill--blue">{stage}</span>
            </div>

            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
              <span className={`cg-pill cg-pill--${badge.tone}`}>
                <badge.Icon size={12} strokeWidth={2} /> {badge.label}
              </span>
              <span className="cg-subtle tabular" style={{ fontSize: 13 }}>
                {data.ref} · Rev {revision}
              </span>
            </div>

            <div style={{ fontSize: 13, color: "#1d1d1f", lineHeight: 1.4 }}>
              <strong>Needs:</strong>{" "}
              {formatAllNeeds(needs, data.extraNeeds).length > 0
                ? formatAllNeeds(needs, data.extraNeeds).join(", ")
                : "Pending crew assessment"}
            </div>
            {data.assessmentNote && (
              <div className="cg-subtle" style={{ fontSize: 13, lineHeight: 1.4 }}>
                {data.assessmentNote}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="apple-grouped-card" style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <strong style={{ fontSize: 16, fontWeight: 600 }}>No active inbound pre-alert</strong>
          <p className="cg-subtle" style={{ margin: 0, fontSize: 14 }}>
            Pre-alerts addressed to {meta.name} appear here live. Other hospitals do not see unaddressed cases.
          </p>
        </div>
      )}

      {data.cancelled !== null && (
        <div className="apple-notice-card apple-notice-card--blue" role="status">
          <AlertTriangle size={17} strokeWidth={1.75} style={{ flexShrink: 0, marginTop: 1 }} />
          <div style={{ fontSize: 13 }}>
            <strong>Previous pre-alert cancelled</strong> at{" "}
            <span className="tabular">{formatClockIST(data.cancelled)} IST</span>.
          </div>
        </div>
      )}
    </section>
  );
}
