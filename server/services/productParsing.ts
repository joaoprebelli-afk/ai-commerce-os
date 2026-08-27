export function parseMoney(input: unknown): number | undefined {
  if (input == null || input === "") return undefined;
  const normalized = normalizeNumericString(String(input));
  const value = Number(normalized);
  return Number.isFinite(value) ? value : undefined;
}

export function parsePercent(input: unknown): number | undefined {
  if (input == null || input === "") return undefined;
  const cleaned = String(input).replace("%", "").trim();
  return parseMoney(cleaned);
}

export function parseInteger(input: unknown): number | undefined {
  if (input == null || input === "") return undefined;
  const cleaned = String(input).replace(/[^\d-]/g, "");
  if (!cleaned) return undefined;
  const value = Number(cleaned);
  return Number.isInteger(value) ? value : undefined;
}

export function normalizeOptionalNumber(value: number | undefined): string {
  return value == null ? "" : String(value);
}

function normalizeNumericString(input: string): string {
  const stripped = input.replace(/[^\d,.-]/g, "").trim();
  const lastComma = stripped.lastIndexOf(",");
  const lastDot = stripped.lastIndexOf(".");

  if (lastComma > lastDot) {
    return stripped.replace(/\./g, "").replace(",", ".");
  }

  if (lastDot > lastComma) {
    const parts = stripped.split(".");
    if (parts.length > 2) {
      const decimal = parts.pop();
      return `${parts.join("")}.${decimal}`;
    }
    return stripped.replace(/,/g, "");
  }

  return stripped.replace(/,/g, ".");
}
