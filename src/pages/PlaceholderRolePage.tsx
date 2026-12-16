import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { getStoredSecret, clearStoredSecret } from "../lib/auth";
import { MedicalNetworkIcon } from "../components/MedicalNetworkIcon";

interface PlaceholderRolePageProps {
  expectedRole: "Hospital" | "Family";
  title: string;
  onNavigate: (path: string) => void;
}

export function PlaceholderRolePage({ expectedRole, title, onNavigate }: PlaceholderRolePageProps) {
  const secret = getStoredSecret();
  const snapshot = useQuery(api.demo.snapshot, secret ? { secret } : "skip");

  return (
    <div className="command-shell" style={{ justifyContent: "center", alignItems: "center", padding: 24 }}>
      <div className="cg-card" style={{ maxWidth: 520, width: "100%", padding: 24 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <MedicalNetworkIcon size={26} />
          <h1 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>{title}</h1>
        </div>
        <p className="cg-subtle" style={{ margin: 0 }}>
          This workspace ({expectedRole}) is wired to live Convex snapshots and ready for the dedicated{" "}
          {expectedRole === "Hospital" ? "Receive dashboard" : "Family status"} UI implementation.
        </p>

        {snapshot && (
          <div className="phone-box">
            <div style={{ fontSize: 13 }}>
              <strong>Connected role:</strong> {snapshot.role}
              {snapshot.facility ? ` · Facility ${snapshot.facility}` : ""}
            </div>
            <div className="cg-subtle tabular" style={{ fontSize: 12 }}>
              Snapshot version {snapshot.version} · Simulation data only
            </div>
          </div>
        )}

        <div style={{ display: "flex", gap: 8 }}>
          <button
            type="button"
            className="cg-btn cg-btn--secondary"
            onClick={() => {
              clearStoredSecret();
              onNavigate("/");
            }}
          >
            Return to welcome
          </button>
        </div>
      </div>
    </div>
  );
}
