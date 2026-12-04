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
