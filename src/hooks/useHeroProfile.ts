/**
 * Hero Profile Hook
 * 
 * Consolidates user profile state for behavioral coaching purposes.
 * Tracks onboarding, strategy selection, emergency fund (Moat), and activity.
 */

import { useMemo, useCallback } from 'react';
import { format, subDays, parseISO, startOfDay } from 'date-fns';
import { useUserLocalStorage } from './useUserLocalStorage';
import { useStrategy } from './useLocalSettings';
import type { ReferralAnswer } from '@/lib/referralSource';

export type PayType = 'salary' | 'hourly';

export interface OnboardingData {
  hourlyWage?: number | undefined;
  payType?: PayType | undefined;
  annualSalary?: number | undefined;
  debtName?: string | undefined;
  debtBalance?: number | undefined;
  debtApr?: number | undefined;
  debtMinPayment?: number | undefined;
  debtType?: string | undefined;
  moatTarget?: number | undefined;
  referral?: ReferralAnswer | undefined;
  /** Further debts carried over from the public calculator, saved alongside the primary debt. */
  additionalDebts?: { name: string; balance: number; apr: number; minimumPayment: number }[] | undefined;
  /** Extra monthly payment carried over from the public calculator, saved to the payoff plan. */
  planExtra?: number | undefined;
}

export interface HeroProfile {
  onboarding_completed: boolean;
  hourly_wage: number | null; // For Freedom Engine calculations
  pay_type?: PayType | undefined; // How the user entered pay, for display only
  annual_salary?: number | undefined;
  moat_target: number;
  moat_current: number;
  last_active_date: string | null;
  activity_log: string[]; // Array of ISO dates for app opens (last 7 days)
  // Onboarding progress persistence
  onboarding_step?: 1 | 2 | 3 | 4 | 5 | 6 | undefined;
  onboarding_data?: OnboardingData | undefined;
  // Trial/subscription gating
  trial_started?: boolean | undefined;
}

// Separate Savings Vault storage for mental separation of emergency fund
export interface SavingsVault {
  moat_balance: number;
  moat_target: number;
  last_deposit_date: string | null;
  deposit_history: Array<{ amount: number; date: string }>;
  achieved_milestones: number[]; // [25, 50, 75, 100] as they're reached
  // Recovery tracking
  was_secure: boolean;
  last_secure_date: string | null;
  breach_acknowledged: boolean;
  repair_mode_active: boolean;
}

const DEFAULT_HERO_PROFILE: HeroProfile = {
  onboarding_completed: false,
  hourly_wage: null,
  moat_target: 1000,
  moat_current: 0,
  last_active_date: null,
  activity_log: [],
  onboarding_step: undefined,
  onboarding_data: undefined,
  trial_started: false,
};

const DEFAULT_SAVINGS_VAULT: SavingsVault = {
  moat_balance: 0,
  moat_target: 1000,
  last_deposit_date: null,
  deposit_history: [],
  achieved_milestones: [],
  was_secure: false,
  last_secure_date: null,
  breach_acknowledged: false,
  repair_mode_active: false,
};

export interface UseHeroProfileResult {
  profile: HeroProfile;
  savingsVault: SavingsVault;
  isLoading: boolean;
  
  // Strategy from useStrategy hook
  currentStrategy: 'Snowball' | 'Avalanche';
  setStrategy: (strategy: 'Snowball' | 'Avalanche') => void;
  
  // Moat operations (uses savings vault for mental separation)
  moatProgress: number;
  moatRemaining: number;
  isMoatComplete: boolean;
  achievedMilestones: number[];
  addToMoat: (amount: number) => number[]; // Returns newly achieved milestones
  setMoatCurrent: (amount: number) => void;
  setMoatTarget: (amount: number) => void;
  updateSavingsVault: (updates: Partial<SavingsVault>) => void;
  
  // Activity tracking
  activityLog: string[];
  recordDailyActivity: () => void;
  
  // Onboarding
  setHourlyWage: (wage: number, pay?: { pay_type: PayType; annual_salary?: number | undefined }) => void;
  completeOnboarding: () => void;
  
  // Onboarding persistence
  saveOnboardingProgress: (step: 1 | 2 | 3 | 4 | 5 | 6, data?: OnboardingData) => void;
  clearOnboardingProgress: () => void;
  setTrialStarted: (started: boolean) => void;
}

export function useHeroProfile(): UseHeroProfileResult {
  const [profile, setProfile] = useUserLocalStorage<HeroProfile>(
    'bdt_hero_profile',
    DEFAULT_HERO_PROFILE
  );
  
  // Separate savings vault storage for mental separation of emergency fund
  const [savingsVault, setSavingsVault] = useUserLocalStorage<SavingsVault>(
    'bdt_savings_vault',
    DEFAULT_SAVINGS_VAULT
  );
  
  const [strategy, setStrategy] = useStrategy();

  // Prune activity log to keep only last 7 days
  const pruneActivityLog = useCallback((log: string[]): string[] => {
    const today = startOfDay(new Date());
    const sevenDaysAgo = subDays(today, 6);
    
    return log.filter(dateStr => {
      try {
        const date = startOfDay(parseISO(dateStr));
        return date >= sevenDaysAgo && date <= today;
      } catch {
        return false;
      }
    });
  }, []);

  // Record daily activity (called when app is opened)
  const recordDailyActivity = useCallback(() => {
    const todayStr = format(new Date(), 'yyyy-MM-dd');
    
    // Skip if already recorded today
    if (profile.activity_log.includes(todayStr)) {
      if (profile.last_active_date !== todayStr) {
        setProfile(previous => ({
          ...previous,
          last_active_date: todayStr,
        }));
      }
      return;
    }
    
    // Add today and prune old entries
    const updatedLog = pruneActivityLog([...profile.activity_log, todayStr]);
    
    setProfile(previous => ({
      ...previous,
      activity_log: updatedLog,
      last_active_date: todayStr,
    }));
  }, [profile, setProfile, pruneActivityLog]);

  // Moat calculations - use savingsVault for mental separation
  const moatProgress = useMemo(() => {
    const target = savingsVault.moat_target || profile.moat_target;
    const current = savingsVault.moat_balance || profile.moat_current;
    if (target <= 0) return 100;
    return Math.min(100, (current / target) * 100);
  }, [savingsVault.moat_balance, savingsVault.moat_target, profile.moat_current, profile.moat_target]);

  const moatRemaining = useMemo(() => {
    const target = savingsVault.moat_target || profile.moat_target;
    const current = savingsVault.moat_balance || profile.moat_current;
    return Math.max(0, target - current);
  }, [savingsVault.moat_balance, savingsVault.moat_target, profile.moat_current, profile.moat_target]);

  const isMoatComplete = (savingsVault.moat_balance || profile.moat_current) >= (savingsVault.moat_target || profile.moat_target);

  // Moat operations - sync to both storages for backward compatibility
  const addToMoat = useCallback((amount: number): number[] => {
    const todayStr = format(new Date(), 'yyyy-MM-dd');
    const previousBalance = savingsVault.moat_balance || profile.moat_current;
    const newBalance = previousBalance + amount;
    const target = savingsVault.moat_target || profile.moat_target;
    
    // Calculate percentages before and after
    const previousPercentage = (previousBalance / target) * 100;
    const newPercentage = (newBalance / target) * 100;
    
    // Detect newly crossed milestones
    const milestones = [25, 50, 75, 100];
    const newlyAchieved = milestones.filter(m => 
      previousPercentage < m && 
      newPercentage >= m && 
      !savingsVault.achieved_milestones.includes(m)
    );
    
    // Update savings vault (primary)
    setSavingsVault({
      ...savingsVault,
      moat_balance: newBalance,
      last_deposit_date: todayStr,
      deposit_history: [
        ...savingsVault.deposit_history,
        { amount, date: todayStr }
      ].slice(-50), // Keep last 50 deposits
      achieved_milestones: [...savingsVault.achieved_milestones, ...newlyAchieved],
    });
    
    // Sync to hero profile for backward compatibility
    setProfile(previous => ({
      ...previous,
      moat_current: newBalance,
    }));
    
    return newlyAchieved;
  }, [profile, setProfile, savingsVault, setSavingsVault]);

  const setMoatCurrent = useCallback((amount: number) => {
    const newAmount = Math.max(0, amount);
    
    setSavingsVault({
      ...savingsVault,
      moat_balance: newAmount,
    });
    
    setProfile(previous => ({
      ...previous,
      moat_current: newAmount,
    }));
  }, [profile, setProfile, savingsVault, setSavingsVault]);

  const setMoatTarget = useCallback((amount: number) => {
    const newTarget = Math.max(0, amount);
    
    setSavingsVault({
      ...savingsVault,
      moat_target: newTarget,
    });
    
    setProfile(previous => ({
      ...previous,
      moat_target: newTarget,
    }));
  }, [profile, setProfile, savingsVault, setSavingsVault]);

  // Onboarding
  const setHourlyWage = useCallback((wage: number, pay?: { pay_type: PayType; annual_salary?: number | undefined }) => {
    setProfile(previous => ({
      ...previous,
      hourly_wage: wage,
      ...(pay ? { pay_type: pay.pay_type, annual_salary: pay.pay_type === 'salary' ? pay.annual_salary : undefined } : {}),
    }));
  }, [setProfile]);

  const completeOnboarding = useCallback(() => {
    setProfile(previous => ({
      ...previous,
      onboarding_completed: true,
      onboarding_step: undefined,
      onboarding_data: undefined,
    }));
  }, [profile, setProfile]);

  // Onboarding persistence
  const saveOnboardingProgress = useCallback((step: 1 | 2 | 3 | 4 | 5 | 6, data?: OnboardingData) => {
    setProfile(previous => ({
      ...previous,
      onboarding_step: step,
      onboarding_data: data ? { ...previous.onboarding_data, ...data } : previous.onboarding_data,
    }));
  }, [profile, setProfile]);

  const clearOnboardingProgress = useCallback(() => {
    setProfile(previous => ({
      ...previous,
      onboarding_step: undefined,
      onboarding_data: undefined,
    }));
  }, [profile, setProfile]);

  const setTrialStarted = useCallback((started: boolean) => {
    setProfile(previous => ({
      ...previous,
      trial_started: started,
    }));
  }, [profile, setProfile]);

  // Update savings vault with partial updates
  const updateSavingsVault = useCallback((updates: Partial<SavingsVault>) => {
    setSavingsVault({
      ...savingsVault,
      ...updates,
    });
  }, [savingsVault, setSavingsVault]);

  return {
    profile,
    savingsVault,
    isLoading: false,
    currentStrategy: strategy as 'Snowball' | 'Avalanche',
    setStrategy,
    moatProgress,
    moatRemaining,
    isMoatComplete,
    achievedMilestones: savingsVault.achieved_milestones,
    addToMoat,
    setMoatCurrent,
    setMoatTarget,
    updateSavingsVault,
    activityLog: profile.activity_log,
    recordDailyActivity,
    setHourlyWage,
    completeOnboarding,
    saveOnboardingProgress,
    clearOnboardingProgress,
    setTrialStarted,
  };
}

