// Controlled vocabulary of persuasion mechanisms.
// Some mechanisms make a factual claim and may only be used when real
// evidence supports them (requires_evidence). The system distinguishes
// "a possible psychological mechanism" from "proof that it works here":
// the latter only comes from experiments / learnings, never from a label.
export const persuasionMechanisms = [
  { name: "CURIOSITY", requires_evidence: false },
  { name: "DEMONSTRATION", requires_evidence: false },
  { name: "CONVENIENCE", requires_evidence: false },
  { name: "IDENTITY", requires_evidence: false },
  { name: "EMOTION", requires_evidence: false },
  { name: "NOVELTY", requires_evidence: false },
  { name: "GIFTING", requires_evidence: false },
  { name: "ENTERTAINMENT", requires_evidence: false },
  { name: "LOSS_AVERSION", requires_evidence: false },
  { name: "SOCIAL_PROOF", requires_evidence: true },
  { name: "SCARCITY", requires_evidence: true },
  { name: "PRICE_ANCHORING", requires_evidence: true },
  { name: "TRANSFORMATION", requires_evidence: true },
  { name: "AUTHORITY", requires_evidence: true }
] as const;

export type PersuasionMechanism = (typeof persuasionMechanisms)[number]["name"];

export const persuasionMechanismNames = persuasionMechanisms.map((m) => m.name) as PersuasionMechanism[];

// A hypothesis/angle may combine 1-2 mechanisms, stored as a "+"-joined string
// (e.g. "IDENTITY+ENTERTAINMENT"). Splits and validates each token.
export function parseMechanisms(value: string): string[] {
  return value
    .split("+")
    .map((token) => token.trim().toUpperCase())
    .filter(Boolean);
}

export function isValidMechanismList(value: string): boolean {
  const tokens = parseMechanisms(value);
  if (tokens.length === 0) return false;
  const valid = new Set<string>(persuasionMechanismNames);
  return tokens.every((token) => valid.has(token));
}

export function mechanismsRequiringEvidence(value: string): string[] {
  const needs = new Set(persuasionMechanisms.filter((m) => m.requires_evidence).map((m) => m.name as string));
  return parseMechanisms(value).filter((token) => needs.has(token));
}
