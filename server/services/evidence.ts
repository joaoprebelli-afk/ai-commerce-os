// Epistemic evidence levels applied to every intelligence record.
// The system must never present an AI inference as a fact: each signal
// carries one of these levels plus its source.
export const evidenceLevels = [
  "FACT",       // observed / measured / verifiable
  "SUPPORTED",  // hypothesis with consistent evidence, not yet universal fact
  "INFERENCE",  // reasonable conclusion derived from facts
  "ASSUMPTION", // hypothesis we chose to test
  "UNKNOWN"     // explicitly not known yet
] as const;

export type EvidenceLevel = (typeof evidenceLevels)[number];

export function isEvidenceLevel(value: unknown): value is EvidenceLevel {
  return typeof value === "string" && (evidenceLevels as readonly string[]).includes(value);
}

// Suggested product-intelligence signal types (free text is still allowed).
export const productSignalTypes = [
  // market / product signals
  "demand",
  "competition",
  "trend",
  "margin",
  "price_signal",
  "visual_demonstrability",
  "compliance_risk",
  "seasonality",
  // buyer signals (granular buyer-intelligence attributes)
  "buyer_who",
  "buyer_problem",
  "buyer_pain",
  "buyer_desire",
  "buyer_job",
  "buyer_fear",
  "buyer_objection",
  "buyer_trigger",
  "buyer_proof",
  "buyer_price_sensitivity",
  "buyer_urgency",
  "buyer_motivation",
  "buyer_identity"
] as const;
