import { ids, initial, resources, transition } from "./domain.js";

export const pickupLocation = "Kurla pickup · Mumbai";
export const exampleReport =
  "Road incident. Caller reports one person needs assessment.";
export const operationalCommands = [
  "create_incident",
  "assign_unit",
  "accept_assignment",
  "navigate_pickup",
  "arrive_pickup",
  "assess",
  "provisional",
  "depart_alert",
  "close_incident",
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
    // Resource reports belong to the facility, including between incidents.
    requireTransition(kind === "report");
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
      return advance("assigned", state.unit + " assigned");
    case "accept_assignment":
      requireTransition(phase === "assigned");
      return advance("accepted", "Crew accepted assignment");
    case "navigate_pickup":
      requireTransition(phase === "accepted");
      return advance("toPickup", "Travel to pickup started");
    case "arrive_pickup":
      requireTransition(phase === "toPickup");
      return advance("pickup", "Arrived at pickup");
    case "assess":
      requireTransition(
        phase === "pickup" &&
          state.stage === "Assigned" &&
          Array.isArray(action.needs) &&
          action.needs.every((key) => resources.includes(key)) &&
          new Set(action.needs).size === action.needs.length,
      );
      state.needs = [...action.needs];
      state.revision++;
      return advance(
        "assessed",
        state.needs.length
          ? "Crew requirements recorded"
          : "Requirements pending",
      );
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
    case "close_incident":
      requireTransition(state.stage === "Handed over");
      return advance("closed", "Incident closed");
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
    case "switch":
      requireTransition(phase === "assessed" || phase === "pickup");
      break;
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
