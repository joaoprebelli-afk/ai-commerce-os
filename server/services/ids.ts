export function nextStableId(existingIds: string[], prefix: string): string {
  const max = existingIds.reduce((current, id) => {
    const match = id.match(new RegExp(`^${prefix}(\\d+)$`, "i"));
    if (!match) return current;
    return Math.max(current, Number(match[1]));
  }, 0);

  return `${prefix}${String(max + 1).padStart(3, "0")}`;
}
