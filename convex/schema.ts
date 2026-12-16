import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
export default defineSchema({
  runs: defineTable({
    state: v.any(),
    version: v.number(),
    expires: v.number(),
    closed: v.boolean(),
    publicUpdatedAt: v.optional(v.number()),
  }),
  grants: defineTable({
    digest: v.string(),
    run: v.id("runs"),
    role: v.string(),
    facility: v.string(),
    expires: v.number(),
    revoked: v.boolean(),
  })
    .index("digest", ["digest"])
    .index("run", ["run"]),
  receipts: defineTable({
    run: v.id("runs"),
    actor: v.id("grants"),
    command: v.string(),
    version: v.number(),
  }).index("command", ["run", "actor", "command"]),
});
