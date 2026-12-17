import { ArrowLeftRight, Building2, Clock, LogOut, Wifi, WifiOff } from "lucide-react";
import { MedicalNetworkIcon } from "../../components/MedicalNetworkIcon";
import { FACILITY_META, formatClockIST } from "../../lib/routes";
import type { FacilityId } from "../../types/caregrid";

interface HospitalToolbarProps {
  facilityId: FacilityId;
  scenarioNow: number;
  isOffline: boolean;
  onSwitchSite: () => void;
  onExit: () => void;
}

export function HospitalToolbar({
  facilityId,
  scenarioNow,
  isOffline,
  onSwitchSite,
  onExit,
}: HospitalToolbarProps) {
  const meta = FACILITY_META[facilityId];

  return (
    <header className="receive-topbar" aria-label="CareGrid Receive toolbar">
      <div className="receive-topbar-group">
        <div className="light-glass-pill">
          <MedicalNetworkIcon size={22} />
          <span style={{ fontWeight: 600, fontSize: 15 }}>CareGrid</span>
          <span className="cmd-title-divider" aria-hidden="true" />
          <span style={{ fontWeight: 600, fontSize: 14 }}>Receive</span>
        </div>

        <div className="light-glass-pill cmd-sim-pill">
          <span>Simulation · Fictional patients and facilities</span>
        </div>
      </div>

      <div className="receive-topbar-group">
        <div className="light-glass-pill tabular" title="Simulated scenario clock (not device clock)">
          {isOffline ? (
            <span style={{ color: "#D70015", display: "inline-flex", alignItems: "center", gap: 6, fontWeight: 600 }}>
              <WifiOff size={15} strokeWidth={1.75} /> Offline
            </span>
          ) : (
            <span style={{ color: "#248A3D", display: "inline-flex", alignItems: "center", gap: 6, fontWeight: 600 }}>
              <Wifi size={15} strokeWidth={1.75} /> Online
            </span>
          )}
          <span className="cmd-title-divider" aria-hidden="true" />
          <Clock size={14} strokeWidth={1.75} color="#6E6E73" />
          <strong>{formatClockIST(scenarioNow)} IST</strong>
        </div>

        <div className="light-glass-pill">
          <Building2 size={15} strokeWidth={1.75} color="#007AFF" />
          <span style={{ fontWeight: 500 }}>
            {meta.name} · {meta.area.split(" · ")[0]}
          </span>
        </div>

        <button
          type="button"
          className="light-glass-btn"
          onClick={onSwitchSite}
          aria-label="Switch hospital site"
        >
          <ArrowLeftRight size={15} strokeWidth={1.75} />
          <span>Switch site</span>
        </button>

        <button
          type="button"
          className="light-glass-btn"
          onClick={onExit}
          aria-label="Leave Hospital Receive session"
        >
          <LogOut size={15} strokeWidth={1.75} />
          <span>Exit</span>
        </button>
      </div>
    </header>
  );
}
