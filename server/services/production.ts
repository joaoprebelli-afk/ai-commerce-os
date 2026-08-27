// Production workflow — kept strictly separate from strategy.
// strategy_status answers "is this worth it?" (decision); production_status
// answers "where is it in the making-of pipeline?". They move independently.
export const strategyStatuses = ["DRAFT", "APPROVED", "TESTING", "WINNER", "LOSER", "ITERATE"] as const;
export const productionStatuses = ["BRIEF", "IMAGE", "ANIMATION", "EDIT", "READY_TO_POST", "PUBLISHED", "BLOCKED"] as const;
export const creativeOwners = ["JOAO", "PIETRA"] as const;

export type ProductionStatus = (typeof productionStatuses)[number];

export interface NextAction {
  tool: string;
  action: string;
}

// Derives WHAT to do next from the production stage. WHO comes from the
// creative's owner field; this only answers WHAT + which tool.
const NEXT_ACTION: Record<ProductionStatus, NextAction> = {
  BRIEF: { tool: "", action: "Start production: generate the base image" },
  IMAGE: { tool: "Nano Banana", action: "Generate image using Nano Banana (image_prompt)" },
  ANIMATION: { tool: "Higgsfield", action: "Animate image using Higgsfield (animation_prompt)" },
  EDIT: { tool: "CapCut", action: "Finish CapCut edit (hook in first 0-3s + on-screen text)" },
  READY_TO_POST: { tool: "", action: "Publish to platform" },
  PUBLISHED: { tool: "", action: "Published — track performance" },
  BLOCKED: { tool: "", action: "Resolve blocker (see production_notes)" }
};

export function nextActionFor(productionStatus: string): NextAction {
  const key = (productionStatus || "BRIEF").toUpperCase();
  return NEXT_ACTION[key as ProductionStatus] ?? { tool: "", action: "Review this creative" };
}
