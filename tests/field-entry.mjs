import assert from "node:assert/strict";
import test from "node:test";
import { clearFieldEntry, fieldEntry, resolveFieldEntry } from "../field/entry.mjs";

test("Field validates the invitation projection before remembering access", () => {
  const data = new Map();
  const storage = {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: key => data.delete(key),
  };
  const secret = "a".repeat(64);
  assert.equal(fieldEntry(storage, null).status, "unauthenticated");
  assert.equal(fieldEntry(storage, "wrong").status, "invalid-invitation");
  assert.equal(fieldEntry(storage, secret).status, "authenticating");
  assert.equal(resolveFieldEntry(storage, secret, { role: "Family", expires: 200 }, false, 100).status, "incorrect-role");
  assert.equal(data.size, 0);

  const active = { role: "Crew", expires: 200, data: { operation: { step: "assigned" } } };
  assert.equal(resolveFieldEntry(storage, secret, active, false, 100).status, "authenticated");
  assert.equal(fieldEntry(storage, null).secret, secret);
  assert.equal(resolveFieldEntry(storage, secret, active, true, 100).snapshot, active);
  assert.equal(resolveFieldEntry(storage, secret, null, true, 100).status, "access-unavailable");
  assert.equal(data.size, 0);
  assert.equal(resolveFieldEntry(storage, secret, active, true, 200).status, "expired-session");
  resolveFieldEntry(storage, secret, active, false, 100);
  clearFieldEntry(storage);
  assert.equal(fieldEntry(storage, null).status, "unauthenticated");
});
