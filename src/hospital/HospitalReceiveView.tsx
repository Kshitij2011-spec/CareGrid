import { useEffect, useRef, useState } from "react";
import { useConvexConnectionState, useMutation, useQuery } from "convex/react";
import { AlertTriangle, Building2, ChevronRight, WifiOff, X } from "lucide-react";
import { api } from "../../convex/_generated/api";
import {
  clearStoredSecret,
  createCommandId,
  getStoredSecret,
  routeForRole,
  storeSecret,
} from "../lib/auth";
import { FACILITY_META } from "../lib/routes";
import { useFieldNotesRelay } from "../lib/fieldNotes";
import { formatCommandError, useGrantExpired } from "../lib/session";
import { JoinSessionModal } from "../components/JoinSessionModal";
import { MedicalNetworkIcon } from "../components/MedicalNetworkIcon";
import { evaluateReadiness } from "./helpers";
import { CaseDetailCard } from "./components/CaseDetailCard";
import { HandoverCard } from "./components/HandoverCard";
import { HospitalToolbar } from "./components/HospitalToolbar";
import { InboundQueueCard } from "./components/InboundQueueCard";
import { ReadinessActionsCard, type ReplyDraftState } from "./components/ReadinessActionsCard";
import { ServiceReportsCard } from "./components/ServiceReportsCard";
import "./hospital.css";
import type { CareGridSnapshot, FacilityId, HospitalSnapshotData } from "../types/caregrid";

interface HospitalReceiveViewProps {
  onNavigate: (path: string) => void;
}

export function HospitalReceiveView({ onNavigate }: HospitalReceiveViewProps) {
  const [secret, setSecret] = useState<string | null>(() => getStoredSecret());
  const [connectingFacility, setConnectingFacility] = useState<FacilityId | null>(null);
  const [runAvailable, setRunAvailable] = useState(false);
  const [siteError, setSiteError] = useState("");
  const snapshot = useQuery(
    api.demo.snapshot,
    secret ? { secret } : "skip",
  ) as CareGridSnapshot<HospitalSnapshotData> | null | undefined;
  const conn = useConvexConnectionState();
  const runCommand = useMutation(api.demo.command);

  const [joinOpen, setJoinOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: "red" | "blue"; text: string } | null>(null);
  const [everConnected, setEverConnected] = useState(false);
  const [draftReply, setDraftReply] = useState<ReplyDraftState | null>(null);
  const channelRef = useRef<BroadcastChannel | null>(null);
  const pendingReqRef = useRef<{ id: string; fac: FacilityId } | null>(null);

  const expired = useGrantExpired(snapshot?.expires);
  const fieldRelay = useFieldNotesRelay(snapshot?.data?.request ? snapshot.data.ref : undefined);

  // Listen for an active /run presenter tab so choosing A, B, or C connects cleanly on click
  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const channel = new BroadcastChannel("caregrid.session.handshake");
    channelRef.current = channel;
    channel.onmessage = (event) => {
      const msg = event.data;
      if (!msg) return;
      if (msg.type === "RUN_AVAILABLE") {
        setRunAvailable(true);
        return;
      }
      if (
        msg.type === "GRANT_JOIN" &&
        pendingReqRef.current &&
        msg.requesterId === pendingReqRef.current.id &&
        msg.secret
      ) {
        pendingReqRef.current = null;
        setConnectingFacility(null);
        setSiteError("");
        storeSecret(msg.secret);
        setSecret(msg.secret);
      }
    };
    channel.postMessage({ type: "PING_RUN" });
    return () => {
      channel.close();
      channelRef.current = null;
    };
  }, []);

  function openHospitalSite(facility: FacilityId) {
    setSiteError("");
    if (!channelRef.current || typeof BroadcastChannel === "undefined") {
      setJoinOpen(true);
      return;
    }
    const requesterId = createCommandId();
    pendingReqRef.current = { id: requesterId, fac: facility };
    setConnectingFacility(facility);
    channelRef.current.postMessage({
      type: "REQUEST_JOIN",
      role: "Hospital",
      facility,
      requesterId,
    });
    window.setTimeout(() => {
      if (pendingReqRef.current?.id === requesterId) {
        pendingReqRef.current = null;
        setConnectingFacility(null);
        setSiteError(
          `No active Command (/run) tab responded on this browser for ${FACILITY_META[facility].name}. Open Command (/run) in another tab or click Join with invitation.`,
        );
      }
    }, 1800);
  }

  useEffect(() => {
    if (conn.isWebSocketConnected) setEverConnected(true);
  }, [conn.isWebSocketConnected]);

  useEffect(() => {
    if (snapshot === null || expired) {
      clearStoredSecret();
    } else if (snapshot && snapshot.role !== "Hospital") {
      onNavigate(snapshot.role === "Crew" ? "/" : routeForRole(snapshot.role));
    }
  }, [expired, onNavigate, snapshot]);

  // Discard stale reply draft if case parameters change while drafting
  const activeReq = snapshot?.data.request;
  const activeRevision = snapshot?.data.revision ?? 0;
  useEffect(() => {
    if (!draftReply || !activeReq) return;
    const currentEta = activeReq.eta ?? null;
    if (
      draftReply.uid !== activeReq.uid ||
      draftReply.eta !== currentEta ||
      draftReply.revision !== activeRevision
    ) {
      setDraftReply(null);
      setFeedback({
        tone: "blue",
        text: "Case ETA or requested services changed while drafting — review the updated case before replying.",
      });
    }
  }, [activeReq, activeRevision, draftReply]);

  const isOffline = everConnected && !conn.isWebSocketConnected;

  async function sendCommand(kind: string, extra: Record<string, unknown> = {}) {
    if (!secret || !snapshot || isOffline || expired) return;
    setFeedback(null);
    setBusy(true);
    try {
      await runCommand({
        secret,
        version: snapshot.version,
        commandId: createCommandId(),
        issued: snapshot.issued,
        kind,
        ...extra,
      } as any);
    } catch (err) {
      setFeedback(formatCommandError(err));
    } finally {
      setBusy(false);
    }
  }

  function handleSwitchSite() {
    clearStoredSecret();
    setSecret(null);
    setDraftReply(null);
    setFeedback(null);
    setSiteError("");
  }

  function handleLeave() {
    clearStoredSecret();
    setSecret(null);
    onNavigate("/");
  }

  if (!secret) {
    return (
      <div className="command-shell" style={{ justifyContent: "center", alignItems: "center", padding: 24 }}>
        <div className="cg-card" style={{ maxWidth: 480, width: "100%", padding: 24, gap: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <MedicalNetworkIcon size={26} />
            <h1 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>Choose hospital site</h1>
          </div>
          <p className="cg-subtle" style={{ margin: 0 }}>
            {runAvailable
              ? "Active simulation detected. Select which hospital receiving desk you want to open:"
              : "Select a hospital site (with Command /run open in another tab), or paste a Studio invitation link."}
          </p>

          <div className="apple-grouped-list">
            {(["A", "B", "C"] as FacilityId[]).map((fac) => {
              const facMeta = FACILITY_META[fac];
              const isConnecting = connectingFacility === fac;
              return (
                <button
                  key={fac}
                  type="button"
                  className="apple-request-row"
                  disabled={connectingFacility !== null}
                  onClick={() => openHospitalSite(fac)}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <span
                      className="role-icon-box"
                      style={{ width: 36, height: 36, borderRadius: 10, border: 0, background: "var(--blue-soft)", color: "var(--blue)" }}
                    >
                      <Building2 size={18} strokeWidth={1.75} />
                    </span>
                    <div>
                      <div style={{ fontSize: 16, fontWeight: 600, color: "#000000" }}>
                        {isConnecting ? `Opening ${facMeta.name}…` : facMeta.name}
                      </div>
                      <div className="cg-subtle" style={{ fontSize: 13 }}>
                        {facMeta.area} · {facMeta.distanceKm.toFixed(1)} km from pickup
                      </div>
                    </div>
                  </div>
                  <ChevronRight size={18} strokeWidth={2} color="#C7C7CC" />
                </button>
              );
            })}
          </div>

          {siteError && (
            <div className="apple-notice-card apple-notice-card--amber" role="status">
              <AlertTriangle size={18} strokeWidth={1.75} style={{ flexShrink: 0, marginTop: 1 }} />
              <div style={{ fontSize: 13 }}>{siteError}</div>
            </div>
          )}

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button type="button" className="cg-btn cg-btn--primary" onClick={() => setJoinOpen(true)}>
              Join with invitation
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
            <strong>Connecting to CareGrid Receive…</strong>
          </div>
          <p className="cg-subtle" style={{ margin: 0 }}>
            Loading authorized facility inbox and resource reports.
          </p>
        </div>
      </div>
    );
  }

  if (snapshot === null || expired) {
    return (
      <div className="command-shell" style={{ justifyContent: "center", alignItems: "center", padding: 24 }}>
        <div className="cg-card" style={{ maxWidth: 440, width: "100%", padding: 24 }}>
          <h1 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>Receive session unavailable</h1>
          <p className="cg-subtle" style={{ margin: 0 }}>
            This hospital session has expired, been closed, or was revoked by Studio.
          </p>
          <button type="button" className="cg-btn cg-btn--primary" onClick={() => onNavigate("/")}>
            Return to welcome
          </button>
        </div>
      </div>
    );
  }

  const data = snapshot.data;
  const meta = FACILITY_META[data.id];
  const req = data.request ?? null;
  const needs = data.needs ?? [];
  const revision = data.revision ?? 0;
  const stage = data.stage ?? "";
  const extraNeeds = data.extraNeeds ?? fieldRelay?.extraNeeds;
  const assessmentNote = data.assessmentNote ?? fieldRelay?.assessmentNote;
  const handoverRecorded = data.handoverRecorded ?? fieldRelay?.handover;
  const readiness = evaluateReadiness(data);

  return (
    <div className="receive-shell">
      <HospitalToolbar
        facilityId={data.id}
        scenarioNow={data.now}
        isOffline={isOffline}
        onSwitchSite={handleSwitchSite}
        onExit={handleLeave}
      />

      {(isOffline || feedback) && (
        <div className="receive-banner-wrap">
          {isOffline && (
            <div className="apple-notice-card apple-notice-card--amber" role="status">
              <WifiOff size={18} strokeWidth={1.75} style={{ flexShrink: 0, marginTop: 1 }} />
              <div>
                <strong>Connection lost — showing last synced snapshot</strong>
                <div style={{ fontSize: 13 }}>
                  Remote replies and reports are paused until reconnection. Use telephone fallback for urgent coordination.
                </div>
              </div>
            </div>
          )}
          {feedback && (
            <div
              className={`apple-notice-card ${feedback.tone === "red" ? "apple-notice-card--red" : "apple-notice-card--blue"}`}
              role="alert"
              style={{ marginTop: isOffline ? 8 : 0 }}
            >
              <AlertTriangle size={18} strokeWidth={1.75} style={{ flexShrink: 0, marginTop: 1 }} />
              <div style={{ flex: 1, fontSize: 13 }}>{feedback.text}</div>
              <button
                type="button"
                className="cg-btn cg-btn--plain cg-btn--compact"
                onClick={() => setFeedback(null)}
                aria-label="Dismiss message"
              >
                <X size={15} />
              </button>
            </div>
          )}
        </div>
      )}

      <main className="receive-workspace">
        <aside className="receive-sheet-col" aria-label="Receiving inbox and facility readiness">
          <InboundQueueCard
            data={{
              ...data,
              extraNeeds,
              assessmentNote,
            }}
          />
          <ServiceReportsCard
            facilityId={data.id}
            now={data.now}
            reports={data.reports}
            busy={busy}
            isOffline={isOffline}
            onReport={(key, value) => sendCommand("report", { id: data.id, key, value })}
          />
        </aside>

        <section className="receive-detail-col" aria-label="Selected receiving case">
          {!req ? (
            <div className="apple-grouped-card" style={{ padding: "28px 24px", display: "flex", flexDirection: "column", gap: 8 }}>
              <h1 style={{ margin: 0, fontSize: 22, fontWeight: 600, letterSpacing: "-0.02em" }}>
                {meta.name} receiving desk ready
              </h1>
              <p className="cg-subtle" style={{ margin: 0, fontSize: 15 }}>
                Waiting for 108 Command or the ambulance crew to send a pre-alert to {meta.name}. You can keep facility service reports current on the left in the meantime.
              </p>
            </div>
          ) : (
            <>
              <CaseDetailCard
                caseRef={data.ref}
                unit={data.unit}
                stage={stage}
                needs={needs}
                extraNeeds={extraNeeds}
                revision={revision}
                req={req}
                incidentDetails={data.incidentDetails}
                assessmentNote={assessmentNote}
              />

              {readiness.beforeArrival && (
                <ReadinessActionsCard
                  req={req}
                  revision={revision}
                  readiness={readiness}
                  busy={busy}
                  isOffline={isOffline}
                  draftReply={draftReply}
                  onDraftChange={setDraftReply}
                  onMarkSeen={() => sendCommand("seen")}
                  onSendReply={(value, reason) =>
                    sendCommand("reply", {
                      value,
                      uid: req.uid,
                      eta: req.eta ?? null,
                      revision,
                      ...(reason ? { reason } : {}),
                    })
                  }
                />
              )}

              <HandoverCard
                facilityId={data.id}
                caseRef={data.ref}
                unit={data.unit}
                stage={stage}
                beforeArrival={readiness.beforeArrival}
                handoverRecorded={handoverRecorded}
                busy={busy}
                isOffline={isOffline}
                onHandover={() => sendCommand("handover")}
                onReceivingIssue={() => sendCommand("issue")}
              />
            </>
          )}
        </section>
      </main>
    </div>
  );
}
