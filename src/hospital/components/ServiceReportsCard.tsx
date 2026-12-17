import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import { FACILITY_META, RESOURCE_KEYS, RESOURCE_LABELS, formatEvidenceAge } from "../../lib/routes";
import type { FacilityId, ResourceKey, ResourceReport } from "../../types/caregrid";

interface ServiceReportsCardProps {
  facilityId: FacilityId;
  now: number;
  reports: Record<ResourceKey, ResourceReport>;
  busy: boolean;
  isOffline: boolean;
  onReport: (key: ResourceKey, value: boolean) => Promise<void>;
}

export function ServiceReportsCard({
  facilityId,
  now,
  reports,
  busy,
  isOffline,
  onReport,
}: ServiceReportsCardProps) {
  const meta = FACILITY_META[facilityId];

  return (
    <section className="apple-section-group" aria-label="Facility Service Reports">
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingInline: 16 }}>
        <span className="apple-section-title" style={{ paddingInline: 0 }}>
          Facility Service Reports
        </span>
        <span className="cg-subtle" style={{ fontSize: 12 }}>
          {meta.name}
        </span>
      </div>

      <div className="apple-grouped-list">
        {RESOURCE_KEYS.map((key) => {
          const rep = reports[key] ?? { value: true, at: -2, source: "seed" };
          const age = now - rep.at;
          const stale = age >= 15 || age < 0;
          const StatusIcon = stale ? AlertTriangle : rep.value ? CheckCircle2 : XCircle;

          return (
            <div key={key} className="apple-list-row" style={{ cursor: "default", minHeight: 68 }}>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <strong style={{ fontSize: 16, fontWeight: 600 }}>{RESOURCE_LABELS[key]}</strong>
                  <span
                    className={`cg-pill ${
                      stale ? "cg-pill--amber" : rep.value ? "cg-pill--green" : "cg-pill--red"
                    }`}
                  >
                    <StatusIcon size={12} strokeWidth={2} />
                    {rep.value ? "Available" : "Unavailable"}
                  </span>
                </div>
                <div className="cg-subtle tabular" style={{ fontSize: 13, marginTop: 2 }}>
                  {formatEvidenceAge(now, rep.at)} · {rep.source}
                  {stale ? " · stale (≥15 min)" : ""}
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={rep.value}
                aria-label={`${RESOURCE_LABELS[key]} availability`}
                className="ios-toggle"
                disabled={busy || isOffline}
                onClick={() => onReport(key, !rep.value)}
              >
                <span className="ios-toggle-knob" />
              </button>
            </div>
          );
        })}
      </div>

      <p className="cg-subtle" style={{ margin: 0, paddingInline: 16, fontSize: 12 }}>
        Updates apply only to the selected resource and sync immediately with Command &amp; Crew.
      </p>
    </section>
  );
}
