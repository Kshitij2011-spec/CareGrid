const sessionKey = "caregrid.Crew.session";
const validSecret = /^[a-f0-9]{64}$/;

/** @param {Storage} storage @param {string | null} invitation */
export function fieldEntry(storage, invitation) {
  const secret = invitation ?? storage.getItem(sessionKey);
  if (secret === null) return { status: "unauthenticated" };
  if (!validSecret.test(secret)) return { status: "invalid-invitation" };
  return {
    status: invitation === null ? "initializing" : "authenticating",
    secret,
  };
}

/**
 * @template {{role: string, expires: number}} T
 * @param {Storage} storage
 * @param {string} secret Credential for the current subscription.
 * @param {T | null | undefined} snapshot
 * @param {boolean} restored
 * @param {number} [now]
 */
export function resolveFieldEntry(storage, secret, snapshot, restored, now = Date.now()) {
  if (snapshot === undefined) return { status: restored ? "initializing" : "authenticating" };
  const rejection = snapshot === null
    ? "access-unavailable"
    : snapshot.role !== "Crew"
      ? "incorrect-role"
      : snapshot.expires <= now
        ? "expired-session"
        : null;
  if (rejection) {
    if (storage.getItem(sessionKey) === secret) storage.removeItem(sessionKey);
    return { status: rejection };
  }
  storage.setItem(sessionKey, secret);
  return { status: restored ? "session-restored" : "authenticated", snapshot };
}

/** @param {Storage} storage */
export function clearFieldEntry(storage) {
  storage.removeItem(sessionKey);
  return { status: "unauthenticated" };
}
