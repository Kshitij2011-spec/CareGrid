import { useEffect, useState } from "react";
import { useConvexConnectionState, useQuery } from "convex/react";
import {
  CheckCircle2,
  Clock,
  LogOut,
  Navigation,
  Users,
  Wifi,
  WifiOff,
} from "lucide-react";
import { api } from "../../convex/_generated/api";
import { clearStoredSecret, createCommandId, getStoredSecret, routeForRole, storeSecret } from "../lib/auth";
import { FACILITY_META, formatClockIST } from "../lib/routes";
import { formatRealTime, useGrantExpired } from "../lib/session";
import { JoinSessionModal } from "../components/JoinSessionModal";
import { MedicalNetworkIcon } from "../components/MedicalNetworkIcon";
import type { CareGridSnapshot, FamilySnapshotData } from "../types/caregrid";

interface StatusPageProps {
  onNavigate: (path: string) => void;
}

export function StatusPage({ onNavigate }: StatusPageProps) {
  const [secret, setSecret] = useState<string | null>(() => getStoredSecret());
  const snapshot = useQuery(
    api.demo.snapshot,
    secret ? { secret } : "skip",
  ) as CareGridSnapshot<FamilySnapshotData> | null | undefined;
  const conn = useConvexConnectionState();

  const [joinOpen, setJoinOpen] = useState(false);
  const [everConnected, setEverConnected] = useState(false);

  const expired = useGrantExpired(snapshot?.expires);

  // Automatically connect when /status is opened in another tab alongside /run
  useEffect(() => {
    if (secret || typeof BroadcastChannel === "undefined") return;
    const requesterId = createCommandId();
    const channel = new BroadcastChannel("caregrid.session.handshake");
    const requestJoin = () => {
      channel.postMessage({
        type: "REQUEST_JOIN",
        role: "Family",
        facility: "B",
        requesterId,
      });
    };
    channel.onmessage = (event) => {
      const msg = event.data;
      if (!msg) return;
      if (msg.type === "RUN_AVAILABLE") {
        requestJoin();
        return;
      }
      if (msg.type === "GRANT_JOIN" && msg.requesterId === requesterId && msg.secret) {
        storeSecret(msg.secret);
        setSecret(msg.secret);
      }
    };
    requestJoin();
    return () => channel.close();
  }, [secret]);

  useEffect(() => {
    if (conn.isWebSocketConnected) setEverConnected(true);
  }, [conn.isWebSocketConnected]);

  useEffect(() => {
    if (snapshot === null || expired) {
      clearStoredSecret();
    } else if (snapshot && snapshot.role !== "Family") {
      if (snapshot.role === "Crew") {
        onNavigate("/");
      } else {
        onNavigate(routeForRole(snapshot.role));
      }
    }
  }, [expired, onNavigate, snapshot]);

  const isOffline = everConnected && !conn.isWebSocketConnected;

  function handleLeave() {
    clearStoredSecret();
    setSecret(null);
    onNavigate("/");
  }

  if (!secret) {
    return (
      <div className="command-shell" style={{ justifyContent: "center", alignItems: "center", padding: 24 }}>
        <div className="cg-card" style={{ maxWidth: 440, width: "100%", padding: 24 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <MedicalNetworkIcon size={26} />
            <h1 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>Family status link required</h1>
          </div>
          <p className="cg-subtle" style={{ margin: 0 }}>
            Open a temporary CareGrid Connect link shared by the coordinator, or paste your code below.
          </p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button type="button" className="cg-btn cg-btn--primary" onClick={() => setJoinOpen(true)}>
              Open status link
            </button>
            <button type="button" className="cg-btn cg-btn--secondary" onClick={() => onNavigate("/")}>
              Return to welcome
            </button>
          </div>
        </div>
        <JoinSessionModal
          open={joinOpen}
          onClose={() => setJoinOpen(false)}
          onJoined={(path) => {
            setSecret(getStoredSecret());
            onNavigate(path);
          }}
        />
      </div>
    );
  }

  if (snapshot === undefined) {
    return (
      <div className="command-shell" style={{ justifyContent: "center", alignItems: "center", padding: 24 }}>
        <div className="cg-card" style={{ maxWidth: 400, width: "100%", padding: 24 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <MedicalNetworkIcon size={24} />
            <strong>Loading family status…</strong>
          </div>
          <p className="cg-subtle" style={{ margin: 0 }}>
            Connecting to CareGrid Connect.
          </p>
        </div>
      </div>
    );
  }

  if (snapshot === null || expired) {
    return (
      <div className="command-shell" style={{ justifyContent: "center", alignItems: "center", padding: 24 }}>
        <div className="cg-card" style={{ maxWidth: 440, width: "100%", padding: 24 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <MedicalNetworkIcon size={24} />
            <h1 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>Status link unavailable</h1>
          </div>
          <p className="cg-subtle" style={{ margin: 0 }}>
            This temporary family status link has expired or is no longer active. Contact the care coordinator if you need a new link.
          </p>
          <button type="button" className="cg-btn cg-btn--primary" onClick={() => onNavigate("/")}>
            Return to welcome
          </button>
        </div>
      </div>
    );
  }

  const data = snapshot.data;
  const destName = data.destination ? FACILITY_META[data.destination].name : null;

  let headline = "Destination not yet confirmed";
  let detail = "The care team is coordinating the receiving hospital. This view updates automatically.";
  let pillTone: "blue" | "green" | "amber" | "neutral" = "neutral";
  let pillLabel = "Coordinating";
  let Icon = Clock;

  if (data.stage === "Receiving issue" || data.stage === "Transfer draft") {
    headline = "At facility · next destination not yet confirmed";
    detail = "The care team is arranging the next receiving hospital.";
    pillTone = "amber";
    pillLabel = "Transfer pending";
    Icon = Clock;
  } else if (data.stage === "Handed over") {
    headline = destName ? `Handed over at ${destName}` : "Handed over at receiving facility";
    detail = "Care has been transferred to the receiving team.";
    pillTone = "green";
    pillLabel = "Handed over";
    Icon = CheckCircle2;
  } else if (data.stage === "Arrived") {
    headline = destName ? `Arrived at ${destName}` : "Arrived at receiving facility";
    detail = "The ambulance has reached the approved destination.";
    pillTone = "green";
    pillLabel = "Arrived";
    Icon = CheckCircle2;
  } else if (destName) {
    if (data.stage === "En route") {
      headline = `On the way to ${destName}`;
      pillTone = "blue";
      pillLabel = "En route";
      Icon = Navigation;
    } else {
      headline = `Approved destination: ${destName}`;
      pillTone = "blue";
      pillLabel = "Destination set";
      Icon = Navigation;
    }
    detail =
      data.eta !== null
        ? `Expected around ${formatClockIST(data.eta)} IST`
        : "Arrival estimate is currently being updated";
  } else if (data.stage === "En route") {
    headline = "En route · destination pending";
    detail = "The ambulance is moving while the receiving hospital is being confirmed.";
    pillTone = "blue";
    pillLabel = "En route";
    Icon = Navigation;
  }

  const showEta =
    data.destination !== null &&
    data.eta !== null &&
    !["Arrived", "Handed over", "Receiving issue", "Transfer draft"].includes(data.stage);

  return (
    <div className="command-shell">
      <header className="cmd-toolbar">
        <div className="cmd-toolbar-left">
          <MedicalNetworkIcon size={24} />
          <span style={{ fontSize: 16, fontWeight: 600, letterSpacing: "-0.02em" }}>CareGrid</span>
          <span className="cmd-title-divider" aria-hidden="true" />
          <span className="cmd-workspace-title">Connect</span>
          <span className="cmd-sim-notice">Simulation · Fictional patients and facilities.</span>
        </div>

        <div className="cmd-toolbar-right">
          {isOffline ? (
            <span className="cg-pill cg-pill--red">
              <WifiOff size={13} strokeWidth={2} /> Connection lost
            </span>
          ) : (
            <span className="cg-pill cg-pill--green">
              <Wifi size={13} strokeWidth={2} /> Live · Synced
            </span>
          )}

          <div className="operator-pill">
            <Users size={15} strokeWidth={1.75} color="#007AFF" />
            <span>Family status</span>
          </div>

          <button
            type="button"
            className="cg-btn cg-btn--secondary cg-btn--compact"
            onClick={handleLeave}
            aria-label="Close family status view"
          >
            <LogOut size={15} strokeWidth={1.75} /> Exit
          </button>
        </div>
      </header>

      <main className="status-workspace">
        {isOffline && (
          <div className="status-banner status-banner--amber" role="status">
            <WifiOff size={18} strokeWidth={1.75} />
            <div style={{ fontSize: 13 }}>
              <strong>Connection lost</strong> — showing the last received status update.
            </div>
          </div>
        )}

        <section className="cg-card status-hero-card" aria-label="Approved journey status">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <span className={`cg-pill cg-pill--${pillTone}`}>
              <Icon size={13} strokeWidth={2} /> {pillLabel}
            </span>
            <span className="cg-subtle tabular" style={{ fontSize: 12 }}>
              Link expires at {formatRealTime(snapshot.expires)}
            </span>
          </div>

          <h1 style={{ margin: 0, fontSize: "clamp(24px, 3.2vw, 32px)", fontWeight: 600, letterSpacing: "-0.025em", lineHeight: 1.2 }}>
            {headline}
          </h1>

          <p className="tabular" style={{ margin: 0, fontSize: 17, color: "#1d1d1f", fontWeight: 500 }}>
            {detail}
          </p>

          <div className="phone-box" style={{ gap: 6 }}>
            <div className="tabular" style={{ fontSize: 14, fontWeight: 500 }}>
              {destName && showEta ? (
                <>
                  {headline} &bull; expected around {formatClockIST(data.eta)} IST &bull; updated{" "}
                  {formatClockIST(data.now)} IST
                </>
              ) : (
                <>Scenario update: {formatClockIST(data.now)} IST</>
              )}
            </div>
            <div className="cg-subtle tabular" style={{ fontSize: 12 }}>
              Last status change received at {formatRealTime(snapshot.publicUpdatedAt)} (device time)
            </div>
          </div>

          <p className="cg-subtle" style={{ margin: 0, fontSize: 12 }}>
            Only the approved destination and broad journey progress are shared here. Clinical details and unapproved alternatives remain private.
          </p>
        </section>
      </main>
    </div>
  );
}
