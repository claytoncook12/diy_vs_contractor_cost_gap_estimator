import { v } from "convex/values";
import { action, internalMutation, query } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";
import OpenAI from "openai";
import { internal } from "./_generated/api";

const openai = new OpenAI({
  baseURL: process.env.CONVEX_OPENAI_BASE_URL,
  apiKey: process.env.CONVEX_OPENAI_API_KEY,
});

export const generateEstimate = action({
  args: {
    taskDescription: v.string(),
    skillLevel: v.union(v.literal("Beginner"), v.literal("Intermediate"), v.literal("Expert")),
    materialCost: v.number(),
  },
  handler: async (ctx, args) => {
    const prompt = `
You are a home improvement cost estimation expert. Analyze the following project and provide a detailed comparison between DIY and contractor approaches.

Project Details:
- Task: ${args.taskDescription}
- Homeowner Skill Level: ${args.skillLevel}
- Estimated Material Cost: $${args.materialCost}

Please provide a JSON response with the following structure:
{
  "diyEstimate": {
    "totalCost": number (including materials, tools, potential mistakes),
    "timeHours": number (realistic time including learning curve),
    "redoRisk": number (percentage chance of needing to redo),
    "additionalCosts": ["list of potential additional costs"]
  },
  "contractorEstimate": {
    "totalCost": number (typical contractor pricing),
    "timeHours": number (professional completion time),
    "warranty": "warranty description",
    "professionalBenefits": ["list of professional advantages"]
  },
  "recommendation": {
    "choice": "DIY" or "Contractor",
    "reasoning": "clear explanation of recommendation",
    "confidenceLevel": "High/Medium/Low"
  }
}

Consider factors like:
- Skill level impact on time and quality
- Tool requirements and costs
- Permit requirements
- Safety considerations
- Long-term value and warranty
- Potential for costly mistakes

Be realistic and helpful in your assessment.`;

    try {
      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.3,
      });

      const content = response.choices[0].message.content;
      if (!content) {
        throw new Error("No response from AI");
      }

      console.log("Raw AI response:", content);
      
      // Clean the response by removing markdown code blocks if present
      let cleanedContent = content.trim();
      if (cleanedContent.startsWith('```json')) {
        cleanedContent = cleanedContent.replace(/^```json\s*/, '').replace(/\s*```$/, '');
      } else if (cleanedContent.startsWith('```')) {
        cleanedContent = cleanedContent.replace(/^```\s*/, '').replace(/\s*```$/, '');
      }
      
      const analysis = JSON.parse(cleanedContent);
      
      // Save the estimate to the database
      const userId = await getAuthUserId(ctx);
      await ctx.runMutation(internal.estimates.saveEstimate, {
        taskDescription: args.taskDescription,
        skillLevel: args.skillLevel,
        materialCost: args.materialCost,
        diyEstimate: analysis.diyEstimate,
        contractorEstimate: analysis.contractorEstimate,
        recommendation: analysis.recommendation,
        userId: userId || undefined,
      });

      return analysis;
    } catch (error) {
      console.error("Error in generateEstimate:", error);
      throw new Error(`Failed to generate estimate: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  },
});

export const saveEstimate = internalMutation({
  args: {
    taskDescription: v.string(),
    skillLevel: v.union(v.literal("Beginner"), v.literal("Intermediate"), v.literal("Expert")),
    materialCost: v.number(),
    diyEstimate: v.object({
      totalCost: v.number(),
      timeHours: v.number(),
      redoRisk: v.number(),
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
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("estimates", args);
  },
});

export const getUserEstimates = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return [];
    }
    
    return await ctx.db
      .query("estimates")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .take(10);
  },
});
