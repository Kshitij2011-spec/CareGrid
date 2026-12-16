import { ConvexHttpClient } from "convex/browser";
import { randomBytes, createHash } from "node:crypto";
import assert from "node:assert/strict";
const c = new ConvexHttpClient("http://127.0.0.1:3210");
const key = () => randomBytes(32).toString("hex"),
  hash = (x) => createHash("sha256").update(x).digest("hex");
const secret = key(),
  hospital = key(),
  family = key();
const m = (name, args) => c.mutation("demo:" + name, args);
const snap = (k = secret) => c.query("demo:snapshot", { secret: k });
await m("createRun", { digest: hash(secret) });
try {
  await m("invite", {
    secret,
    role: "Hospital",
    facility: "B",
    digest: hash(hospital),
  });
  const id = await m("invite", {
    secret,
    role: "Family",
    facility: "B",
    digest: hash(family),
  });
  assert.equal(await snap(hash(secret)), null);

  assert.equal((await snap(hospital)).data.needs, undefined);
  const cmd = async (kind, k = secret, extra = {}) => {
    const { version, issued } = await snap(k);
    return { kind, secret: k, issued, version, commandId: key(), ...extra };
  };
  await assert.rejects(
    m("command", { ...(await cmd("depart")), issued: Date.now() - 301000 }),
  );
  const select = await cmd("select", secret, { id: "B" });
  assert.equal(await m("command", select), 1);
  assert.equal(await m("command", select), 1);
  await assert.rejects(m("command", await cmd("depart", family)));
  await m("command", await cmd("seen", hospital));
  const answer = await cmd("reply", hospital, {
    value: "Ready",
    eta: 10,
    uid: select.commandId,
    revision: 1,
  });
  await m("command", answer);
  await m("command", await cmd("flood"));
  assert.equal((await snap(hospital)).data.request.answer, "Review required");
  assert.deepEqual(Object.keys((await snap(family)).data).sort(), [
    "destination",
    "eta",
    "now",
    "stage",
  ]);
  const familyUpdate = (await snap(family)).publicUpdatedAt;
  await m("command", await cmd("tick"));
  assert.equal((await snap(family)).publicUpdatedAt, familyUpdate);
  await m("revoke", { secret, id });
  assert.equal(await snap(family), null);
  const race = await Promise.allSettled([
    m(
      "command",
      await cmd("switch", secret, { id: "C", reason: "Operator direction" }),
    ),
    m(
      "command",
      await cmd("reply", hospital, {
        value: "Ready",
        eta: 19,
        uid: select.commandId,
        revision: 1,
      }),
    ),
  ]);
  assert.equal(race.filter((r) => r.status === "fulfilled").length, 1);
  await m("command", await cmd("depart"));
  await m("command", await cmd("arrive"));
  await m("command", await cmd("issue"));
  const receivingIssue = await snap();
  await assert.rejects(
    m(
      "command",
      await cmd("switch", secret, {
        id: receivingIssue.data.request.id === "B" ? "C" : "B",
        reason: "Operator direction",
      }),
    ),
    /BAD_TRANSITION/,
  );
  assert.equal((await snap()).version, receivingIssue.version);
  await m("command", await cmd("transfer"));
  assert.equal((await snap()).data.stage, "Transfer draft");
} finally {
  await m("closeRun", { secret });
}
assert.equal(await snap(hospital), null);
console.log("Local Convex integration passed");

const studio = key();
const crew = key();
await m("createRun", { digest: hash(studio), operational: true });
try {
  const grant = await m("invite", {
    secret: studio, digest: hash(crew), role: "Crew", facility: "A",
  });
  async function act(secret, kind, fields = {}) {
    const current = await snap(secret);
    return m("command", {
      secret, kind, version: current.version, issued: current.issued,
      commandId: key(), ...fields,
    });
  }
  assert.equal((await snap(crew)).role, "Crew");
  await act(studio, "create_incident", {
    pickup: "Kurla pickup · Mumbai", details: "Fictional incident",
  });
  assert.equal((await snap(crew)).data.operation.details, "");
  await act(studio, "assign_unit", { unit: (await snap(studio)).data.unit });
  await act(crew, "accept_assignment");
  assert.equal((await snap(crew)).data.operation.step, "accepted");
  await assert.rejects(act(crew, "accept_assignment"), /BAD_TRANSITION/);
  await m("revoke", { secret: studio, id: grant });
  assert.equal(await snap(crew), null);
  assert.equal((await snap(studio)).data.operation.step, "accepted");
} finally {
  await m("closeRun", { secret: studio });
}
console.log("Field Crew access and assignment integration passed");
