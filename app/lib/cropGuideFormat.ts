export function cropGuideJsonToText(value: unknown, depth = 0): string {
  if (depth > 8) return '';
  if (typeof value === 'string') {
    let candidate = value;

    for (let attempt = 0; attempt < 8; attempt += 1) {
      let parsed: unknown;
      try {
        parsed = JSON.parse(candidate);
      } catch {
        break;
      }

      if (
        Array.isArray(parsed) ||
        (typeof parsed === 'object' && parsed !== null)
      ) {
        return cropGuideJsonToText(parsed, depth + 1);
      }

      if (
        typeof parsed === 'string' &&
        parsed !== candidate &&
        /^\s*(\[|\{|")/.test(parsed)
      ) {
        candidate = parsed;
        continue;
      }

      break;
    }

    return candidate;
  }
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (value === null || value === undefined) return '';

  const values = Array.isArray(value) ? value : Object.values(value);
  return values
    .map((item) => cropGuideJsonToText(item, depth + 1))
    .filter(Boolean)
    .join('\n\n');
}
