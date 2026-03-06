const YES_ALIASES = new Set(['yes', 'y', 'true', '1', 'up']);
const NO_ALIASES = new Set(['no', 'n', 'false', '0', 'down']);

export function normalizeTitle(title: string): string {
  return title.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

export function normalizeOutcomeLabel(label: string): string {
  const normalized = label.toLowerCase().trim();
  if (YES_ALIASES.has(normalized)) return 'yes';
  if (NO_ALIASES.has(normalized)) return 'no';
  return normalized.replace(/\s+/g, ' ');
}

export function clampProbability(value: number): number {
  if (Number.isNaN(value) || !Number.isFinite(value)) return 0;
  if (value < 0) return 0;
  if (value > 1) return 1;
  return value;
}

export function parseProbability(value: unknown): number | null {
  const parsed = typeof value === 'string' ? Number(value) : typeof value === 'number' ? value : NaN;
  if (!Number.isFinite(parsed)) return null;

  const normalized = parsed > 1 ? parsed / 100 : parsed;
  return clampProbability(normalized);
}

export function hasValidPrice(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 1;
}
