/**
 * Milestone celebrations. Confetti fires only for real milestones (a debt paid
 * off, the $1,000 emergency fund, the first budget saved), once per milestone
 * per account, and never when the system asks for reduced motion.
 */
import confetti from 'canvas-confetti';
import { safeLocalStorage } from '@/lib/safeStorage';

export const EMERGENCY_FUND_MILESTONE = 1000;

export type MilestoneId = `debt-paid:${string}` | 'emergency-fund-1000' | 'first-budget';

export function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

const storeKey = (accountId: string) => `${accountId}_celebrated-milestones`;

/** Milestones already celebrated, or null when this account has no record yet. */
export function readMilestones(accountId: string): string[] | null {
  const raw = safeLocalStorage.getItem(storeKey(accountId));
  if (raw === null) return null;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** Record milestones as celebrated without firing anything. */
export function seedMilestones(accountId: string, ids: string[]): void {
  const existing = readMilestones(accountId) ?? [];
  safeLocalStorage.setItem(storeKey(accountId), JSON.stringify([...new Set([...existing, ...ids])]));
}

/**
 * Claim a milestone. Returns true only the first time for this account, and
 * stores the receipt before the caller celebrates so remounts cannot replay it.
 */
export function claimMilestone(accountId: string, id: MilestoneId): boolean {
  const existing = readMilestones(accountId) ?? [];
  if (existing.includes(id)) return false;
  seedMilestones(accountId, [id]);
  return true;
}

export function fireMilestoneConfetti(): void {
  if (prefersReducedMotion()) return;
  confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
}

/**
 * Confetti draws on a canvas, so it needs literal color values rather than
 * Tailwind classes. This turns a semantic color token (a raw HSL triplet in
 * index.css, like "175 77% 26%") into the hex string canvas-confetti expects.
 */
function hslTripletToHex(triplet: string): string | null {
  const [h, s, l] = triplet.trim().split(/\s+/).map((part) => parseFloat(part));
  if (h === undefined || s === undefined || l === undefined) return null;
  if (Number.isNaN(h) || Number.isNaN(s) || Number.isNaN(l)) return null;
  const saturation = s / 100;
  const lightness = l / 100;
  const channel = (n: number) => {
    const k = (n + h / 30) % 12;
    const a = saturation * Math.min(lightness, 1 - lightness);
    return lightness - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  const toHex = (value: number) =>
    Math.max(0, Math.min(255, Math.round(255 * value))).toString(16).padStart(2, '0');
  return `#${toHex(channel(0))}${toHex(channel(8))}${toHex(channel(4))}`;
}

/**
 * Resolve semantic token names (for example '--accent') to hex colors for
 * confetti, read from the live document so the palette follows the active
 * theme. Returns undefined when nothing resolves, which lets the confetti
 * library fall back to its own defaults instead of an empty palette.
 */
export function confettiColors(tokens: string[]): string[] | undefined {
  if (typeof document === 'undefined') return undefined;
  const styles = getComputedStyle(document.documentElement);
  const colors = tokens
    .map((token) => hslTripletToHex(styles.getPropertyValue(token) ?? ''))
    .filter((color): color is string => color !== null);
  return colors.length > 0 ? colors : undefined;
}
