import test from "node:test";
import assert from "node:assert/strict";
import { initial, options, transition, project } from "../convex/domain.js";
function setup() {
  const s = initial();
  const act = (kind, p = {}) =>
    transition(s, { kind, commandId: "id", ...p }, "Presenter");
  act("select", { id: "B" });
  const ready = () =>
    act("reply", {
      value: "Ready",
      uid: "id",
      eta: s.request.eta,
      revision: s.revision,
    });
  ready();
  return { act, s, ready };
}
test("sticky review and explicit restoration", () => {
  const { act, s, ready } = setup();
  act("peak");
  assert.equal(s.request.answer, "Ready");
  act("flood");
  act("flood");
  assert.equal(s.request.answer, "Review required");
  assert.equal(
    s.history.filter((x) => x.message.includes("Recheck")).length,
    1,
  );
  ready();
  assert.equal(s.request.answer, "Ready");
});
test("phone evidence is per resource", () => {
  const { act, s } = setup();
  act("phone", { id: "C", key: "CT", value: true });
  assert.equal(options(s).find((x) => x.id === "C").status, "verify");
  act("phone", { id: "C", key: "team", value: true });
  assert.equal(options(s)[0].id, "C");
  assert.equal(s.request.id, "B");
});
test("conflict and change of needs", () => {
  const { act, s, ready } = setup();
  act("report", { id: "B", key: "CT", value: false });
  assert.equal(s.request.answer, "Review required");
  assert.throws(ready);
  act("needs", { key: "CT" });
  ready();
  act("needs", { key: "CT" });
  assert.equal(s.request.answer, "Review required");
});
test("switch and linked transfer", () => {
  const { act, s } = setup();
  act("switch", { id: "C", reason: "Operator direction" });
  assert.equal(project(s, "Hospital", "B").request, undefined);
  act("depart");
  act("arrive");
  act("issue");
  act("transfer");
  assert.equal(s.transfer.destination, null);
  assert.throws(() => act("tick"));
});
test("report timestamps before 14:00", async () => {
  const { clock } = await import("../convex/domain.js");
  assert.equal(clock(-2), "13:58");
  assert.equal(clock(-23), "13:37");
});
test("ready expires only after the inclusive end despite stale general reports", () => {
  const { s, act } = setup();
  for (let i = 0; i < 15; i++) act("tick");
  assert.equal(s.request.answer, "Ready");
  assert.equal(options(s).find((x) => x.id === "B").status, "verify");
  act("tick");
  assert.equal(s.request.answer, "Review required");
});
test("unknown route triggers review and pending assessment never ranks", () => {
  const { s, act } = setup();
  act("blocked");
  assert.equal(s.request.eta, null);
  assert.equal(s.request.answer, "Review required");
  act("needs", { key: "team" });
  act("needs", { key: "CT" });
  assert.ok(options(s).every((x) => x.status === "pending"));
});
test("departure without selection survives a provisional choice", () => {
  const s = initial();
  for (const key of ["team", "CT"])
    transition(s, { kind: "needs", key }, "Crew");
  transition(s, { kind: "depart" }, "Crew");
  transition(
    s,
    { kind: "select", id: "A", commandId: "new", reason: "Operator direction" },
    "Dispatch",
  );
  assert.equal(s.stage, "En route");
  assert.throws(() =>
    transition(
      s,
      { kind: "reply", value: "Ready", uid: "new", revision: 3, eta: 6 },
      "Hospital",
    ),
  );
});

test("receiving issue blocks pre-arrival actions and preserves the transfer", () => {
  const { s, act } = setup();
  act("depart");
  act("arrive");
  act("issue");
  for (const [kind, payload] of [
    ["switch", { id: "C", reason: "Operator direction" }],
    ["needs", { key: "CT" }],
    ["reply", { value: "Ready", uid: "id", eta: 10, revision: 1 }],
    ["seen"],
    ["flood"],
  ]) {
    assert.throws(() => act(kind, payload), /BAD_TRANSITION/);
    assert.equal(s.stage, "Receiving issue");
    assert.equal(s.request.id, "B");
  }
  act("transfer");
  assert.equal(s.stage, "Transfer draft");
  assert.equal(s.transfer.origin, "B");
});

test("operational emergency starts unassessed and separates pickup, pre-alert and travel", async () => {
  const { operate, operationalInitial, pickupLocation, exampleReport } =
    await import("../convex/lifecycle.js");
  const s = operationalInitial();
  const act = (kind, args = {}, role = "Crew") =>
    operate(s, { kind, commandId: kind, ...args }, role);
  assert.equal(s.operation.step, "waiting");
  assert.deepEqual(s.needs, []);
  assert.throws(() => act("depart"), /BAD_TRANSITION/);
  act(
    "create_incident",
    { pickup: pickupLocation, details: exampleReport },
    "Dispatch",
  );
  assert.equal(project(s, "Crew", "").operation.step, "waiting");
  assert.equal(project(s, "Crew", "").operation.details, "");
  act("assign_unit", { unit: "AMB-04" }, "Dispatch");
  act("accept_assignment");
  act("navigate_pickup");
  act("arrive_pickup");
  act("assess", { needs: ["team", "CT"] });
  act("provisional", { id: "C" }, "Dispatch");
  assert.equal(project(s, "Family", "").destination, null);
  assert.equal(project(s, "Hospital", "C").request, undefined);
  act("select", { id: "B" });
  assert.equal(s.stage, "Destination selected");
  assert.equal(s.request.answer, "Pending");
  assert.equal(project(s, "Hospital", "B").request.id, "B");
  act("depart");
  assert.equal(s.stage, "En route");
  act(
    "reply",
    { uid: "select", revision: 1, eta: 10, value: "Ready" },
    "Hospital",
  );
  act("flood", {}, "Presenter");
  assert.equal(s.request.eta, 19);
  assert.equal(s.request.answer, "Review required");
  act("arrive");
  assert.throws(() => act("close_incident", {}, "Dispatch"), /BAD_TRANSITION/);
  act("handover", {}, "Hospital");
  act("close_incident", {}, "Dispatch");
  assert.equal(s.operation.step, "closed");
  act("report", { id: "B", key: "CT", value: false }, "Hospital");
  assert.equal(s.reports.B.CT.value, false);
});

test("operational combined departure and alert retains the no-destination fallback", async () => {
  const { operate, operationalInitial, pickupLocation, exampleReport } =
    await import("../convex/lifecycle.js");
  const s = operationalInitial();
  const act = (kind, args = {}) =>
    operate(s, { kind, commandId: kind, ...args }, "Presenter");
  act("create_incident", { pickup: pickupLocation, details: exampleReport });
  act("assign_unit", { unit: "AMB-04" });
  act("accept_assignment");
  act("navigate_pickup");
  act("arrive_pickup");
  const fallback = structuredClone(s);
  operate(fallback, { kind: "depart", commandId: "urgent" }, "Crew");
  assert.equal(fallback.stage, "En route");
  assert.equal(fallback.request, null);
  act("assess", { needs: ["team", "CT"] });
  act("tick");
  act("depart_alert", { id: "B" });
  assert.equal(s.stage, "En route");
  assert.equal(s.request.id, "B");
  assert.equal(s.request.eta, 11);
  assert.throws(() => act("depart_alert", { id: "C" }), /BAD_TRANSITION/);
});
