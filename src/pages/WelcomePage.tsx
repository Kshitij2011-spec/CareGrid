import { useState } from "react";
import {
  Activity,
  Ambulance,
  Building2,
  CheckCircle2,
  Clock,
  Headphones,
  HelpCircle,
  Users,
  XCircle,
} from "lucide-react";
import { api } from "../../convex/_generated/api";
import { convexHttp } from "../lib/convexClient";
import { generateSecret, sha256Hex, storeSecret } from "../lib/auth";
import { MedicalNetworkIcon } from "../components/MedicalNetworkIcon";
import { StreetMap } from "../components/StreetMap";
import { JoinSessionModal } from "../components/JoinSessionModal";
import type { CandidateRow } from "../types/caregrid";

interface WelcomePageProps {
  onNavigate: (path: string) => void;
}

const PREVIEW_ROWS: CandidateRow[] = [
  {
    id: "B",
    status: "supported",
    reasons: ["Recent report; not a case confirmation"],
    trip: { path: ["b", "low"], minutes: 10 },
    eta: 10,
  },
  {
    id: "C",
    status: "verify",
    reasons: ["Verify report age"],
    trip: { path: ["c"], minutes: 8 },
    eta: 8,
  },
  {
    id: "A",
    status: "mismatch",
    reasons: ["Missing: CT"],
    trip: { path: ["a"], minutes: 6 },
    eta: 6,
  },
];

export function WelcomePage({ onNavigate }: WelcomePageProps) {
  const [starting, setStarting] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);
  const [error, setError] = useState("");

  async function handleStartDemo() {
    setError("");
    setStarting(true);
    try {
      const secret = generateSecret();
      const digest = await sha256Hex(secret);
      await convexHttp.mutation(api.demo.createRun, { digest, operational: true });
      const snap = (await convexHttp.query(api.demo.snapshot, { secret })) as {
        version: number;
        issued: number;
      } | null;
      if (snap) {
        await convexHttp.mutation(api.demo.command, {
          secret,
          version: snap.version,
          commandId: generateSecret(),
          issued: snap.issued,
          kind: "create_incident",
          pickup: "Kurla pickup · Mumbai",
          details: "Road incident. Caller reports one person needs assessment.",
        });
      }
      storeSecret(secret);
      onNavigate("/run");
    } catch {
      setError("Unable to start a private simulation run right now. Check connection and try again.");
      setStarting(false);
    }
  }

  return (
    <div className="welcome-page">
      <header className="welcome-header">
        <div className="welcome-brand">
          <MedicalNetworkIcon size={28} />
          <span className="welcome-wordmark">CareGrid</span>
          <span className="welcome-descriptor">Emergency coordination network</span>
        </div>
        <span className="welcome-env-label">Simulation environment</span>
      </header>

      <main className="welcome-main">
        <section className="welcome-hero" aria-labelledby="welcome-headline">
          <h1 id="welcome-headline">Every minute. Every connection.</h1>
          <p className="welcome-hero-desc">
            Connecting emergency operators, ambulance crews, hospitals and families through one
            coordinated response network.
          </p>

          <div className="welcome-actions">
            <button
              type="button"
              className="cg-btn cg-btn--primary cg-btn--large welcome-cta"
              onClick={handleStartDemo}
              disabled={starting}
            >
              {starting ? "Creating private session…" : "Start private demo"}
            </button>
            <button
              type="button"
              className="cg-btn cg-btn--secondary cg-btn--large welcome-cta"
              onClick={() => setJoinOpen(true)}
            >
              Join an existing session
            </button>
          </div>

          <p className="welcome-privacy">
            Demonstration environment using fictional patients, simulated travel times, and synthetic
            facility reports.
          </p>

          {error && (
            <div className="welcome-error" role="alert">
              {error}
            </div>
          )}
        </section>

        <section className="preview-window" aria-label="CareGrid Command workspace preview">
          <div className="preview-chrome">
            <div className="traffic-lights" aria-hidden="true">
              <span className="traffic-dot traffic-dot--red" />
              <span className="traffic-dot traffic-dot--yellow" />
              <span className="traffic-dot traffic-dot--green" />
            </div>
            <div className="preview-chrome-title">
              <MedicalNetworkIcon size={18} />
              <span>CareGrid · Command</span>
            </div>
            <div className="preview-chrome-meta tabular">
              <span className="cg-pill cg-pill--green">
                <Activity size={12} strokeWidth={2} /> Live · Synced
              </span>
              <span>14:00 IST</span>
            </div>
          </div>

          <div className="preview-grid">
            {/* Left: Incident sidebar */}
            <aside className="preview-panel" aria-label="Incident summary preview">
              <div className="preview-section-label">Active incident</div>
              <div>
                <div style={{ fontSize: 16, fontWeight: 600 }}>CG-01 · AMB-04</div>
                <div className="cg-subtle" style={{ marginTop: 2 }}>
                  Kurla pickup · Mumbai
                </div>
              </div>
              <span className="cg-pill cg-pill--blue" style={{ alignSelf: "flex-start" }}>
                <Clock size={12} strokeWidth={2} /> Assigned · Crew assessed
              </span>
              <div>
                <div className="preview-section-label" style={{ marginBottom: 6 }}>
                  Requested services
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  <span className="cg-pill cg-pill--neutral">Trauma team</span>
                  <span className="cg-pill cg-pill--neutral">CT imaging</span>
                </div>
              </div>
              <div className="cg-subtle" style={{ marginTop: "auto", fontSize: 12 }}>
                Simulation · Fictional patients and facilities.
              </div>
            </aside>

            {/* Center: Map + 3 hospital options */}
            <div className="preview-panel" style={{ gap: 12 }}>
              <StreetMap
                rows={PREVIEW_ROWS}
                selectedId="B"
                activeRequestId={null}
                flood={false}
                peak={false}
                blocked={false}
                unit="AMB-04"
                compact
              />
              <div className="apple-grouped-list">
                <div className="apple-list-row is-focused" style={{ background: "rgba(0, 122, 255, 0.04)", cursor: "default" }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 15 }}>Hospital B</div>
                    <div className="cg-subtle" style={{ fontSize: 13 }}>
                      Reported 2 min ago · Team &amp; CT available
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span className="cg-pill cg-pill--green">
                      <CheckCircle2 size={12} strokeWidth={1.75} /> Supported
                    </span>
                    <strong className="tabular" style={{ fontSize: 14 }}>
                      10 min
                    </strong>
                  </div>
                </div>

                <div className="apple-list-row" style={{ cursor: "default" }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 15 }}>Hospital C</div>
                    <div className="cg-subtle" style={{ fontSize: 13 }}>
                      Reported 23 min ago · Verify by phone
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span className="cg-pill cg-pill--amber">
                      <HelpCircle size={12} strokeWidth={1.75} /> Verify
                    </span>
                    <strong className="tabular" style={{ fontSize: 14 }}>
                      8 min
                    </strong>
                  </div>
                </div>

                <div className="apple-list-row" style={{ cursor: "default" }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 15 }}>Hospital A</div>
                    <div className="cg-subtle" style={{ fontSize: 13 }}>
                      Reported 2 min ago · CT unavailable
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span className="cg-pill cg-pill--red">
                      <XCircle size={12} strokeWidth={1.75} /> Mismatch
                    </span>
                    <strong className="tabular" style={{ fontSize: 14 }}>
                      6 min
                    </strong>
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Timeline */}
            <aside className="preview-panel" aria-label="Case activity timeline preview">
              <div className="preview-section-label">Case activity timeline</div>
              <div className="timeline-list">
                <div className="timeline-item">
                  <span className="timeline-time tabular">14:00</span>
                  <div>
                    <div className="timeline-msg">Crew assessment · team + CT</div>
                    <div className="timeline-actor">AMB-04 · Kurla area</div>
                  </div>
                </div>
                <div className="timeline-item">
                  <span className="timeline-time tabular">14:00</span>
                  <div>
                    <div className="timeline-msg">Hospital B suggested · unconfirmed</div>
                    <div className="timeline-actor">Pre-alert pending operator choice</div>
                  </div>
                </div>
                <div className="timeline-item">
                  <span className="timeline-time tabular">14:00</span>
                  <div>
                    <div className="timeline-msg">Hospital C report stale (23 min)</div>
                    <div className="timeline-actor">Phone verification available</div>
                  </div>
                </div>
                <div className="timeline-item">
                  <span className="timeline-time tabular">14:00</span>
                  <div>
                    <div className="timeline-msg">Hospital A missing CT imaging</div>
                    <div className="timeline-actor">Kept visible with reason</div>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </section>
      </main>

      <footer className="welcome-footer" aria-label="Connected CareGrid roles">
        <div className="role-chip">
          <span className="role-icon-box">
            <Headphones size={16} strokeWidth={1.75} />
          </span>
          <span>108 Operator</span>
        </div>
        <div className="role-chip">
          <span className="role-icon-box">
            <Ambulance size={16} strokeWidth={1.75} />
          </span>
          <span>Ambulance crew</span>
        </div>
        <div className="role-chip">
          <span className="role-icon-box">
            <Building2 size={16} strokeWidth={1.75} />
          </span>
          <span>Receiving hospital</span>
        </div>
        <div className="role-chip">
          <span className="role-icon-box">
            <Users size={16} strokeWidth={1.75} />
          </span>
          <span>Family</span>
        </div>
      </footer>

      <JoinSessionModal
        open={joinOpen}
        onClose={() => setJoinOpen(false)}
        onJoined={(path) => onNavigate(path)}
      />
    </div>
  );
}
