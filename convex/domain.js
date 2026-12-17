import seed from "../docs/caregrid/scenario.json" with { type: "json" };
import { compare, updateReply } from "../docs/caregrid/rules.mjs";
export const clock = (m) =>
  m == null
    ? "Unknown"
    : [14 + Math.floor(m / 60), ((m % 60) + 60) % 60]
        .map((n) => String(n).padStart(2, "0"))
        .join(":");
export const ids = ["A", "B", "C"],
  resources = ["team", "CT", "ICU", "ventilator", "blood"];
export function initial() {
  const reports = {};
  for (const id of ids) {
    const f = seed.facilities[id];
    reports[id] = Object.fromEntries(
      resources.map((k) => [
        k,
        { value: f[k] ?? true, at: -f.age, source: "seed" },
      ]),
    );
  }
  return {
    unit: seed.unit,
    ref: seed.case,
    needs: seed.needs,
    revision: 1,
    reports,
    now: 0,
    peak: false,
    flood: false,
    blocked: false,
    stage: "Assigned",
    request: null,
    history: [],
    cancelled: {},
    transfer: null,
  };
}
export function options(s) {
  const facilities = {};
  for (const id of ids) {
    const f = (facilities[id] = { age: 0 });
    for (const k of s.needs) {
      const r = s.reports[id]?.[k];
      if (!r) {
        f[k] = null;
        continue;
      }
      const age = s.now - r.at;
      f[k] = age >= 0 && age < 15 ? r.value : null;
    }
  }
  const rows = compare(
    { ...seed, needs: s.needs, facilities },
    {
      peak: s.peak,
      closed: s.blocked ? Object.keys(seed.segments) : s.flood ? ["low"] : [],
    },
  );
  for (const row of rows) {
    row.eta = row.trip
      ? row.trip.minutes +
        (s.operation?.hospitalStart ?? (s.operation ? s.now : 0))
      : null;
    if (
      s.request?.id === row.id &&
      (["Limited", "Unable"].includes(s.request.answer) || s.request.conflict)
    ) {
      row.status = "review";
      row.reasons = [
        s.request.conflict ? "Conflicting resource report" : s.request.answer,
      ];
    }
  }
  return rows.sort(
    (a, b) =>
      ["supported", "verify", "review", "mismatch", "pending"].indexOf(
        a.status,
      ) -
      ["supported", "verify", "review", "mismatch", "pending"].indexOf(
        b.status,
      ),
  );
}
function check(ok) {
  if (!ok) throw Error("BAD_TRANSITION");
}
export function transition(s, a, actor) {
  const { kind, id, key, value, reason } = a,
    r = s.request;
  const arrived = s.stage === "Arrived";
  const beforeArrival = [
    "Assigned",
    "Destination selected",
    "En route",
  ].includes(s.stage);
  const log = (message) => {
    s.history.unshift({ at: s.now, message, actor });
    s.history.length = Math.min(40, s.history.length);
  };
  check(!s.transfer && s.stage !== "Handed over");
  switch (kind) {
    case "needs":
      check(beforeArrival && resources.includes(key));
      s.needs = s.needs.includes(key)
        ? s.needs.filter((x) => x !== key)
        : [...s.needs, key];
      s.revision++;
      log("Requirements changed · " + (s.needs.join(" + ") || "pending"));
      break;
    case "phone":
    case "report":
      check(
        ids.includes(id) &&
          resources.includes(key) &&
          typeof value === "boolean",
      );
      s.reports[id][key] = { value, at: s.now, source: kind };
      log(
        id +
          " · " +
          key +
          " " +
          (value ? "available" : "unavailable") +
          " via " +
          kind,
      );
      if (r?.id === id && !value && s.needs.includes(key)) r.conflict = true;
      break;
    case "select":
    case "switch":
      check(
        beforeArrival &&
          ids.includes(id) &&
          id !== r?.id &&
          (kind === "switch") === !!r,
      );
      if (
        r ||
        !s.needs.length ||
        options(s).find((x) => x.id === id).status !== "supported"
      )
        check(reason === "Operator direction");
      if (r) {
        s.cancelled[r.id] = s.now;
        log(r.id + " request cancelled");
      }
      delete s.cancelled[id];
      s.request = {
        id,
        uid: a.commandId,
        seen: null,
        at: s.now,
        answer: "Pending",
        reply: null,
        reason: "",
        conflict: false,
      };
      if (s.stage !== "En route") s.stage = "Destination selected";
      log(id + " alerted" + (reason ? " · " + reason : ""));
      break;
    case "depart":
      check(["Assigned", "Destination selected"].includes(s.stage));
      s.stage = "En route";
      log("Departed");
      break;
    case "arrive":
      check(r && s.stage === "En route");
      s.stage = "Arrived";
      log("Arrived at " + r.id);
      break;
    case "issue":
      check(arrived);
      s.stage = "Receiving issue";
      log("Unable to receive on arrival");
      break;
    case "transfer":
      check(s.stage === "Receiving issue");
      s.transfer = {
        ref: s.ref,
        id: a.commandId,
        origin: r.id,
        needs: s.needs,
        destination: null,
      };
      s.stage = "Transfer draft";
      log("Linked transfer initiated");
      break;
    case "handover":
      check(arrived);
      s.stage = "Handed over";
      log("Handover confirmed");
      break;
    case "seen":
      check(r && r.seen === null && beforeArrival);
      r.seen = s.now;
      log(r.id + " saw alert");
      break;
    case "reply": {
      check(
        r &&
          beforeArrival &&
          a.uid === r.uid &&
          a.eta === r.eta &&
          a.revision === s.revision,
      );
      check(
        ["Ready", "Limited", "Unable", "Cannot confirm yet"].includes(value),
      );
      if (["Limited", "Unable"].includes(value))
        check(["Staffing", "Equipment", "Capacity"].includes(reason));
      if (value === "Ready")
        check(
          s.needs.length &&
            r.eta !== null &&
            s.now <= r.eta + 5 &&
            s.needs.every((k) => {
              const x = s.reports[r.id][k];
              return x.value || s.now - x.at >= 15;
            }),
        );
      r.conflict = false;
      r.answer = value;
      r.reason = reason || "";
      r.responded = s.now;
      r.reply =
        value === "Ready"
          ? {
              state: "ready",
              requestId: r.uid,
              revision: s.revision,
              start: r.eta - 5,
              end: r.eta + 5,
              actor,
              at: s.now,
            }
          : null;
      log(
        r.id +
          " · " +
          value +
          " " +
          (r.reply
            ? clock(r.reply.start) + "–" + clock(r.reply.end)
            : r.reason),
      );
      break;
    }
    case "peak":
    case "flood":
    case "blocked":
      check(beforeArrival && (s.operation || s.now === 0));
      s[kind] = !s[kind];
      log(kind + (s[kind] ? " on" : " off"));
      break;
    case "tick":
      check(s.now < 120);
      s.now++;
      break;
    default:
      check(false);
  }
  const q = s.request;
  if (!q) return;
  if (
    [
      "needs",
      "select",
      "switch",
      "reply",
      "arrive",
      "issue",
      "handover",
    ].includes(kind) ||
    (kind === "report" && id === q.id)
  )
    q.change = s.history[0].message;
  const eta = options(s).find((x) => x.id === q.id).eta;
  if (q.eta !== eta) {
    if (
      q.notified === undefined ||
      eta === null ||
      q.notified === null ||
      Math.abs(q.notified - eta) >= 2
    ) {
      log(q.id + " · ETA " + clock(eta));
      q.change = s.history[0].message;
      q.notified = eta;
    }
    q.eta = eta;
  }
  if (q.reply && !["Handed over", "Transfer draft"].includes(s.stage)) {
    const result = updateReply(q.reply, {
      requestId: q.uid,
      revision: s.revision,
      conflict: q.conflict,
      eta,
      now: s.now,
    });
    if (result.emitRecheck) {
      q.reply = result.reply;
      q.answer = "Review required";
      q.notified = eta;
      log(
        q.id +
          " · Recheck requested · previous ETA " +
          clock(q.reply.start + 5) +
          " → " +
          clock(eta),
      );
    }
  }
}
export function project(s, role, id) {
  const r = s.request;
  if (role === "Family")
    return {
      stage: s.stage,
      destination:
        s.transfer || s.stage === "Receiving issue" ? null : (r?.id ?? null),
      eta: [
        "Arrived",
        "Handed over",
        "Receiving issue",
        "Transfer draft",
      ].includes(s.stage)
        ? null
        : (r?.eta ?? null),
      now: s.now,
    };
  if (role === "Hospital") {
    const own = r?.id === id;
    return {
      id,
      ...(s.operation ? { operational: true } : {}),
      reports: s.reports[id],
      cancelled: s.cancelled[id] ?? null,
      now: s.now,
      ...(own
        ? {
            request: r,
            needs: s.needs,
            revision: s.revision,
            stage: s.stage,
            unit: s.unit,
            ref: s.ref,
            ...(s.operation?.details ? { incidentDetails: s.operation.details } : {}),
            ...(s.operation?.assessmentNote ? { assessmentNote: s.operation.assessmentNote } : {}),
            ...(s.operation?.extraNeeds?.length ? { extraNeeds: s.operation.extraNeeds } : {}),
            ...(s.operation?.handoverRecorded ? { handoverRecorded: s.operation.handoverRecorded } : {}),
          }
        : {}),
    };
  }
  if (role === "Crew" && s.operation?.step === "reported") {
    return {
      ...s,
      operation: {
        step: "waiting",
        pickup: "",
        details: "",
        ...(s.operation.driverPing?.note?.startsWith("CREW_STATUS:")
          ? { driverPing: s.operation.driverPing }
          : {}),
      },
      history: [],
      rows: [],
    };
  }
  return { ...s, rows: options(s) };
}
