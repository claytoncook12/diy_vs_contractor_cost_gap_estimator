import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";

const applicationTables = {
  estimates: defineTable({
    taskDescription: v.string(),
    skillLevel: v.union(v.literal("Beginner"), v.literal("Intermediate"), v.literal("Expert")),
    materialCost: v.number(),
    diyEstimate: v.object({
      totalCost: v.number(),
      timeHours: v.number(),
      redoRisk: v.number(), // percentage
      additionalCosts: v.array(v.string()),
    }),
    contractorEstimate: v.object({
      totalCost: v.number(),
      timeHours: v.number(),
      warranty: v.string(),
      professionalBenefits: v.array(v.string()),
    }),
    recommendation: v.object({
      choice: v.union(v.literal("DIY"), v.literal("Contractor")),
      reasoning: v.string(),
      confidenceLevel: v.string(),
    }),
    userId: v.optional(v.id("users")),
  }).index("by_user", ["userId"]),
};

export default defineSchema({
  ...authTables,
  ...applicationTables,
});
