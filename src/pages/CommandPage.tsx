import { useEffect, useRef, useState } from "react";
import { useConvexConnectionState, useMutation, useQuery } from "convex/react";
import {
  AlertTriangle,
  Ambulance,
  ArrowRight,
  ArrowRightLeft,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  CloudRain,
  Eye,
  HelpCircle,
  Inbox,
  Link2,
  LogOut,
  MapPin,
  Phone,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  UserCheck,
  Wifi,
  WifiOff,
  X,
  XCircle,
} from "lucide-react";
import { convexHttp } from "../lib/convexClient";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import {
  clearStoredSecret,
  createCommandId,
  generateSecret,
  getStoredSecret,
  sha256Hex,
  storeSecret,
} from "../lib/auth";
import {
  AREA_AMBULANCES,
  EXTRA_RESOURCE_LABELS,
  FACILITY_META,
  RESOURCE_KEYS,
  RESOURCE_LABELS,
  formatClockIST,
  formatEvidenceAge,
} from "../lib/routes";
import { useFieldNotesRelay } from "../lib/fieldNotes";
import { MedicalNetworkIcon } from "../components/MedicalNetworkIcon";
import { CommandMap } from "../components/CommandMap";
import { StudioInvitesModal } from "../components/StudioInvitesModal";
import type {
  CandidateRow,
  CandidateStatus,
  CareGridSnapshot,
  CommandStateData,
  FacilityId,
  ResourceKey,
} from "../types/caregrid";

interface CommandPageProps {
  onNavigate: (path: string) => void;
}

const EXAMPLE_INCIDENT_DETAILS = "Road incident. Caller reports one person needs assessment.";
const PICKUP_LOCATION = "Kurla pickup · Mumbai";

interface CompletedCaseRecord {
  ref: string;
  pickup: string;
  unit: string;
  hospitalId?: FacilityId;
  recipient?: string;
  closedAt: number;
}

function statusMeta(status: CandidateStatus) {
  switch (status) {
    case "supported":
      return { label: "Supported", tone: "green", Icon: CheckCircle2 };
    case "verify":
      return { label: "Verify by phone", tone: "amber", Icon: HelpCircle };
    case "review":
      return { label: "Review required", tone: "amber", Icon: AlertTriangle };
    case "mismatch":
      return { label: "Mismatch", tone: "red", Icon: XCircle };
    case "pending":
    default:
      return { label: "Pending", tone: "neutral", Icon: Clock };
  }
}

function describeAssignmentAndStatus(data: CommandStateData): {
  assigned: boolean;
  badgeText: string;
  detailText: string;
  tone: "amber" | "blue" | "green" | "red";
} {
  const step = data.operation?.step;
  if (step === "waiting") {
    return {
      assigned: false,
      badgeText: "No active request",
      detailText: "Standby for incoming 108 call.",
      tone: "amber",
    };
  }
  if (step === "reported" && data.operation?.driverPing?.note === "CREW_STATUS:REJECTED") {
    return {
      assigned: false,
      badgeText: `Rejected · ${data.unit}`,
      detailText: `${data.unit} rejected the previous assignment. Assign an available ambulance.`,
      tone: "red",
    };
  }
  if (step === "reported") {
    return {
      assigned: false,
      badgeText: "Not assigned",
      detailText: "No ambulance assigned yet. Select an available ambulance below or on the map.",
      tone: "amber",
    };
  }
  if (step === "assigned") {
    if (data.operation?.driverPing?.note === "CREW_STATUS:REJECTED") {
      return {
        assigned: true,
        badgeText: `Rejected · ${data.unit}`,
        detailText: `${data.unit} rejected the assignment on Field.`,
        tone: "red",
      };
    }
    return {
      assigned: true,
      badgeText: `Assigned · ${data.unit}`,
      detailText: `Dispatched to ${data.unit}. Waiting for the driver to accept.`,
      tone: "blue",
    };
  }
  if (step === "accepted") {
    return {
      assigned: true,
      badgeText: `${data.unit} accepted`,
      detailText: `${data.unit} accepted the call and is preparing to depart.`,
      tone: "blue",
    };
  }
  if (step === "toPickup") {
    return {
      assigned: true,
      badgeText: `${data.unit} traveling`,
      detailText: `${data.unit} is traveling toward ${data.operation?.pickup || PICKUP_LOCATION}.`,
      tone: "blue",
    };
  }
  if (step === "pickup") {
    return {
      assigned: true,
      badgeText: `${data.unit} arrived`,
      detailText: `${data.unit} reported arrival at location. Waiting for patient assessment.`,
      tone: "green",
    };
  }
  if (step === "closed") {
    return {
      assigned: true,
      badgeText: `Completed · ${data.unit}`,
      detailText: data.request ? `Handed over at Hospital ${data.request.id}.` : "Incident closed.",
      tone: "green",
    };
  }
  if (data.stage === "Receiving issue") {
    return {
      assigned: true,
      badgeText: `Issue · ${data.unit}`,
      detailText: "Hospital reported receiving issue. Transfer draft needed.",
      tone: "red",
    };
  }
  if (data.stage === "Transfer draft") {
    return {
      assigned: true,
      badgeText: `Transfer ticket · ${data.unit}`,
      detailText: data.transfer
        ? `Transfer draft created from Hospital ${data.transfer.origin}. Ready to close ticket.`
        : "Transfer draft recorded.",
      tone: "amber",
    };
  }
  if (data.stage === "Arrived") {
    if (data.operation?.handoverRecorded) {
      return {
        assigned: true,
        badgeText: `Handover sent · ${data.unit}`,
        detailText: `Handover recorded (${data.operation.handoverRecorded.recipient}). Awaiting Hospital ${data.request?.id ?? ""} acknowledgement.`,
        tone: "blue",
      };
    }
    return {
      assigned: true,
      badgeText: `Arrived · ${data.unit}`,
      detailText: data.request
        ? `Arrived at Hospital ${data.request.id}. Driver recording intake handover.`
        : "Arrived at hospital.",
      tone: "green",
    };
  }
  if (data.stage === "Handed over") {
    return {
      assigned: true,
      badgeText: `Handover confirmed`,
      detailText: data.request
        ? `Hospital ${data.request.id} acknowledged intake. Ready for 108 operator to close ticket ${data.ref}.`
        : "Handover confirmed. Ready to close incident.",
      tone: "green",
    };
  }
  if (data.stage === "En route") {
    return {
      assigned: true,
      badgeText: `En route · ${data.unit}`,
      detailText: data.request ? `Transporting to Hospital ${data.request.id}.` : "En route to hospital.",
      tone: "blue",
    };
  }
  if (data.request && (data.request.conflict || ["Limited", "Unable"].includes(data.request.answer))) {
    return {
      assigned: true,
      badgeText: `Action needed · ${data.unit}`,
      detailText: `Hospital ${data.request.id} is not viable. Notify driver and redirect.`,
      tone: "red",
    };
  }
  if (data.operation?.driverPing && !data.operation.driverPing.note.startsWith("CREW_STATUS:")) {
    return {
      assigned: true,
      badgeText: `Driver ping · ${data.unit}`,
      detailText: data.operation.driverPing.note,
      tone: "amber",
    };
  }
  if (data.operation?.operatorNotice?.toId && data.request?.id === data.operation.operatorNotice.toId) {
    return {
      assigned: true,
      badgeText: `Redirected · Hospital ${data.request.id}`,
      detailText: data.operation.operatorNotice.message,
      tone: "blue",
    };
  }
  if (data.request) {
    return {
      assigned: true,
      badgeText: `Hospital ${data.request.id} selected`,
      detailText: `Driver selected Hospital ${data.request.id}. Monitoring hospital verification.`,
      tone: "blue",
    };
  }
  return {
    assigned: true,
    badgeText: `Assessed · ${data.unit}`,
    detailText: `Assessment received. Waiting for ${data.unit} driver to select hospital.`,
    tone: "green",
  };
}

export function CommandPage({ onNavigate }: CommandPageProps) {
  const [secret, setSecret] = useState<string | null>(() => getStoredSecret());
  const snapshot = useQuery(
    api.demo.snapshot,
    secret ? { secret } : "skip",
  ) as CareGridSnapshot<CommandStateData> | null | undefined;
  const conn = useConvexConnectionState();

  const runCommand = useMutation(api.demo.command);
  const createRun = useMutation(api.demo.createRun);
  const inviteGrant = useMutation(api.demo.invite);
  const revokeGrant = useMutation(api.demo.revoke);
  const closeRun = useMutation(api.demo.closeRun);

  const [sidebarTab, setSidebarTab] = useState<"active" | "completed">("active");
  const [requestSelected, setRequestSelected] = useState(false);
  const [selectedAmbulanceUnit, setSelectedAmbulanceUnit] = useState<string | null>(null);
  const [focusedHospital, setFocusedHospital] = useState<FacilityId>("B");
  const [completedHistory, setCompletedHistory] = useState<CompletedCaseRecord[]>([]);
  const [activityOpen, setActivityOpen] = useState(false);
  const [phoneModalId, setPhoneModalId] = useState<FacilityId | null>(null);
  const [reasonModalRow, setReasonModalRow] = useState<CandidateRow | null>(null);
  const [invitesOpen, setInvitesOpen] = useState(false);
  const [scenarioOpen, setScenarioOpen] = useState(false);
  const [switchTarget, setSwitchTarget] = useState<CandidateRow | null>(null);
  const [directionTarget, setDirectionTarget] = useState<{
    row: CandidateRow;
    kind: "select" | "depart_alert";
  } | null>(null);
  const [callDetails, setCallDetails] = useState(EXAMPLE_INCIDENT_DETAILS);
  const [busy, setBusy] = useState(false);
  const [autoDriver, setAutoDriver] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: "red" | "blue"; text: string } | null>(null);
  const [everConnected, setEverConnected] = useState(false);
  const fieldRelay = useFieldNotesRelay(snapshot?.data?.ref);
  const activeLinksRef = useRef(snapshot?.links ?? []);
  activeLinksRef.current = snapshot?.links ?? [];
  const issuedRoleSecretsRef = useRef<Map<string, string>>(new Map());

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || busy) return;
      if (directionTarget) setDirectionTarget(null);
      else if (switchTarget) setSwitchTarget(null);
      else if (phoneModalId) setPhoneModalId(null);
      else if (reasonModalRow) setReasonModalRow(null);
      else if (activityOpen) setActivityOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activityOpen, busy, directionTarget, phoneModalId, reasonModalRow, switchTarget]);

  useEffect(() => {
    if (conn.isWebSocketConnected) setEverConnected(true);
  }, [conn.isWebSocketConnected]);

  useEffect(() => {
    if (snapshot === null) {
      clearStoredSecret();
    } else if (snapshot && !["Presenter", "Dispatch"].includes(snapshot.role)) {
      onNavigate("/");
    }
  }, [onNavigate, snapshot]);

  // Automatically fulfill independent /crew and /receive tab session requests on this browser
  useEffect(() => {
    if (
      typeof BroadcastChannel === "undefined" ||
      !secret ||
      !snapshot ||
      snapshot.role !== "Presenter"
    ) {
      return;
    }
    const channel = new BroadcastChannel("caregrid.session.handshake");
    const handled = new Set<string>();

    channel.onmessage = async (event) => {
      const msg = event.data;
      if (!msg) return;
      if (msg.type === "PING_RUN") {
        channel.postMessage({ type: "RUN_AVAILABLE" });
        return;
      }
      if (msg.type !== "REQUEST_JOIN" || !msg.requesterId) return;
      if (!["Crew", "Hospital", "Family"].includes(msg.role)) return;
      if (handled.has(msg.requesterId)) return;
      handled.add(msg.requesterId);

      const facility: FacilityId = ["A", "B", "C"].includes(msg.facility) ? msg.facility : "B";
      const cacheKey = `${secret}:${msg.role}:${facility}`;
      const existingGrantActive =
        msg.role === "Hospital"
          ? activeLinksRef.current.some((l) => l.role === "Hospital" && l.facility === facility)
          : activeLinksRef.current.some((l) => l.role === msg.role);
      const cachedSecret = existingGrantActive ? issuedRoleSecretsRef.current.get(cacheKey) : undefined;
      if (cachedSecret) {
        channel.postMessage({
          type: "GRANT_JOIN",
          requesterId: msg.requesterId,
          role: msg.role,
          facility,
          secret: cachedSecret,
        });
        return;
      }

      try {
        const inviteSecret = generateSecret();
        const digest = await sha256Hex(inviteSecret);
        await inviteGrant({ secret, digest, role: msg.role, facility });
        issuedRoleSecretsRef.current.set(cacheKey, inviteSecret);
        channel.postMessage({
          type: "GRANT_JOIN",
          requesterId: msg.requesterId,
          role: msg.role,
          facility,
          secret: inviteSecret,
        });
      } catch {
        handled.delete(msg.requesterId);
      }
    };

    channel.postMessage({ type: "RUN_AVAILABLE" });
    return () => channel.close();
  }, [inviteGrant, secret, snapshot?.role]);

  const syncedReqId = snapshot?.data?.request?.id;
  const syncedProvisionalId = snapshot?.data?.operation?.provisional;
  const syncedOpStep = snapshot?.data?.operation?.step;

  useEffect(() => {
    if (syncedReqId) {
      setFocusedHospital(syncedReqId);
    } else if (syncedProvisionalId) {
      setFocusedHospital(syncedProvisionalId);
    }
  }, [syncedProvisionalId, syncedReqId]);

  // Clear temporary ambulance preview selection once assigned; return to queue view smoothly on close
  useEffect(() => {
    if (syncedOpStep && syncedOpStep !== "reported") {
      setSelectedAmbulanceUnit(null);
    }
    if (syncedOpStep === "closed") {
      setRequestSelected(false);
    }
  }, [syncedOpStep]);

  // Record closed case into Completed requests list
  useEffect(() => {
    const d = snapshot?.data;
    if (!d) return;
    if (d.operation?.step === "closed") {
      setCompletedHistory((prev) => {
        if (prev.some((p) => p.ref === d.ref && p.closedAt === d.now)) return prev;
        return [
          {
            ref: d.ref,
            pickup: d.operation?.pickup || PICKUP_LOCATION,
            unit: d.unit,
            hospitalId: d.request?.id,
            closedAt: d.now,
          },
          ...prev,
        ];
      });
    }
  }, [snapshot?.data]);

  const isOffline = everConnected && !conn.isWebSocketConnected;

  // Self-dependent automated Field driver workflow when Presenter runs solo (pauses automatically if an external Crew invite exists)
  useEffect(() => {
    if (!snapshot || !secret || snapshot.role !== "Presenter" || !autoDriver || busy || isOffline) return;
    if (snapshot.links.some((l) => l.role === "Crew")) return;
    const d = snapshot.data;
    const opState = d.operation;
    if (!opState) return;

    const currentReq = d.request;
    const nonViable = Boolean(
      currentReq && (currentReq.conflict || ["Limited", "Unable"].includes(currentReq.answer)),
    );
    const hasPingedAlready = d.history.some((h) => h.message.toLowerCase().includes("verification"));

    let nextCmd: { kind: string; extra?: Record<string, unknown>; delayMs: number } | null = null;

    if (opState.step === "assigned") {
      nextCmd = { kind: "accept_assignment", delayMs: 2000 };
    } else if (opState.step === "accepted") {
      nextCmd = { kind: "navigate_pickup", delayMs: 1800 };
    } else if (opState.step === "toPickup") {
      nextCmd = { kind: "arrive_pickup", delayMs: 5400 };
    } else if (opState.step === "pickup") {
      nextCmd = { kind: "assess", extra: { needs: ["team", "CT"] }, delayMs: 3000 };
    } else if (opState.step === "assessed" && !currentReq && d.stage === "Assigned" && d.rows[0]) {
      const targetRow = d.rows[0];
      nextCmd = {
        kind: "select",
        extra:
          !d.needs.length || targetRow.status !== "supported"
            ? { id: targetRow.id, reason: "Operator direction" }
            : { id: targetRow.id },
        delayMs: 2800,
      };
    } else if (
      opState.step === "assessed" &&
      currentReq &&
      d.stage === "Destination selected" &&
      !opState.driverPing &&
      !opState.operatorNotice &&
      !nonViable &&
      !hasPingedAlready
    ) {
      nextCmd = {
        kind: "ping_dispatch",
        extra: {
          id: currentReq.id,
          details: `Driver reported possible CT unavailability at Hospital ${currentReq.id} — verify by phone`,
        },
        delayMs: 2800,
      };
    } else if (
      opState.step === "assessed" &&
      currentReq &&
      d.stage === "Destination selected" &&
      !opState.driverPing &&
      !nonViable &&
      (Boolean(opState.operatorNotice) || hasPingedAlready)
    ) {
      nextCmd = { kind: "depart", delayMs: 3000 };
    } else if (d.stage === "En route" && currentReq && !d.transfer) {
      nextCmd = { kind: "arrive", delayMs: 5400 };
    } else if (d.stage === "Arrived" && !opState.handoverRecorded) {
      nextCmd = {
        kind: "record_handover",
        extra: {
          details: `Emergency Intake Team · Hospital ${currentReq?.id ?? ""}`,
        },
        delayMs: 2400,
      };
    } else if (
      d.stage === "Arrived" &&
      opState.handoverRecorded &&
      !snapshot.links.some((l) => l.role === "Hospital")
    ) {
      nextCmd = { kind: "handover", delayMs: 2600 };
    } else if (opState.step === "closed") {
      nextCmd = { kind: "next_emergency", delayMs: 4200 };
    }

    if (!nextCmd) return;

    const scheduled = nextCmd;
    const timer = window.setTimeout(() => {
      runCommand({
        secret,
        version: snapshot.version,
        commandId: createCommandId(),
        issued: snapshot.issued,
        kind: scheduled.kind,
        ...(scheduled.extra ?? {}),
      } as any).catch(() => undefined);
    }, scheduled.delayMs);

    return () => window.clearTimeout(timer);
  }, [autoDriver, busy, isOffline, runCommand, secret, snapshot]);

  async function sendCommand(kind: string, extra: Record<string, unknown> = {}) {
    if (!secret || !snapshot || isOffline) return;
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
      const msg = err instanceof Error ? err.message : "Command failed";
      if (msg.includes("STALE")) {
        setFeedback({
          tone: "blue",
          text: "State updated elsewhere — refreshed with latest server snapshot.",
        });
      } else if (msg.includes("EXPIRED") || msg.includes("DENIED")) {
        setFeedback({
          tone: "red",
          text: "Access denied or session expired. Return to welcome to start or join a run.",
        });
      } else {
        setFeedback({
          tone: "red",
          text: `Action rejected (${msg}). Check current stage and requirements.`,
        });
      }
    } finally {
      setBusy(false);
    }
  }

  async function startFreshRun(operational: boolean, withIncomingRequest = true) {
    setBusy(true);
    setFeedback(null);
    try {
      const oldSecret = secret;
      const nextSecret = generateSecret();
      const digest = await sha256Hex(nextSecret);
      await createRun({ digest, operational });
      if (operational && withIncomingRequest) {
        const createdSnap = (await convexHttp.query(api.demo.snapshot, {
          secret: nextSecret,
        })) as { version: number; issued: number } | null;
        if (createdSnap) {
          await convexHttp.mutation(api.demo.command, {
            secret: nextSecret,
            version: createdSnap.version,
            commandId: createCommandId(),
            issued: createdSnap.issued,
            kind: "create_incident",
            pickup: PICKUP_LOCATION,
            details: EXAMPLE_INCIDENT_DETAILS,
          });
        }
      }
      storeSecret(nextSecret);
      setSecret(nextSecret);
      setRequestSelected(false);
      setSelectedAmbulanceUnit(null);
      setFocusedHospital("B");
      setPhoneModalId(null);
      setReasonModalRow(null);
      setSwitchTarget(null);
      setDirectionTarget(null);
      if (oldSecret) {
        closeRun({ secret: oldSecret }).catch(() => undefined);
      }
    } catch {
      setFeedback({ tone: "red", text: "Could not create a new simulation run." });
    } finally {
      setBusy(false);
    }
  }

  function handleLeave() {
    clearStoredSecret();
    setSecret(null);
    onNavigate("/");
  }

  if (!secret || snapshot === undefined || snapshot === null) {
    return (
      <div className="command-shell" style={{ justifyContent: "center", alignItems: "center", padding: 24 }}>
        <div className="cg-card" style={{ maxWidth: 420, width: "100%", padding: 24 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <MedicalNetworkIcon size={26} />
            <h1 style={{ margin: 0, fontSize: 19, fontWeight: 600 }}>
              {!secret
                ? "No active Command session"
                : snapshot === undefined
                  ? "Connecting to CareGrid Command…"
                  : "Session unavailable"}
            </h1>
          </div>
          <p className="cg-subtle" style={{ margin: 0 }}>
            {!secret
              ? "Start a private simulation run or join with a Studio invitation link."
              : snapshot === undefined
                ? "Loading live simulation state."
                : "This session has expired, been closed, or was revoked."}
          </p>
          {snapshot !== undefined && (
            <button type="button" className="cg-btn cg-btn--primary" onClick={() => onNavigate("/")}>
              Return to welcome
            </button>
          )}
        </div>
      </div>
    );
  }

  const data = snapshot.data;
  const completedCases =
    data.completedCases && data.completedCases.length > 0 ? data.completedCases : completedHistory;
  const op = data.operation;
  const req = data.request;
  const isPresenter = snapshot.role === "Presenter";
  const hasCrewInvite = snapshot.links.some((l) => l.role === "Crew");
  const hasHospitalInvite = Boolean(
    req?.id && snapshot.links.some((l) => l.role === "Hospital" && l.facility === req.id),
  );
  const crewRejected = op?.driverPing?.note === "CREW_STATUS:REJECTED";
  const primaryUnitAvailable =
    autoDriver || op?.driverPing?.note === "CREW_STATUS:AVAILABLE";
  const isPhonePing = Boolean(op?.driverPing && !op.driverPing.note.startsWith("CREW_STATUS:"));
  const visibleAmbulances = primaryUnitAvailable
    ? AREA_AMBULANCES
    : AREA_AMBULANCES.filter((a) => a.unit !== data.unit);
  const step = op?.step;
  const hasActiveRequest = !op || (step !== "waiting" && step !== "closed");
  const isUnassigned = step === "reported";
  const isHospitalPhase =
    !op ||
    (step !== "waiting" &&
      step !== "closed" &&
      (step === "assessed" ||
        ["Destination selected", "En route", "Arrived", "Receiving issue", "Transfer draft", "Handed over"].includes(
          data.stage,
        )));

  const beforeArrival = ["Assigned", "Destination selected", "En route"].includes(data.stage);
  const canEditNeeds = beforeArrival && !data.transfer && (!op || step === "assessed");
  const canSelectHospital =
    beforeArrival && !data.transfer && (!op || step === "pickup" || step === "assessed");
  const canDepart =
    ["Assigned", "Destination selected"].includes(data.stage) &&
    !!req &&
    !data.transfer &&
    (!op || step === "pickup" || step === "assessed");
  const canDepartAlert =
    !!op && (step === "pickup" || step === "assessed") && !req && data.stage === "Assigned";
  const canArrive = data.stage === "En route" && !!req && !data.transfer;

  const isCurrentHospitalNonViable = Boolean(
    req && (req.conflict || ["Limited", "Unable"].includes(req.answer)),
  );
  const nextBestRow: CandidateRow | null = req
    ? (data.rows.find((r) => r.id !== req.id && r.status !== "mismatch" && r.trip) ??
      data.rows.find((r) => r.id !== req.id) ??
      null)
    : null;

  const activeRouteId: FacilityId = req?.id ?? op?.provisional ?? focusedHospital;
  const activeRouteRow = data.rows.find((r) => r.id === activeRouteId);
  const activeRouteMeta = FACILITY_META[activeRouteId];
  const activeRouteKm =
    activeRouteId === "B" && data.flood && activeRouteMeta.detourKm
      ? activeRouteMeta.detourKm
      : activeRouteMeta.distanceKm;

  const assignSummary = describeAssignmentAndStatus(data);

  return (
    <div className="map-first-shell">
      {/* FULL-BLEED OPENFREEMAP POSITRON BACKGROUND */}
      <CommandMap
        data={data}
        requestSelected={requestSelected}
        selectedAmbulanceUnit={selectedAmbulanceUnit}
        focusedHospital={focusedHospital}
        primaryUnitAvailable={primaryUnitAvailable}
        onSelectRequest={() => {
          setSidebarTab("active");
          setRequestSelected(true);
        }}
        onSelectAmbulance={(unit) => {
          setSelectedAmbulanceUnit(unit);
          setSidebarTab("active");
          setRequestSelected(true);
        }}
        onSelectHospital={(id) => {
          setFocusedHospital(id);
          setRequestSelected(true);
        }}
      />

      {/* FLOATING TOP APPLICATION BAR */}
      <header className="map-topbar" aria-label="CareGrid Command toolbar">
        <div className="map-topbar-group">
          <div className="light-glass-pill">
            <MedicalNetworkIcon size={22} />
            <span style={{ fontWeight: 600, fontSize: 15 }}>CareGrid</span>
            <span className="cmd-title-divider" aria-hidden="true" />
            <span style={{ fontWeight: 600, fontSize: 14 }}>Command</span>
          </div>

          <div className="light-glass-pill cmd-sim-pill">
            <span>Simulation · Fictional patients and facilities</span>
          </div>
        </div>

        <div className="map-topbar-group">
          <div className="light-glass-pill tabular">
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
            <strong>{formatClockIST(data.now)} IST</strong>
          </div>

          <button
            type="button"
            className="light-glass-btn"
            aria-expanded={activityOpen}
            onClick={() => setActivityOpen((v) => !v)}
          >
            <Inbox size={16} strokeWidth={1.75} />
            <span>Activity</span>
            <span key={data.history.length} className="count-badge tabular">{data.history.length}</span>
          </button>

          <div className="light-glass-pill">
            <UserCheck size={15} strokeWidth={1.75} color="#007AFF" />
            <span>{isPresenter ? "108 Operator · Presenter" : "108 Operator"}</span>
          </div>

          <button
            type="button"
            className="light-glass-btn"
            onClick={handleLeave}
            aria-label="Exit Command session"
          >
            <LogOut size={15} strokeWidth={1.75} />
            <span>Exit</span>
          </button>
        </div>
      </header>

      {/* FLOATING LEFT SIDEBAR — NO VISIBLE SCROLLBAR */}
      <aside className="map-left-sheet map-left-sheet--noscroll" aria-label="Requests and dispatch workflow">
        {!requestSelected ? (
          /* ================= QUEUE VIEW: ACTIVE & COMPLETED REQUESTS ================= */
          <div className="sidebar-panel-fill">
            {/* Apple Segmented Controls / Light */}
            <div className="apple-segmented-track" data-tab={sidebarTab} role="tablist" aria-label="Request views">
              <span className="apple-segmented-thumb" aria-hidden="true" />
              <button
                type="button"
                role="tab"
                aria-selected={sidebarTab === "active"}
                className={`apple-segmented-item${sidebarTab === "active" ? " is-selected" : ""}`}
                onClick={() => setSidebarTab("active")}
              >
                Active requests ({hasActiveRequest ? 1 : 0})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={sidebarTab === "completed"}
                className={`apple-segmented-item${sidebarTab === "completed" ? " is-selected" : ""}`}
                onClick={() => setSidebarTab("completed")}
              >
                Completed ({completedCases.length})
              </button>
            </div>

            <div className="sidebar-scroll-hidden">
              {sidebarTab === "active" && (
                <>
                  <div className="apple-section-group">
                    <div className="apple-section-title">Current requests</div>

                    {hasActiveRequest ? (
                      <div className="apple-grouped-list">
                        <button
                          type="button"
                          className="apple-request-row"
                          onClick={() => setRequestSelected(true)}
                        >
                          <div style={{ minWidth: 0, flex: 1, display: "flex", flexDirection: "column", gap: 4 }}>
                            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                              <strong style={{ fontSize: 17, fontWeight: 600 }}>Incident {data.ref}</strong>
                              <span
                                className={`cg-pill cg-pill--${assignSummary.tone}`}
                              >
                                {assignSummary.assigned ? assignSummary.badgeText : "Not assigned"}
                              </span>
                            </div>
                            <div className="cg-subtle" style={{ fontSize: 14 }}>
                              {op?.pickup || PICKUP_LOCATION}
                            </div>
                            <div style={{ fontSize: 13, color: "#6E6E73" }}>
                              {assignSummary.detailText}
                            </div>
                          </div>
                          <ChevronRight size={18} strokeWidth={2} color="#C7C7CC" />
                        </button>
                      </div>
                    ) : (
                      <div className="apple-grouped-card" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                        <div style={{ fontSize: 17, fontWeight: 600 }}>No active request</div>
                        <p className="cg-subtle" style={{ margin: 0, fontSize: 14 }}>
                          Record an incoming 108 emergency request to place it on the map.
                        </p>
                        {step === "waiting" && (
                          <>
                            <textarea
                              aria-label="Incoming 108 call details"
                              className="cg-input"
                              rows={2}
                              maxLength={240}
                              value={callDetails}
                              onChange={(e) => setCallDetails(e.target.value)}
                            />
                            <button
                              type="button"
                              className="apple-prominent-btn"
                              disabled={busy || isOffline || !callDetails.trim()}
                              onClick={async () => {
                                await sendCommand("create_incident", {
                                  pickup: PICKUP_LOCATION,
                                  details: callDetails.trim(),
                                });
                              }}
                            >
                              Record incoming request
                            </button>
                          </>
                        )}
                        {step === "closed" && (
                          <>
                            <p className="cg-subtle" style={{ margin: 0, fontSize: 13 }}>
                              Ticket {data.ref} resolved and archived to Completed.{" "}
                              {isPresenter && autoDriver
                                ? "Next 108 emergency call arrives shortly…"
                                : "Ready for the next 108 call."}
                            </p>
                            <button
                              type="button"
                              className="apple-prominent-btn"
                              disabled={busy || isOffline}
                              onClick={() => sendCommand("next_emergency")}
                            >
                              Receive next 108 emergency
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Scroll down section for requests that are already over */}
                  <div className="apple-section-group">
                    <div className="apple-section-title">Completed requests</div>
                    {completedCases.length === 0 ? (
                      <div className="apple-grouped-card">
                        <span className="cg-subtle" style={{ fontSize: 14 }}>
                          Completed requests appear below once an incident finishes.
                        </span>
                      </div>
                    ) : (
                      <div className="apple-grouped-list">
                        {completedCases.map((item) => (
                          <div key={`${item.ref}-${item.closedAt}`} className="apple-list-row" style={{ cursor: "default", minHeight: 68 }}>
                            <div>
                              <div style={{ fontSize: 15, fontWeight: 600 }}>
                                {item.ref} · {item.unit}
                              </div>
                              <div className="cg-subtle" style={{ fontSize: 13 }}>
                                {item.pickup}
                                {item.hospitalId ? ` → Hospital ${item.hospitalId}` : ""}
                              </div>
                            </div>
                            <span className="cg-pill cg-pill--green tabular">
                              Closed {formatClockIST(item.closedAt)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}

              {sidebarTab === "completed" && (
                <div className="apple-section-group">
                  <div className="apple-section-title">Completed tickets ({completedCases.length})</div>
                  {completedCases.length === 0 ? (
                    <div className="apple-grouped-card">
                      <span className="cg-subtle" style={{ fontSize: 14 }}>
                        No requests have finished yet in this session.
                      </span>
                    </div>
                  ) : (
                    <div className="apple-grouped-list">
                      {completedCases.map((item) => (
                        <div key={`${item.ref}-${item.closedAt}`} className="apple-list-row" style={{ cursor: "default", minHeight: 68 }}>
                          <div>
                            <div style={{ fontSize: 15, fontWeight: 600 }}>
                              {item.ref} · {item.unit}
                            </div>
                            <div className="cg-subtle" style={{ fontSize: 13 }}>
                              {item.pickup}
                              {item.hospitalId ? ` → Hospital ${item.hospitalId}` : ""}
                            </div>
                            {item.recipient && (
                              <div className="cg-subtle" style={{ fontSize: 12 }}>
                                Handover: {item.recipient}
                              </div>
                            )}
                          </div>
                          <span className="cg-pill cg-pill--green tabular">
                            {formatClockIST(item.closedAt)} IST
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        ) : (
          /* ================= SELECTED REQUEST DETAIL VIEW (APPLE SPACING, NO SCROLLBAR) ================= */
          <div className="sidebar-panel-fill">
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
              <button
                type="button"
                className="cg-btn cg-btn--plain cg-btn--compact"
                style={{ paddingInline: 4, minHeight: 40, fontSize: 15 }}
                onClick={() => setRequestSelected(false)}
              >
                <ChevronLeft size={18} strokeWidth={2} /> Active requests
              </button>
              <span className={`cg-pill cg-pill--${assignSummary.tone}`}>{assignSummary.badgeText}</span>
            </div>

            <div className="sidebar-scroll-hidden">
              {/* Whose emergency & request information */}
              <div className="apple-grouped-card" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <strong style={{ fontSize: 20, fontWeight: 600, letterSpacing: "-0.02em" }}>
                    Incident {data.ref}
                  </strong>
                  <span className="cg-subtle tabular" style={{ fontSize: 13 }}>
                    {formatClockIST(data.now)} IST
                  </span>
                </div>
                <div className="cg-subtle" style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 14 }}>
                  <MapPin size={15} strokeWidth={1.75} />
                  <span>{op?.pickup || PICKUP_LOCATION}</span>
                </div>
                <p style={{ margin: 0, fontSize: 15, lineHeight: 1.45, color: "#1D1D1F" }}>
                  {op?.details || EXAMPLE_INCIDENT_DETAILS}
                </p>
              </div>

              {/* Dispatcher event prompt matching exact Field state (single crisp banner without duplication) */}
              {!isCurrentHospitalNonViable && !isPhonePing && (
              <div className={`apple-notice-card apple-notice-card--${assignSummary.tone}`}>
                {step === "pickup" ? (
                  <CheckCircle2 size={20} strokeWidth={1.75} style={{ flexShrink: 0, marginTop: 1 }} />
                ) : (
                  <Ambulance size={20} strokeWidth={1.75} style={{ flexShrink: 0, marginTop: 1 }} />
                )}
                <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                  <strong style={{ fontSize: 15 }}>
                    {isUnassigned
                      ? "No ambulance assigned"
                      : step === "assigned"
                        ? `${data.unit} assigned`
                        : step === "accepted"
                          ? `${data.unit} accepted the call`
                          : step === "toPickup"
                            ? `${data.unit} is traveling to emergency`
                            : step === "pickup"
                              ? `${data.unit} has arrived at location`
                              : op?.operatorNotice?.toId && req?.id === op.operatorNotice.toId
                                ? `Driver & Command notified · Hospital ${req.id}`
                                : req
                                  ? `Driver selected Hospital ${req.id}`
                                  : "Patient assessment received"}
                  </strong>
                  <span>{assignSummary.detailText}</span>
                </div>
              </div>
              )}

              {feedback && (
                <div
                  className={`apple-notice-card ${feedback.tone === "red" ? "apple-notice-card--red" : "apple-notice-card--blue"}`}
                  role="alert"
                >
                  <span style={{ flex: 1 }}>{feedback.text}</span>
                  <button
                    type="button"
                    className="cg-btn cg-btn--plain cg-btn--compact"
                    style={{ minHeight: 28, padding: "0 4px" }}
                    onClick={() => setFeedback(null)}
                    aria-label="Dismiss"
                  >
                    <X size={15} />
                  </button>
                </div>
              )}

              {/* Step 1: Unassigned -> Available ambulances in the area */}
              {isUnassigned && (
                <div className="apple-section-group">
                  <div className="apple-section-title">Available ambulances</div>
                  {crewRejected && (
                    <div className="apple-notice-card apple-notice-card--red">
                      <XCircle size={18} strokeWidth={1.75} style={{ flexShrink: 0, marginTop: 1 }} />
                      <span style={{ fontSize: 13 }}>
                        <strong>{data.unit} rejected the assignment on Field.</strong> Tap <strong>Go available</strong> on Field to make {data.unit} available again.
                      </span>
                    </div>
                  )}
                  {!primaryUnitAvailable && !crewRejected && (
                    <div className="apple-notice-card apple-notice-card--amber">
                      <Clock size={18} strokeWidth={1.75} style={{ flexShrink: 0, marginTop: 1 }} />
                      <span style={{ fontSize: 13 }}>
                        <strong>{data.unit} is Off duty on Field.</strong> Tap <strong>Go available</strong> on the Field app to make {data.unit} available here.
                      </span>
                    </div>
                  )}
                  <div className="apple-grouped-list">
                    {visibleAmbulances.map((amb) => {
                      const isSelected = selectedAmbulanceUnit === amb.unit;
                      return (
                        <div
                          key={amb.unit}
                          className={`apple-hosp-row${isSelected ? " is-focused" : ""}`}
                          onClick={() => setSelectedAmbulanceUnit(amb.unit)}
                        >
                          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                              <Ambulance size={18} strokeWidth={1.75} color="#248A3D" />
                              <div>
                                <div style={{ fontSize: 16, fontWeight: 600 }}>{amb.unit}</div>
                                <div className="cg-subtle tabular" style={{ fontSize: 13 }}>
                                  {amb.area} · {amb.distanceKm} km · {amb.etaMinutes} min
                                </div>
                              </div>
                            </div>

                            {amb.assignable ? (
                              <button
                                type="button"
                                className="cg-btn cg-btn--primary cg-btn--medium"
                                style={{ paddingInline: 14, fontSize: 15 }}
                                disabled={busy || isOffline}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  sendCommand("assign_unit", { unit: amb.unit });
                                }}
                              >
                                Assign
                              </button>
                            ) : (
                              <span className="cg-subtle" style={{ fontSize: 13 }}>
                                Other sector
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  {selectedAmbulanceUnit && selectedAmbulanceUnit !== "AMB-04" && (
                    <div className="cg-subtle" style={{ paddingInline: 16, fontSize: 13 }}>
                      {selectedAmbulanceUnit} is in an adjacent sector.
                      {primaryUnitAvailable
                        ? <> Assign <strong>AMB-04</strong> to dispatch this request.</>
                        : <> Waiting for <strong>AMB-04</strong> to go available on Field.</>}
                    </div>
                  )}
                </div>
              )}

              {/* Step 2: Assigned -> Accepted -> Traveling -> Arrived (driven by Driver / Field) */}
              {op && ["assigned", "accepted", "toPickup", "pickup"].includes(op.step) && (
                <div className="apple-section-group">
                  <div className="apple-section-title">Dispatch workflow (Driver updates)</div>
                  {crewRejected && (
                    <div className="apple-notice-card apple-notice-card--red">
                      <XCircle size={18} strokeWidth={1.75} style={{ flexShrink: 0, marginTop: 1 }} />
                      <span style={{ fontSize: 13 }}>
                        <strong>{data.unit} rejected the assignment on Field.</strong> Reset or reassign when ready.
                      </span>
                    </div>
                  )}
                  <div className="apple-grouped-list">
                    {[
                      { key: "assigned", label: `Ambulance assigned (${data.unit})`, done: true },
                      {
                        key: "accepted",
                        label: "Driver accepted call",
                        done: ["accepted", "toPickup", "pickup"].includes(op.step),
                      },
                      {
                        key: "toPickup",
                        label: "Traveling to emergency location",
                        done: ["toPickup", "pickup"].includes(op.step),
                      },
                      {
                        key: "pickup",
                        label: "Arrived at location",
                        done: op.step === "pickup",
                      },
                      {
                        key: "assess",
                        label: "Patient assessment submitted",
                        done: false,
                      },
                    ].map((item) => (
                      <div
                        key={item.key}
                        className="apple-list-row"
                        style={{ cursor: "default" }}
                      >
                        <span style={{ fontSize: 15, color: item.done ? "#000000" : "rgba(60, 60, 67, 0.6)" }}>
                          {item.label}
                        </span>
                        <span className={`cg-pill ${item.done ? "cg-pill--green" : "cg-pill--neutral"}`}>
                          {item.done ? "Confirmed" : "Waiting"}
                        </span>
                      </div>
                    ))}
                  </div>
                  {hasCrewInvite ? (
                    <div className="apple-notice-card apple-notice-card--blue">
                      <Ambulance size={18} strokeWidth={1.75} style={{ flexShrink: 0, marginTop: 1 }} />
                      <span style={{ fontSize: 13 }}>
                        Live Crew connected on Field — waiting for {data.unit} to complete the next step.
                      </span>
                    </div>
                  ) : (
                    isPresenter && (
                      <button
                        type="button"
                        className="apple-prominent-btn"
                        disabled={busy || isOffline}
                        onClick={() => {
                          if (op.step === "assigned") sendCommand("accept_assignment");
                          else if (op.step === "accepted") sendCommand("navigate_pickup");
                          else if (op.step === "toPickup") sendCommand("arrive_pickup");
                          else if (op.step === "pickup") sendCommand("assess", { needs: ["team", "CT"] });
                        }}
                      >
                        {op.step === "assigned"
                          ? `Simulate ${data.unit}: Accept assignment`
                          : op.step === "accepted"
                            ? `Simulate ${data.unit}: Travel to pickup`
                            : op.step === "toPickup"
                              ? `Simulate ${data.unit}: Arrived at pickup`
                              : `Simulate ${data.unit}: Submit Trauma + CT assessment`}
                      </button>
                    )
                  )}
                </div>
              )}

              {/* Step 3+: Assessment Received -> Driver Selects Optimum Hospital -> Command Verifies & Redirects */}
              {isHospitalPhase && (
                <>
                  {data.stage === "Arrived" && req && (
                    <div className="apple-notice-card apple-notice-card--green" role="status">
                      <CheckCircle2 size={18} strokeWidth={1.75} style={{ flexShrink: 0, marginTop: 1 }} />
                      <div style={{ fontSize: 13 }}>
                        <strong style={{ display: "block", fontSize: 15 }}>
                          {data.unit} has reached {FACILITY_META[req.id].name}
                        </strong>
                        <span className="tabular">
                          Arrived at receiving point ({formatClockIST(data.now)} IST). Handover unlocked on /receive.
                        </span>
                      </div>
                    </div>
                  )}

                  {isPhonePing && op?.driverPing && (
                    <div className="apple-notice-card apple-notice-card--amber" style={{ flexDirection: "column", gap: 8 }}>
                      <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                        <AlertTriangle size={18} strokeWidth={1.75} style={{ flexShrink: 0, marginTop: 2 }} />
                        <div>
                          <strong style={{ fontSize: 15, display: "block" }}>Driver ping · Verification needed</strong>
                          <span style={{ fontSize: 13 }}>{op.driverPing.note}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="apple-small-btn apple-small-btn--primary"
                        style={{ alignSelf: "flex-start", paddingInline: 12, minHeight: 34 }}
                        onClick={() => setPhoneModalId(op.driverPing?.hospitalId ?? req?.id ?? activeRouteId)}
                      >
                        <Phone size={13} strokeWidth={1.75} /> Call Hospital {op.driverPing.hospitalId ?? req?.id ?? activeRouteId}
                      </button>
                    </div>
                  )}

                  {isCurrentHospitalNonViable && req && (
                    <div className="apple-notice-card apple-notice-card--red" style={{ flexDirection: "column", gap: 10 }}>
                      <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                        <XCircle size={18} strokeWidth={1.75} style={{ flexShrink: 0, marginTop: 2 }} />
                        <div>
                          <strong style={{ fontSize: 15, display: "block" }}>
                            Hospital {req.id} resources unavailable
                          </strong>
                          <span style={{ fontSize: 13 }}>
                            {nextBestRow
                              ? `Next best hospital automatically selected: Hospital ${nextBestRow.id} (${nextBestRow.trip?.minutes ?? "--"} min · ${statusMeta(nextBestRow.status).label}).`
                              : "Notify driver that Hospital " + req.id + " is not viable."}
                          </span>
                        </div>
                      </div>
                      {nextBestRow && canSelectHospital && (
                        <button
                          type="button"
                          className="apple-prominent-btn"
                          style={{ minHeight: 44, padding: "10px 16px", fontSize: 15 }}
                          disabled={busy || isOffline}
                          onClick={() =>
                            sendCommand("switch", { id: nextBestRow.id, reason: "Operator direction" })
                          }
                        >
                          Notify {data.unit} &amp; switch to Hospital {nextBestRow.id}
                        </button>
                      )}
                    </div>
                  )}

                  {!isCurrentHospitalNonViable && op?.operatorNotice && !op.operatorNotice.toId && (
                    <div className="apple-notice-card apple-notice-card--blue">
                      <CheckCircle2 size={18} strokeWidth={1.75} style={{ flexShrink: 0, marginTop: 2 }} />
                      <div style={{ fontSize: 13 }}>
                        <strong style={{ display: "block", fontSize: 14 }}>Driver &amp; Command updated</strong>
                        <span>{op.operatorNotice.message}</span>
                      </div>
                    </div>
                  )}

                  <div className="apple-section-group">
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingInline: 16 }}>
                      <span className="apple-section-title" style={{ paddingInline: 0 }}>
                        Patient assessment ({data.unit})
                      </span>
                      <span className="cg-subtle tabular" style={{ fontSize: 12 }}>
                        Rev {data.revision}
                      </span>
                    </div>
                    <div className="apple-grouped-list">
                      {RESOURCE_KEYS.map((key) => {
                        const checked = data.needs.includes(key);
                        return (
                          <button
                            key={key}
                            type="button"
                            className="apple-list-row"
                            aria-pressed={checked}
                            disabled={busy || isOffline || !canEditNeeds}
                            onClick={() => sendCommand("needs", { key })}
                          >
                            <span style={{ display: "inline-flex", alignItems: "center", gap: 12 }}>
                              <span className={`apple-check-circle${checked ? " is-checked" : ""}`} aria-hidden="true">
                                {checked && <Check size={13} strokeWidth={2.5} />}
                              </span>
                              <span style={{ fontSize: 16, fontWeight: 400, color: "#000000" }}>
                                {RESOURCE_LABELS[key]}
                              </span>
                            </span>
                          </button>
                        );
                      })}
                      {(op?.extraNeeds ?? fieldRelay?.extraNeeds ?? [])
                        .filter((extraKey) => !data.needs.includes(extraKey as ResourceKey))
                        .map((extraKey) => (
                        <div key={extraKey} className="apple-list-row" style={{ cursor: "default" }}>
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 12 }}>
                            <span className="apple-check-circle is-checked" aria-hidden="true">
                              <Check size={13} strokeWidth={2.5} />
                            </span>
                            <span style={{ fontSize: 16, fontWeight: 400, color: "#000000" }}>
                              {EXTRA_RESOURCE_LABELS[extraKey] ?? extraKey}
                            </span>
                          </span>
                          <span className="cg-subtle" style={{ fontSize: 12 }}>Crew note</span>
                        </div>
                      ))}
                    </div>
                    {(op?.assessmentNote || fieldRelay?.assessmentNote) && (
                      <div className="apple-grouped-card" style={{ padding: "12px 14px" }}>
                        <div className="cg-subtle" style={{ fontSize: 12, fontWeight: 600 }}>
                          Crew brief (What happened)
                        </div>
                        <div style={{ fontSize: 14, color: "#1D1D1F", marginTop: 2 }}>
                          {op?.assessmentNote || fieldRelay?.assessmentNote}
                        </div>
                      </div>
                    )}
                  </div>

                  {req && !["Arrived", "Receiving issue", "Transfer draft", "Handed over"].includes(data.stage) && (
                    <div
                      className={`status-banner ${
                        req.answer === "Ready" && !req.conflict
                          ? "status-banner--green"
                          : req.answer === "Review required"
                            ? "status-banner--amber"
                            : ["Limited", "Unable"].includes(req.answer) || req.conflict
                              ? "status-banner--red"
                              : "status-banner--blue"
                      }`}
                      style={{ padding: "8px 10px" }}
                    >
                      {req.answer === "Ready" && !req.conflict ? (
                        <CheckCircle2 size={15} strokeWidth={1.75} />
                      ) : req.conflict || ["Limited", "Unable"].includes(req.answer) ? (
                        <AlertTriangle size={15} strokeWidth={1.75} />
                      ) : (
                        <Eye size={15} strokeWidth={1.75} />
                      )}
                      <div style={{ fontSize: 12 }}>
                        <strong>
                          Hospital {req.id} ·{" "}
                          {req.conflict
                            ? "Conflict (unavailable by phone)"
                            : req.answer === "Ready" && req.reply
                              ? `Ready ${formatClockIST(req.reply.start)}–${formatClockIST(req.reply.end)}`
                              : req.answer}
                        </strong>{" "}
                        · {req.seen !== null ? `Seen ${formatClockIST(req.seen)}` : "Not yet seen"}
                      </div>
                    </div>
                  )}

                  {!["Arrived", "Receiving issue", "Transfer draft", "Handed over"].includes(data.stage) && (
                    <div className="apple-section-group">
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingInline: 16 }}>
                      <span className="apple-section-title" style={{ paddingInline: 0 }}>
                        Available hospitals ({data.rows.length})
                      </span>
                      <span className="cg-subtle" style={{ fontSize: 12 }}>
                        {op?.operatorNotice?.toId && req?.id === op.operatorNotice.toId
                          ? `Redirected to ${req.id}`
                          : req
                            ? `Driver picked ${req.id}`
                            : "Driver selects"}
                      </span>
                    </div>
                  <div className="apple-grouped-list">
                    {data.rows.map((row, index) => {
                      const rank = index + 1;
                      const badge = statusMeta(row.status);
                      const BadgeIcon = badge.Icon;
                      const isAlerted = req?.id === row.id;
                      const isFocused = activeRouteId === row.id;

                      return (
                        <div
                          key={row.id}
                          className={`apple-hosp-row${isAlerted ? " is-alerted" : isFocused ? " is-focused" : ""}`}
                          style={{ padding: "10px 14px", gap: 6 }}
                          onClick={() => setFocusedHospital(row.id)}
                        >
                          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                              <span className="cmd-rank-pill" style={{ background: "#1D1D1F", color: "#FFFFFF" }}>
                                {rank}
                              </span>
                              <strong style={{ fontSize: 14 }}>Hospital {row.id}</strong>
                              <span className={`cg-pill cg-pill--${badge.tone}`}>
                                <BadgeIcon size={11} strokeWidth={2} /> {badge.label}
                              </span>
                            </div>
                            <span className="tabular" style={{ fontSize: 13, fontWeight: 600 }}>
                              {row.trip ? `${row.trip.minutes}m` : "--"}
                            </span>
                          </div>

                          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }} onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              className={`apple-small-btn ${
                                isAlerted || op?.driverPing?.hospitalId === row.id ? "apple-small-btn--primary" : ""
                              }`}
                              style={{ flex: 1, fontSize: 14, minHeight: 32 }}
                              disabled={busy || isOffline || !beforeArrival || !!data.transfer}
                              onClick={() => setPhoneModalId(row.id)}
                            >
                              <Phone size={13} strokeWidth={1.75} /> Verify by phone
                            </button>
                            {req && req.id !== row.id && canSelectHospital && (
                              <button
                                type="button"
                                className="apple-small-btn"
                                style={{ fontSize: 14, minHeight: 32 }}
                                disabled={busy || isOffline}
                                onClick={() => setSwitchTarget(row)}
                              >
                                <ArrowRightLeft size={13} strokeWidth={1.75} /> Redirect
                              </button>
                            )}
                            {!req && canSelectHospital && (
                              <button
                                type="button"
                                className="apple-small-btn"
                                style={{ fontSize: 13, minHeight: 32 }}
                                disabled={busy || isOffline}
                                onClick={() => {
                                  if (!data.needs.length || row.status !== "supported") {
                                    setDirectionTarget({ row, kind: "select" });
                                  } else {
                                    sendCommand("select", { id: row.id });
                                  }
                                }}
                              >
                                Direct
                              </button>
                            )}
                            <button
                              type="button"
                              className="apple-small-btn"
                              style={{ background: "transparent", fontSize: 14, minHeight: 32 }}
                              onClick={() => setReasonModalRow(row)}
                            >
                              Evidence
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  </div>
                  )}
                </>
              )}
            </div>

            {/* Ticket & Handover Resolution Summary when Arrived / Handed over / Transfer */}
            {["Arrived", "Receiving issue", "Transfer draft", "Handed over"].includes(data.stage) && (
              <div className="apple-section-group" style={{ paddingTop: 4 }}>
                <div className="apple-section-title">Ticket &amp; handover status</div>
                <div className="apple-grouped-list">
                  <div className="apple-list-row" style={{ cursor: "default" }}>
                    <span style={{ fontSize: 15 }}>Driver handover</span>
                    <span className={`cg-pill ${op?.handoverRecorded || fieldRelay?.handover || data.stage === "Handed over" ? "cg-pill--green" : "cg-pill--blue"}`}>
                      {op?.handoverRecorded?.recipient || fieldRelay?.handover?.recipient || (data.stage === "Handed over" ? "Recorded" : "In progress")}
                    </span>
                  </div>
                  {(op?.handoverRecorded?.note || fieldRelay?.handover?.note) && (
                    <div className="apple-list-row" style={{ cursor: "default", alignItems: "flex-start", flexDirection: "column", gap: 4 }}>
                      <span className="cg-subtle" style={{ fontSize: 12, fontWeight: 600 }}>Crew handover note</span>
                      <span style={{ fontSize: 14 }}>{op?.handoverRecorded?.note || fieldRelay?.handover?.note}</span>
                    </div>
                  )}
                  <div className="apple-list-row" style={{ cursor: "default" }}>
                    <span style={{ fontSize: 15 }}>Hospital intake</span>
                    <span className={`cg-pill ${data.stage === "Handed over" ? "cg-pill--green" : data.stage === "Receiving issue" ? "cg-pill--red" : "cg-pill--amber"}`}>
                      {data.stage === "Handed over"
                        ? `Acknowledged · Hospital ${req?.id ?? ""}`
                        : data.stage === "Receiving issue"
                          ? "Receiving issue flagged"
                          : data.stage === "Transfer draft"
                            ? `Transfer from Hospital ${data.transfer?.origin ?? ""}`
                            : "Awaiting receipt"}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Pinned bottom action inside detail view (connected across Command, Crew & Hospital) */}
            {isHospitalPhase && (
              <div style={{ paddingTop: 4, display: "flex", flexDirection: "column", gap: 8 }}>
                {canDepart && (
                  <button
                    type="button"
                    className="apple-prominent-btn"
                    disabled={busy || isOffline}
                    onClick={() => sendCommand("depart")}
                  >
                    <span>Depart (en route to Hospital {req?.id})</span>
                    <ArrowRight size={17} strokeWidth={1.75} />
                  </button>
                )}
                {canArrive && (
                  <button
                    type="button"
                    className="apple-prominent-btn"
                    disabled={busy || isOffline}
                    onClick={() => sendCommand("arrive")}
                  >
                    <span>Confirm arrival at Hospital {req?.id}</span>
                    <CheckCircle2 size={17} strokeWidth={1.75} />
                  </button>
                )}
                {data.stage === "Arrived" && op && !op.handoverRecorded && !hasCrewInvite && isPresenter && (
                  <button
                    type="button"
                    className="apple-bordered-btn"
                    disabled={busy || isOffline}
                    onClick={() =>
                      sendCommand("record_handover", {
                        details: `Emergency Intake Team · Hospital ${req?.id ?? ""}`,
                      })
                    }
                  >
                    Record crew handover
                  </button>
                )}
                {data.stage === "Arrived" && hasHospitalInvite && (
                  <div className="apple-notice-card apple-notice-card--blue">
                    <Clock size={18} strokeWidth={1.75} style={{ flexShrink: 0, marginTop: 1 }} />
                    <span style={{ fontSize: 13 }}>
                      Waiting for Hospital {req?.id} to click <strong>Confirm handover</strong> or{" "}
                      <strong>Receiving issue</strong> on <code>/receive</code>.
                    </span>
                  </div>
                )}
                {data.stage === "Arrived" && !hasHospitalInvite && isPresenter && (
                  <button
                    type="button"
                    className="apple-prominent-btn"
                    disabled={busy || isOffline}
                    onClick={() => sendCommand("handover")}
                  >
                    Confirm handover (Hospital {req?.id})
                  </button>
                )}
                {data.stage === "Receiving issue" && (
                  <button
                    type="button"
                    className="apple-destructive-btn"
                    disabled={busy || isOffline}
                    onClick={() => sendCommand("transfer")}
                  >
                    <ArrowRightLeft size={17} strokeWidth={1.75} /> Create transfer draft
                  </button>
                )}
                {op && ["Handed over", "Transfer draft"].includes(data.stage) && step !== "closed" && (
                  <button
                    type="button"
                    className="apple-prominent-btn"
                    disabled={busy || isOffline}
                    onClick={() => sendCommand("close_incident")}
                  >
                    Close incident &amp; resolve ticket
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </aside>

      {/* FLOATING CASE ACTIVITY POPOVER */}
      {activityOpen && (
        <aside className="map-activity-popover" aria-label="Case activity timeline">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingInline: 4 }}>
            <strong style={{ fontSize: 17, fontWeight: 600, color: "#1A1A1A" }}>Case activity</strong>
            <button
              type="button"
              className="modal-close"
              onClick={() => setActivityOpen(false)}
              aria-label="Close activity timeline"
            >
              <X size={17} strokeWidth={2} />
            </button>
          </div>
          {data.history.length === 0 ? (
            <div className="apple-grouped-card">
              <p className="cg-subtle" style={{ margin: 0 }}>
                No case events recorded yet. Actions from Command, Crew, and Hospitals appear live here.
              </p>
            </div>
          ) : (
            <div className="apple-grouped-list" style={{ maxHeight: 360, overflowY: "auto", scrollbarWidth: "none" }}>
              {data.history.map((entry, idx) => (
                <div
                  key={`${entry.at}-${idx}-${entry.message}`}
                  className="apple-list-row"
                  style={{ cursor: "default", alignItems: "flex-start", flexDirection: "column", gap: 2 }}
                >
                  <div style={{ display: "flex", width: "100%", justifyContent: "space-between", gap: 8 }}>
                    <span className="timeline-msg" style={{ fontSize: 15 }}>{entry.message}</span>
                    <span className="timeline-time tabular">{formatClockIST(entry.at)}</span>
                  </div>
                  <div className="timeline-actor">{entry.actor}</div>
                </div>
              ))}
            </div>
          )}
        </aside>
      )}

      {/* FLOATING BOTTOM ROUTE SUMMARY + PRESENTER STUDIO BAR */}
      <div className="map-bottom-dock">
        <div className="light-glass-pill tabular">
          <strong>Status:</strong>
          <span>
            {step === "waiting"
              ? "Standby · Ready for incoming 108 call"
              : step === "closed"
                ? `Ticket ${data.ref} resolved · Ready for next emergency`
                : isUnassigned
                  ? `Unassigned request ${data.ref} · ${op?.pickup || PICKUP_LOCATION}`
                  : isHospitalPhase
                    ? data.blocked
                      ? "All simulated corridors closed · Route unknown"
                      : `${activeRouteMeta.name} (${activeRouteKm.toFixed(1)} km · ${
                          activeRouteRow?.trip?.minutes ?? "--"
                        } min · Expected ${formatClockIST(activeRouteRow?.eta)} IST)`
                    : `${data.unit} · ${assignSummary.detailText}`}
          </span>
        </div>

        {isPresenter && (
          <div className="light-glass-pill" style={{ gap: 6, flexWrap: "wrap" }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: "rgba(60, 60, 67, 0.6)", marginRight: 4 }}>
              Studio
            </span>
            <button
              type="button"
              className="apple-small-btn"
              style={{ minHeight: 34, paddingInline: 12, fontSize: 14 }}
              onClick={() => setInvitesOpen(true)}
            >
              <Link2 size={14} strokeWidth={1.75} /> Invites ({snapshot.links.length})
            </button>
            {op && (
              <button
                type="button"
                className={autoDriver && !snapshot.links.some((l) => l.role === "Crew") ? "apple-small-btn apple-small-btn--primary" : "apple-small-btn"}
                style={{ minHeight: 34, paddingInline: 12, fontSize: 13 }}
                onClick={() => setAutoDriver((v) => !v)}
                disabled={snapshot.links.some((l) => l.role === "Crew")}
                title={snapshot.links.some((l) => l.role === "Crew") ? "External Crew invite active" : "Toggle automatic Field driver progression"}
              >
                {snapshot.links.some((l) => l.role === "Crew")
                  ? "Live Crew"
                  : autoDriver
                    ? "Auto-driver: On"
                    : "Auto-driver: Paused"}
              </button>
            )}
            <button
              type="button"
              className={scenarioOpen ? "apple-small-btn apple-small-btn--primary" : "apple-small-btn"}
              style={{ minHeight: 34, paddingInline: 12, fontSize: 14 }}
              onClick={() => setScenarioOpen((v) => !v)}
            >
              <SlidersHorizontal size={14} strokeWidth={1.75} /> Scenario
            </button>
            {scenarioOpen && (
              <>
                <button
                  type="button"
                  className={data.peak ? "apple-small-btn apple-small-btn--primary" : "apple-small-btn"}
                  style={{ minHeight: 34, paddingInline: 10, fontSize: 13 }}
                  aria-pressed={data.peak}
                  disabled={busy || isOffline || !beforeArrival || (!op && data.now > 0)}
                  onClick={() => sendCommand("peak")}
                >
                  Peak
                </button>
                <button
                  type="button"
                  className={data.flood ? "apple-small-btn apple-small-btn--primary" : "apple-small-btn"}
                  style={{ minHeight: 34, paddingInline: 10, fontSize: 13 }}
                  aria-pressed={data.flood}
                  disabled={busy || isOffline || !beforeArrival || (!op && data.now > 0)}
                  onClick={() => sendCommand("flood")}
                >
                  <CloudRain size={13} strokeWidth={1.75} /> Flood
                </button>
                <button
                  type="button"
                  className={data.blocked ? "apple-small-btn apple-small-btn--primary" : "apple-small-btn"}
                  style={{ minHeight: 34, paddingInline: 10, fontSize: 13 }}
                  aria-pressed={data.blocked}
                  disabled={busy || isOffline || !beforeArrival || (!op && data.now > 0)}
                  onClick={() => sendCommand("blocked")}
                >
                  Closed
                </button>
                <button
                  type="button"
                  className="apple-small-btn tabular"
                  style={{ minHeight: 34, paddingInline: 10, fontSize: 13 }}
                  disabled={busy || isOffline || data.now >= 120}
                  onClick={() => sendCommand("tick")}
                >
                  +1m
                </button>
                <button
                  type="button"
                  className="apple-small-btn"
                  style={{ minHeight: 34, paddingInline: 10, fontSize: 13 }}
                  disabled={busy || isOffline}
                  onClick={() => startFreshRun(false)}
                >
                  <Plus size={13} strokeWidth={1.75} /> CG-01 assessed
                </button>
              </>
            )}
            <button
              type="button"
              className="apple-small-btn"
              style={{ minHeight: 34, paddingInline: 12, fontSize: 14 }}
              disabled={busy || isOffline}
              onClick={() => startFreshRun(true)}
            >
              <RotateCcw size={14} strokeWidth={1.75} /> Reset
            </button>
          </div>
        )}
      </div>

      {/* MODALS (Apple Sheets/Alerts 34px radius, 44x44 Close, 48px horizontal alert buttons) */}
      {reasonModalRow && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reason-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setReasonModalRow(null);
          }}
        >
          <div className="modal-sheet" style={{ background: "rgba(242, 242, 247, 0.96)" }}>
            <div className="modal-header">
              <div>
                <h2 id="reason-modal-title">Hospital {reasonModalRow.id} · Evidence</h2>
                <p className="cg-subtle" style={{ margin: "2px 0 0", fontSize: 13 }}>
                  {reasonModalRow.reasons.join(" · ")}
                </p>
              </div>
              <button
                type="button"
                className="modal-close"
                onClick={() => setReasonModalRow(null)}
                aria-label="Close evidence sheet"
              >
                <X size={17} strokeWidth={2} />
              </button>
            </div>
            <div className="apple-grouped-list">
              {RESOURCE_KEYS.map((k) => {
                const rep = data.reports[reasonModalRow.id]?.[k] ?? { value: true, at: -2, source: "seed" };
                const age = data.now - rep.at;
                const stale = age >= 15 || age < 0;
                return (
                  <div key={k} className="apple-list-row" style={{ cursor: "default" }}>
                    <strong style={{ fontSize: 16 }}>{RESOURCE_LABELS[k]}</strong>
                    <span
                      className="tabular"
                      style={{ color: stale ? "#B86E00" : rep.value ? "#248A3D" : "#D70015", fontSize: 14, fontWeight: 500 }}
                    >
                      {rep.value ? "Available" : "Unavailable"} · {formatEvidenceAge(data.now, rep.at)} ({rep.source})
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="apple-alert-actions">
              <button
                type="button"
                className="apple-alert-btn apple-alert-btn--cancel"
                onClick={() => {
                  const id = reasonModalRow.id;
                  setReasonModalRow(null);
                  setPhoneModalId(id);
                }}
              >
                <Phone size={16} strokeWidth={1.75} /> Verify by phone
              </button>
              <button type="button" className="apple-alert-btn apple-alert-btn--primary" onClick={() => setReasonModalRow(null)}>
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {phoneModalId && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="phone-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !busy) setPhoneModalId(null);
          }}
        >
          <div className="modal-sheet" style={{ background: "rgba(242, 242, 247, 0.96)" }}>
            <div className="modal-header">
              <div>
                <h2 id="phone-modal-title">Verify Hospital {phoneModalId} by phone</h2>
                <p className="cg-subtle" style={{ margin: "2px 0 0", fontSize: 13 }}>
                  Log telephone capability check without sharing patient details.
                </p>
              </div>
              <button
                type="button"
                className="modal-close"
                onClick={() => setPhoneModalId(null)}
                aria-label="Close phone verification"
              >
                <X size={17} strokeWidth={2} />
              </button>
            </div>
            <div className="apple-grouped-list">
              {RESOURCE_KEYS.map((k) => {
                const rep = data.reports[phoneModalId]?.[k] ?? { value: true, at: -2, source: "seed" };
                return (
                  <div
                    key={k}
                    className="apple-list-row"
                    style={{ cursor: "default", flexWrap: "wrap", minHeight: 68 }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 16 }}>{RESOURCE_LABELS[k]}</div>
                      <div className="cg-subtle tabular" style={{ fontSize: 13 }}>
                        Current: {rep.value ? "Available" : "Unavailable"} · {formatEvidenceAge(data.now, rep.at)} (
                        {rep.source})
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: 6 }}>
                      <button
                        type="button"
                        className={rep.value ? "apple-small-btn apple-small-btn--success" : "apple-small-btn"}
                        disabled={busy || isOffline}
                        onClick={() => sendCommand("phone", { id: phoneModalId, key: k, value: true })}
                      >
                        Available
                      </button>
                      <button
                        type="button"
                        className={!rep.value ? "apple-small-btn apple-small-btn--danger-active" : "apple-small-btn apple-small-btn--danger"}
                        disabled={busy || isOffline}
                        onClick={() => sendCommand("phone", { id: phoneModalId, key: k, value: false })}
                      >
                        Unavailable
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="apple-alert-actions">
              <button type="button" className="apple-alert-btn apple-alert-btn--primary" onClick={() => setPhoneModalId(null)}>
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {switchTarget && req && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="switch-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !busy) setSwitchTarget(null);
          }}
        >
          <div className="modal-sheet" style={{ background: "rgba(242, 242, 247, 0.96)" }}>
            <div className="modal-header">
              <div>
                <h2 id="switch-modal-title">Approve destination switch</h2>
                <p className="cg-subtle" style={{ margin: "2px 0 0", fontSize: 13 }}>
                  Requires explicit human decision with reason: Operator direction.
                </p>
              </div>
              <button
                type="button"
                className="modal-close"
                onClick={() => setSwitchTarget(null)}
                aria-label="Cancel switch"
              >
                <X size={17} strokeWidth={2} />
              </button>
            </div>
            <div className="apple-grouped-list">
              <div className="apple-list-row" style={{ cursor: "default" }}>
                <span style={{ fontSize: 15, fontWeight: 500 }}>Previous destination</span>
                <span className="cg-subtle tabular" style={{ fontSize: 15 }}>
                  Hospital {req.id} · {formatClockIST(req.eta)} IST
                </span>
              </div>
              <div className="apple-list-row" style={{ cursor: "default" }}>
                <span style={{ fontSize: 15, fontWeight: 500 }}>Proposed destination</span>
                <strong className="tabular" style={{ fontSize: 15 }}>
                  Hospital {switchTarget.id} · {formatClockIST(switchTarget.eta)} IST
                </strong>
              </div>
            </div>
            <div className="apple-alert-actions">
              <button
                type="button"
                className="apple-alert-btn apple-alert-btn--cancel"
                onClick={() => setSwitchTarget(null)}
                disabled={busy}
              >
                Keep Hospital {req.id}
              </button>
              <button
                type="button"
                className="apple-alert-btn apple-alert-btn--primary"
                disabled={busy || isOffline}
                onClick={async () => {
                  const target = switchTarget;
                  setSwitchTarget(null);
                  await sendCommand("switch", { id: target.id, reason: "Operator direction" });
                }}
              >
                Approve switch
              </button>
            </div>
          </div>
        </div>
      )}

      {directionTarget && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="direction-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !busy) setDirectionTarget(null);
          }}
        >
          <div className="modal-sheet modal-sheet--alert">
            <div className="modal-header">
              <div>
                <h2 id="direction-modal-title">Confirm Operator direction</h2>
                <p className="cg-subtle" style={{ margin: "6px 0 0", fontSize: 15, lineHeight: "20px" }}>
                  Hospital {directionTarget.row.id} is marked{" "}
                  <strong>{statusMeta(directionTarget.row.status).label}</strong> (
                  {directionTarget.row.reasons.join(", ")}).
                </p>
              </div>
              <button
                type="button"
                className="modal-close"
                onClick={() => setDirectionTarget(null)}
                aria-label="Cancel selection"
              >
                <X size={17} strokeWidth={2} />
              </button>
            </div>
            <div className="apple-alert-actions">
              <button
                type="button"
                className="apple-alert-btn apple-alert-btn--cancel"
                onClick={() => setDirectionTarget(null)}
                disabled={busy}
              >
                Cancel
              </button>
              <button
                type="button"
                className="apple-alert-btn apple-alert-btn--primary"
                disabled={busy || isOffline}
                onClick={async () => {
                  const current = directionTarget;
                  setDirectionTarget(null);
                  await sendCommand(current.kind, {
                    id: current.row.id,
                    reason: "Operator direction",
                  });
                }}
              >
                Send alert
              </button>
            </div>
          </div>
        </div>
      )}

      {isPresenter && (
        <StudioInvitesModal
          open={invitesOpen}
          onClose={() => setInvitesOpen(false)}
          links={snapshot.links}
          onInvite={async (digest, role, facility) => {
            await inviteGrant({ secret, digest, role, facility });
          }}
          onRevoke={async (id) => {
            await revokeGrant({ secret, id: id as Id<"grants"> });
          }}
        />
      )}
    </div>
  );
}
