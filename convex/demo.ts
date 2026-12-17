import {
  mutation,
  query,
  internalMutation,
  type QueryCtx,
  type MutationCtx,
} from "./_generated/server";
import { internal } from "./_generated/api";
import { v, ConvexError } from "convex/values";
import { initial, project, ids } from "./domain.js";
import { operate, operationalInitial } from "./lifecycle.js";
const secret = v.string(),
  digest = v.string();
const deny = (code = "DENIED"): never => {
  throw new ConvexError(code);
};
async function auth(ctx: QueryCtx, key: string) {
  if (!/^[a-f0-9]{64}$/.test(key)) return deny();
  const hash = Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key)),
    ),
    (n) => n.toString(16).padStart(2, "0"),
  ).join("");
  const g = await ctx.db
    .query("grants")
    .withIndex("digest", (q) => q.eq("digest", hash))
    .unique();
  if (!g || g.revoked) return deny();
  const run = await ctx.db.get(g.run);
  if (!run || run.closed || Date.now() >= g.expires) return deny("EXPIRED");
  return { g, run };
}
async function grant(
  ctx: MutationCtx,
  run: any,
  digest: string,
  role: string,
  facility: string,
  expires: number,
) {
  if (
    !/^[a-f0-9]{64}$/.test(digest) ||
    (await ctx.db
      .query("grants")
      .withIndex("digest", (q) => q.eq("digest", digest))
      .first())
  )
    return deny();
  const id = await ctx.db.insert("grants", {
    run,
    digest,
    role,
    facility,
    expires,
    revoked: false,
  });
  await ctx.scheduler.runAt(expires, internal.demo.expire, { id });
  return id;
}
export const expire = internalMutation({
  args: { id: v.id("grants") },
  handler: async (ctx, { id }) => {
    if (await ctx.db.get(id)) await ctx.db.patch(id, { revoked: true });
  },
});
export const purge = internalMutation({
  args: { run: v.id("runs") },
  handler: async (ctx, { run }) => {
    if (!(await ctx.db.get(run))) return;
    for (const g of await ctx.db
      .query("grants")
      .withIndex("run", (q) => q.eq("run", run))
      .collect())
      await ctx.db.delete(g._id);
    for (const r of await ctx.db
      .query("receipts")
      .withIndex("command", (q) => q.eq("run", run))
      .collect())
      await ctx.db.delete(r._id);
    await ctx.db.delete(run);
  },
});
export const createRun = mutation({
  args: {
    digest,
    scenario: v.optional(v.union(v.literal("flood"), v.literal("peak"))),
    operational: v.optional(v.boolean()),
  },
  handler: async (ctx, { digest, scenario, operational }) => {
    if ((await ctx.db.query("runs").take(100)).length >= 100)
      return deny("LIMIT");
    const expires = Date.now() + 7200000;
    const run = await ctx.db.insert("runs", {
      state: operational
        ? operationalInitial(scenario === "peak")
        : { ...initial(), peak: scenario === "peak" },
      version: 0,
      expires,
      closed: false,
    });
    await grant(ctx, run, digest, "Presenter", "", expires);
    await ctx.scheduler.runAt(expires, internal.demo.purge, { run });
  },
});
export const invite = mutation({
  args: { secret, digest, role: v.string(), facility: v.string() },
  handler: async (ctx, a) => {
    const { g, run } = await auth(ctx, a.secret);
    if (
      g.role !== "Presenter" ||
      !["Hospital", "Crew", "Dispatch", "Family"].includes(a.role) ||
      !ids.includes(a.facility)
    )
      return deny();
    if (
      (
        await ctx.db
          .query("grants")
          .withIndex("run", (q) => q.eq("run", g.run))
          .take(12)
      ).length >= 12
    )
      return deny("LIMIT");
    return grant(
      ctx,
      g.run,
      a.digest,
      a.role,
      a.facility,
      a.role === "Family"
        ? Math.min(run.expires, Date.now() + 1800000)
        : run.expires,
    );
  },
});
export const revoke = mutation({
  args: { secret, id: v.id("grants") },
  handler: async (ctx, a) => {
    const { g } = await auth(ctx, a.secret),
      other = await ctx.db.get(a.id);
    if (
      g.role !== "Presenter" ||
      other?.run !== g.run ||
      other.role === "Presenter"
    )
      return deny();
    await ctx.db.patch(a.id, { revoked: true });
  },
});
export const closeRun = mutation({
  args: { secret },
  handler: async (ctx, a) => {
    const { g } = await auth(ctx, a.secret);
    if (g.role !== "Presenter") return deny();
    await ctx.db.patch(g.run, { closed: true });
    await ctx.scheduler.runAfter(0, internal.demo.purge, { run: g.run });
  },
});
export const snapshot = query({
  args: { secret },
  handler: async (ctx, a) => {
    try {
      const { g, run } = await auth(ctx, a.secret);
      const links =
        g.role === "Presenter"
          ? (
              await ctx.db
                .query("grants")
                .withIndex("run", (q) => q.eq("run", g.run))
                .collect()
            )
              .filter((x) => !x.revoked && x.role !== "Presenter")
              .map((x) => ({ id: x._id, role: x.role, facility: x.facility }))
          : [];
      return {
        role: g.role,
        facility: g.facility,
        expires: g.expires,
        links,
        version: run.version,
        issued: Date.now(),
        ...(g.role === "Family"
          ? { publicUpdatedAt: run.publicUpdatedAt ?? run._creationTime }
          : {}),
        data: project(run.state, g.role, g.facility),
      };
    } catch {
      return null;
    }
  },
});
const str = v.optional(v.string());
export const command = mutation({
  args: {
    secret,
    version: v.number(),
    commandId: v.string(),
    issued: v.number(),
    kind: v.string(),
    id: str,
    key: str,
    value: v.optional(v.union(v.boolean(), v.string())),
    reason: str,
    uid: str,
    eta: v.optional(v.union(v.null(), v.number())),
    revision: v.optional(v.number()),
    pickup: str,
    details: str,
    unit: str,
    needs: v.optional(
      v.array(
        v.union(
          v.literal("CT"),
          v.literal("team"),
          v.literal("ICU"),
          v.literal("ventilator"),
          v.literal("blood"),
        ),
      ),
    ),
  },
  handler: async (ctx, a) => {
    const { g, run } = await auth(ctx, a.secret);
    const prior = await ctx.db
      .query("receipts")
      .withIndex("command", (q) =>
        q.eq("run", g.run).eq("actor", g._id).eq("command", a.commandId),
      )
      .unique();
    if (prior) return prior.version;
    if (
      run.version !== a.version ||
      a.issued > Date.now() ||
      Date.now() - a.issued > 300000
    )
      return deny("STALE");
    if (run.version >= 120 || a.commandId.length > 64 || !a.commandId)
      return deny("LIMIT");
    const common = ["needs", "depart", "select", "depart_alert", "arrive"];
    const allowed: Record<string, string[]> = {
      Crew: [
        ...common,
        "accept_assignment",
        "reject_assignment",
        "navigate_pickup",
        "arrive_pickup",
        "assess",
        "ping_dispatch",
        "record_handover",
      ],
      Dispatch: [
        ...common,
        "create_incident",
        "assign_unit",
        "provisional",
        "close_incident",
        "next_emergency",
        "phone",
        "switch",
        "transfer",
      ],
      Hospital: ["report", "seen", "reply", "issue", "handover"],
    };
    if (g.role !== "Presenter" && !allowed[g.role]?.includes(a.kind))
      return deny();
    if (
      g.role === "Hospital" &&
      (a.kind === "report" ? a.id : run.state.request?.id) !== g.facility
    )
      return deny();
    if (
      a.reason &&
      !["Operator direction", "Staffing", "Equipment", "Capacity"].includes(
        a.reason,
      )
    )
      return deny();
    const before = project(run.state, "Family", "");
    try {
      operate(run.state, a, g.role);
    } catch {
      return deny("BAD_TRANSITION");
    }
    const version = run.version + 1;
    const after = project(run.state, "Family", "");
    const publicChanged =
      before.destination !== after.destination ||
      before.eta !== after.eta ||
      before.stage !== after.stage;
    await ctx.db.patch(g.run, {
      state: run.state,
      version,
      ...(publicChanged ? { publicUpdatedAt: Date.now() } : {}),
    });
    await ctx.db.insert("receipts", {
      run: g.run,
      actor: g._id,
      command: a.commandId,
      version,
    });
    return version;
  },
});
