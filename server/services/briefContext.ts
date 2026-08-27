import type { CsvRecord } from "../repositories/csvRepository.js";

// Compiles the full strategic context an angle needs so the Creative Strategist
// (the LLM / Claude Code operator) can produce a Creative Pack. Pure function:
// it only reads what already exists and NEVER invents evidence. History that is
// absent stays absent (mode = "explore") instead of being faked.
export interface BriefContext {
  product: {
    product_id: string;
    name: string;
    niche: string;
    category: string;
    price: string;
    commission_rate: string;
    rating: string;
  };
  signals: CsvRecord[];
  buyerHypothesis: CsvRecord | null;
  angle: CsvRecord;
  history: {
    hasHistory: boolean;
    learnings: CsvRecord[];
    note: string;
  };
  mode: "explore" | "mixed";
  evidenceReminder: string;
}

export function buildBriefContext(
  product: CsvRecord,
  signals: CsvRecord[],
  hypothesis: CsvRecord | null,
  angle: CsvRecord,
  learnings: CsvRecord[]
): BriefContext {
  const hasHistory = learnings.length > 0;
  return {
    product: {
      product_id: product.product_id || "",
      name: product.name || "",
      niche: product.niche || "",
      category: product.category || "",
      price: product.price || "",
      commission_rate: product.commission_rate || "",
      rating: product.rating || ""
    },
    signals,
    buyerHypothesis: hypothesis,
    angle,
    history: {
      hasHistory,
      learnings,
      note: hasHistory ? "Use learnings to inform the pack" : "No experiments or learnings yet"
    },
    mode: hasHistory ? "mixed" : "explore",
    evidenceReminder:
      "Every factual claim in the hook/script must trace to a FACT or SUPPORTED signal. Mechanisms that require evidence (SOCIAL_PROOF, SCARCITY, PRICE_ANCHORING, TRANSFORMATION, AUTHORITY) may only make a claim when such evidence exists. The strategy is a hypothesis until an experiment promotes it."
  };
}
