import type { CsvRecord } from "../repositories/csvRepository.js";

// Explainable angle ranking. NOT a magic score: we expose the factors that
// drive the order, derived only from real data. Unknown factors stay UNKNOWN
// (they are excluded from the sort signal) instead of faking precision.
export type FactorLevel = "HIGH" | "MEDIUM" | "LOW" | "UNKNOWN";

export interface AngleFactor {
  level: FactorLevel;
  reason: string;
}

export interface RankedAngle {
  angle_id: string;
  factors: {
    relevanceToBuyer: AngleFactor;
    evidenceStrength: AngleFactor;
    testability: AngleFactor;
    novelty: AngleFactor;
    historicalPerformance: AngleFactor;
  };
  signal: number; // derived only from KNOWN factors; a sort hint, not a verdict
}

const EVIDENCE_SCORE: Record<string, number> = { FACT: 3, SUPPORTED: 2.5, INFERENCE: 2, ASSUMPTION: 1, UNKNOWN: 0 };
const EASY_MECHANISMS = ["DEMONSTRATION", "ENTERTAINMENT", "CURIOSITY"];

function levelFromScore(score: number): FactorLevel {
  if (score >= 2.5) return "HIGH";
  if (score >= 1.5) return "MEDIUM";
  return "LOW";
}

function mechanismList(value: string): string[] {
  return (value || "").toUpperCase().split("+").map((token) => token.trim()).filter(Boolean);
}

export function rankAngles(angles: CsvRecord[], hypotheses: CsvRecord[], learnings: CsvRecord[]): RankedAngle[] {
  const hypothesisById = new Map(hypotheses.map((h) => [h.buyer_hypothesis_id, h]));
  const mechanismCounts = new Map<string, number>();
  for (const angle of angles) {
    const key = (angle.mechanism || "").toUpperCase();
    mechanismCounts.set(key, (mechanismCounts.get(key) ?? 0) + 1);
  }
  const hasHistory = learnings.length > 0;

  const ranked = angles.map((angle) => {
    const angleEvidence = (angle.evidence_level || "UNKNOWN").toUpperCase();
    const angleScore = EVIDENCE_SCORE[angleEvidence] ?? 0;

    const hypothesis = hypothesisById.get(angle.buyer_hypothesis_id);
    const hypothesisEvidence = (hypothesis?.evidence_level || "UNKNOWN").toUpperCase();
    const relevanceScore = EVIDENCE_SCORE[hypothesisEvidence] ?? 0;

    const mechanisms = mechanismList(angle.mechanism);
    const easy = mechanisms.some((m) => EASY_MECHANISMS.includes(m));
    const unique = (mechanismCounts.get((angle.mechanism || "").toUpperCase()) ?? 0) <= 1;

    const relevanceToBuyer: AngleFactor = {
      level: levelFromScore(relevanceScore),
      reason: `Buyer hypothesis with ${hypothesisEvidence} evidence`
    };
    const evidenceStrength: AngleFactor = {
      level: levelFromScore(angleScore),
      reason: `Angle marked ${angleEvidence}`
    };
    const testability: AngleFactor = {
      level: easy ? "HIGH" : "MEDIUM",
      reason: easy ? "Fast to produce and measure" : "Standard production effort"
    };
    const novelty: AngleFactor = {
      level: unique ? "HIGH" : "LOW",
      reason: unique ? "Unique mechanism combination for this product" : "Mechanism repeated across angles"
    };
    const historicalPerformance: AngleFactor = hasHistory
      ? { level: "MEDIUM", reason: "Learnings exist; review manually" }
      : { level: "UNKNOWN", reason: "No experiments or learnings yet" };

    // Sort signal uses ONLY known factors. Historical performance stays out
    // until real data exists, so we never invent a number.
    const signal = relevanceScore + angleScore + (easy ? 3 : 2) + (unique ? 3 : 1);

    return {
      angle_id: angle.angle_id,
      factors: { relevanceToBuyer, evidenceStrength, testability, novelty, historicalPerformance },
      signal
    };
  });

  return ranked.sort((a, b) => b.signal - a.signal);
}
