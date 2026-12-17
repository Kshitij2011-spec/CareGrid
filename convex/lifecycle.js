import { ids, initial, resources, transition } from "./domain.js";

export const pickupLocation = "Kurla pickup · Mumbai";
export const exampleReport =
  "Road incident. Caller reports one person needs assessment.";
export const operationalCommands = [
  "create_incident",
  "assign_unit",
  "accept_assignment",
  "reject_assignment",
  "navigate_pickup",
  "arrive_pickup",
  "assess",
  "ping_dispatch",
  "record_handover",
  "provisional",
  "depart_alert",
  "close_incident",
  "next_emergency",
];

const FOLLOWUP_SCENARIOS = [
  "Caller reports sudden chest discomfort near Kurla junction; urgent evaluation requested.",
  "Workplace fall at Kalina commercial complex; conscious person needing trauma check.",
  "Residential medical emergency near Bandra Kurla perimeter; rapid assessment requested.",
];

export function operationalInitial(peak = false) {
  return {
    ...initial(),
    needs: [],
    revision: 0,
    peak,
    operation: { step: "waiting", pickup: "", details: "" },
  };
}

function requireTransition(ok) {
  if (!ok) throw new Error("BAD_TRANSITION");
}

export function operate(state, action, actor) {
  const op = state.operation;
  if (!op) {
    requireTransition(!operationalCommands.includes(action.kind));
    return transition(state, action, actor);
  }

  const { kind, id } = action;
  const phase = op.step;
  if (phase === "closed") {
    // Resource reports and incoming next emergencies are permitted between incidents.
    requireTransition(kind === "report" || kind === "next_emergency");
  }
  function advance(next, message) {
    op.step = next;
    state.history.unshift({ at: state.now, message, actor });
    state.history.length = Math.min(40, state.history.length);
  }

  switch (kind) {
    case "create_incident": {
      const details = action.details?.trim();
      requireTransition(
        phase === "waiting" &&
          action.pickup === pickupLocation &&
          details &&
          details.length <= 240,
      );
      op.pickup = action.pickup;
      op.details = details;
      return advance("reported", "Emergency recorded");
    }
    case "assign_unit":
      requireTransition(phase === "reported" && action.unit === state.unit);
      delete op.driverPing;
      return advance("assigned", state.unit + " assigned");
    case "accept_assignment":
      requireTransition(phase === "assigned");
      delete op.driverPing;
      return advance("accepted", "Crew accepted assignment");
    case "reject_assignment":
      requireTransition(phase === "assigned");
      op.driverPing = {
        at: state.now,
        hospitalId: null,
        note: "CREW_STATUS:REJECTED",
      };
      return advance("reported", state.unit + " rejected assignment");
    case "navigate_pickup":
      requireTransition(phase === "accepted");
      return advance("toPickup", "Travel to pickup started");
    case "arrive_pickup":
      requireTransition(phase === "toPickup");
      return advance("pickup", "Arrived at pickup");
    case "assess": {
      requireTransition(
        phase === "pickup" &&
          state.stage === "Assigned" &&
          Array.isArray(action.needs) &&
          action.needs.every((key) => resources.includes(key)) &&
          new Set(action.needs).size === action.needs.length,
      );
      state.needs = [...action.needs];
      state.revision++;
      const assessmentNote = action.details?.trim();
      if (assessmentNote && assessmentNote.length <= 500) {
        op.assessmentNote = assessmentNote;
      } else {
        delete op.assessmentNote;
      }
      const extraRaw =
        typeof action.value === "string"
          ? action.value
              .split(",")
              .map((x) => x.trim())
              .filter((x) => ["ICU", "ventilator", "blood"].includes(x))
          : [];
      if (extraRaw.length > 0) {
        op.extraNeeds = Array.from(new Set(extraRaw));
      } else {
        delete op.extraNeeds;
      }
      return advance(
        "assessed",
        state.needs.length
          ? "Crew requirements recorded"
          : "Requirements pending",
      );
    }
    case "provisional":
      requireTransition(
        !["waiting", "closed"].includes(phase) &&
          ["Assigned", "En route"].includes(state.stage) &&
          !state.request &&
          (id === undefined || ids.includes(id)),
      );
      if (id === undefined) delete op.provisional;
      else op.provisional = id;
      return advance(
        phase,
        id
          ? "Provisional destination · Hospital " + id
          : "Provisional destination cleared",
      );
    case "ping_dispatch": {
      const isCrewStatus = action.details?.trim().startsWith("CREW_STATUS:");
      requireTransition(phase !== "closed" && (phase !== "waiting" || isCrewStatus));
      const targetId = id && ids.includes(id) ? id : state.request?.id ?? null;
      const note =
        action.details?.trim() ||
        (targetId
          ? `Driver requested phone verification for Hospital ${targetId}`
          : "Driver requested verification with Command Center");
      op.driverPing = { at: state.now, hospitalId: targetId, note };
      return advance(phase, note);
    }
    case "record_handover": {
      requireTransition(state.stage === "Arrived" && !op.handoverRecorded);
      const recipient =
        action.details?.trim() ||
        `Emergency Intake Team · Hospital ${state.request?.id ?? ""}`;
      const handoverNote =
        typeof action.value === "string" ? action.value.trim().slice(0, 500) : "";
      op.handoverRecorded = {
        at: state.now,
        recipient,
        ...(handoverNote ? { note: handoverNote } : {}),
      };
      return advance(phase, `Handover recorded · ${recipient}`);
    }
    case "close_incident": {
      requireTransition(
        state.stage === "Handed over" || state.stage === "Transfer draft",
      );
      const archived = {
        ref: state.ref,
        pickup: op.pickup || pickupLocation,
        unit: state.unit,
        hospitalId: state.request?.id ?? state.transfer?.origin ?? undefined,
        recipient: op.handoverRecorded?.recipient,
        outcome:
          state.stage === "Transfer draft" ? "Transfer draft" : "Handed over",
        closedAt: state.now,
      };
      state.completedCases = [
        archived,
        ...(Array.isArray(state.completedCases)
          ? state.completedCases.filter((c) => c.ref !== state.ref)
          : []),
      ].slice(0, 20);
      return advance("closed", `Incident ${state.ref} closed`);
    }
    case "next_emergency": {
      requireTransition(phase === "closed" || phase === "waiting");
      const fresh = initial();
      const match = /^CG-(\d+)$/.exec(state.ref || "CG-01");
      const nextNum = match ? Number(match[1]) + 1 : 2;
      const nextRef = `CG-${String(nextNum).padStart(2, "0")}`;
      const details =
        action.details?.trim() ||
        FOLLOWUP_SCENARIOS[(nextNum - 2) % FOLLOWUP_SCENARIOS.length];
      for (const idKey of ids) {
        for (const rKey of resources) {
          fresh.reports[idKey][rKey].at =
            state.now + fresh.reports[idKey][rKey].at;
        }
      }
      state.ref = nextRef;
      state.needs = [];
      state.revision = 1;
      state.reports = fresh.reports;
      state.peak = false;
      state.flood = false;
      state.blocked = false;
      state.stage = "Assigned";
      state.request = null;
      state.cancelled = {};
      state.transfer = null;
      delete op.provisional;
      delete op.hospitalStart;
      delete op.driverPing;
      delete op.operatorNotice;
      delete op.assessmentNote;
      delete op.extraNeeds;
      delete op.handoverRecorded;
      op.pickup = action.pickup || pickupLocation;
      op.details = details;
      return advance("reported", `New emergency recorded · ${nextRef}`);
    }
    case "select":
    case "depart_alert":
      requireTransition(
        (phase === "assessed" || phase === "pickup") &&
          !state.request &&
          (kind !== "depart_alert" || state.stage === "Assigned"),
      );
      op.hospitalStart ??= state.now;
      transition(state, { ...action, kind: "select" }, actor);
      delete op.provisional;
      if (kind === "depart_alert")
        transition(state, { ...action, kind: "depart" }, actor);
      return;
    case "depart":
      requireTransition(phase === "pickup" || phase === "assessed");
      // Use actual departure for ETA calculations if the case was pre-alerted earlier.
      op.hospitalStart = state.now;
      return transition(state, action, actor);
    case "needs":
      requireTransition(phase === "assessed");
      break;
    case "switch": {
      requireTransition(phase === "assessed" || phase === "pickup");
      const prevId = state.request?.id ?? null;
      transition(state, action, actor);
      delete op.driverPing;
      op.operatorNotice = {
        at: state.now,
        fromId: prevId,
        toId: id,
        message: prevId
          ? `Hospital ${prevId} unavailable — AMB-04 notified and redirected to Hospital ${id}`
          : `AMB-04 notified — Destination updated to Hospital ${id}`,
      };
      return;
    }
    case "phone": {
      transition(state, action, actor);
      if (state.request?.id === id) {
        if (action.value === false && state.needs.includes(action.key)) {
          delete op.driverPing;
          const resLabel = action.key === "CT" ? "CT imaging" : "trauma team";
          op.operatorNotice = {
            at: state.now,
            fromId: id,
            toId: null,
            message: `Verified by phone: Hospital ${id} lacks ${resLabel} — notify ${state.unit} to redirect`,
          };
        } else if (action.value === true) {
          const allSupported = state.needs.every((k) => {
            const rep = state.reports[id]?.[k];
            if (!rep) return false;
            const age = state.now - rep.at;
            return rep.value && age >= 0 && age < 15;
          });
          if (allSupported) {
            state.request.conflict = false;
            delete op.driverPing;
            op.operatorNotice = {
              at: state.now,
              fromId: id,
              toId: id,
              message: `Verified by phone: Hospital ${id} resources confirmed available — ${state.unit} cleared to proceed`,
            };
          }
        }
      }
      return;
    }
    case "report":
      if (state.stage === "Handed over" || state.transfer) {
        // Completed transport stays immutable while facility officers can still publish evidence.
        requireTransition(
          ids.includes(id) &&
            resources.includes(action.key) &&
            typeof action.value === "boolean",
        );
        state.reports[id][action.key] = {
          value: action.value,
          at: state.now,
          source: kind,
        };
        return advance(phase, id + " · resource report updated");
      }
      break;
  }
  return transition(state, action, actor);
}
