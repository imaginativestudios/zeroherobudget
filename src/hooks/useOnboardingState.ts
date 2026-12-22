import { useState, useCallback, useEffect } from 'react';
import { useNavigate, useSearchParams } from '@/lib/router-compat';
import { useHeroProfile, OnboardingData, type PayType } from './useHeroProfile';
import { useLocalDebts } from './useLocalDebts';
import { toast } from 'sonner';
import { loadDemoData } from '@/lib/demoDataLoader';
import { useAuth } from './useAuth';
import { supabase } from '@/integrations/supabase/client';
import { referralMetadata, type ReferralAnswer } from '@/lib/referralSource';
import { safeLocalStorage } from '@/lib/safeStorage';
import type { OnboardingDebtType } from '@/lib/debtTypes';
import { readCalculatorHandoff, markCalculatorHandoffApplied, clearCalculatorHandoff, type HandoffDebt } from '@/lib/calculatorHandoff';
import { usePlanExtra } from './useLocalSettings';
import { cleanPlanExtra } from '@/lib/planExtra';

export interface DebtEntry {
  name: string;
  balance: number;
  apr: number;
  minimumPayment: number;
  type?: OnboardingDebtType | undefined;
}

export interface OnboardingDataState {
  hourlyWage: number | null;
  payType: PayType;
  annualSalary: number | null;
  primaryDebt: DebtEntry | null;
  moatTarget: number;
  referral?: ReferralAnswer | undefined;
  /** Other debts brought over from the public calculator; saved with the primary debt. */
  additionalDebts?: HandoffDebt[] | undefined;
  /** Extra monthly payment brought over from the public calculator; saved to the payoff plan. */
  planExtra?: number | undefined;
}

export interface UseOnboardingStateResult {
  currentStep: 1 | 2 | 3 | 4 | 5 | 6;
  data: OnboardingDataState;
  setHourlyWage: (wage: number | null, pay?: { payType: PayType; annualSalary?: number | null | undefined }) => void;
  setPrimaryDebt: (debt: DebtEntry | null) => void;
  setMoatTarget: (target: number) => void;
  setReferral: (answer?: ReferralAnswer) => void;
  nextStep: () => void;
  prevStep: () => void;
  skipStep: () => void;
  showAhaMoment: () => void;
  showPricing: () => void;
  showCeremony: () => void;
  skipTrial: () => void;
  skipToDemo: () => void;
  enterDashboard: () => void;
  isCompleting: boolean;
  isReturning: boolean;
  isDemoMode: boolean;
  /** True when this visit was pre-filled from the public calculator. */
  fromCalculator: boolean;
}

export function useOnboardingState(): UseOnboardingStateResult {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isDemoMode = searchParams.get('demo') === 'true';
  const { user } = useAuth();
  const { 
    setMoatTarget: setProfileMoatTarget, 
    setHourlyWage: setProfileHourlyWage,
    completeOnboarding: markComplete,
    profile,
    saveOnboardingProgress,
    clearOnboardingProgress,
    setTrialStarted,
  } = useHeroProfile();
  const { addDebt } = useLocalDebts();
  const [, setPlanExtra] = usePlanExtra();

  // Entries from the public calculator ("Save your plan free"). Read once; a
  // handoff already used for pre-fill is ignored so a refresh keeps edits.
  const [handoff] = useState(() => (isDemoMode ? null : readCalculatorHandoff()));
  const freshHandoff = handoff && !handoff.applied ? handoff : null;
  useEffect(() => {
    if (freshHandoff) markCalculatorHandoffApplied();
  }, [freshHandoff]);

  // Check for returning user with saved progress
  const savedStep = profile.onboarding_step;
  const savedData = profile.onboarding_data;

  // One-time cleanup: older demo runs saved the demo sample (Amex $3,500,
  // $25/hour) as real onboarding progress, so "Get Started Free" could reopen
  // the Profile Created screen with demo goals. Treat it as no saved progress.
  const isStaleDemoProgress = !isDemoMode
    && savedData?.debtName === 'Amex'
    && savedData?.debtBalance === 3500
    && savedData?.hourlyWage === 25;
  const effectiveSavedStep = isStaleDemoProgress ? undefined : savedStep;
  const effectiveSavedData = isStaleDemoProgress ? undefined : savedData;

  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4 | 5 | 6>(() => {
    // Check for Stripe redirect (canceled only - success now goes to /checkout-success)
    const canceled = searchParams.get('canceled');

    if (canceled === 'true') {
      return 5; // Stay on pricing
    }
    // A plan arriving from the calculator starts at the beginning, pre-filled.
    if (freshHandoff) return 1;
    // Restore from saved progress
    return effectiveSavedStep || 1;
  });

  const [isCompleting, setIsCompleting] = useState(false);
  const [isReturning, setIsReturning] = useState(!freshHandoff && !!effectiveSavedStep && effectiveSavedStep > 1);

  const [data, setData] = useState<OnboardingDataState>(() => {
    if (isDemoMode) {
      return {
        // $52,000 / 2080 hours = $25/hour, so demo numbers match the old hourly sample.
        hourlyWage: 25,
        payType: 'salary',
        annualSalary: 52000,
        primaryDebt: {
          name: 'Amex',
          balance: 3500,
          apr: 23.99,
          minimumPayment: 90,
          type: 'credit_card',
        },
        moatTarget: 1000,
      };
    }
    const saved: OnboardingDataState = {
      hourlyWage: effectiveSavedData?.hourlyWage || null,
      payType: effectiveSavedData?.payType ?? (effectiveSavedData?.hourlyWage ? 'hourly' : 'salary'),
      annualSalary: effectiveSavedData?.annualSalary ?? null,
      primaryDebt: effectiveSavedData?.debtName ? {
        name: effectiveSavedData.debtName,
        balance: effectiveSavedData.debtBalance || 0,
        apr: effectiveSavedData.debtApr || 0,
        minimumPayment: effectiveSavedData.debtMinPayment || 25,
        type: (effectiveSavedData.debtType as OnboardingDebtType) || 'credit_card',
      } : null,
      moatTarget: effectiveSavedData?.moatTarget || 1000,
      referral: effectiveSavedData?.referral,
      additionalDebts: effectiveSavedData?.additionalDebts,
      planExtra: effectiveSavedData?.planExtra,
    };
    if (!freshHandoff) return saved;
    // The first debt entered in the calculator fills the debt step; the rest
    // and the extra payment are saved with it when onboarding completes.
    const [first, ...rest] = freshHandoff.debts;
    return {
      ...saved,
      ...(freshHandoff.hourlyPay
        ? { hourlyWage: freshHandoff.hourlyPay, payType: 'hourly' as const, annualSalary: null }
        : {}),
      primaryDebt: first ? { ...first, type: 'credit_card' } : saved.primaryDebt,
      additionalDebts: rest,
      planExtra: freshHandoff.extraPayment > 0 ? freshHandoff.extraPayment : undefined,
    };
  });

  // Remove stale demo progress from browser storage (state setters must not
  // run during render, so this happens in an effect).
  useEffect(() => {
    if (isStaleDemoProgress) {
      clearOnboardingProgress();
    }
  }, [isStaleDemoProgress, clearOnboardingProgress]);

  // Handle Stripe redirect (canceled only - success now goes to /checkout-success)
  useEffect(() => {
    const canceled = searchParams.get('canceled');
    
    if (canceled === 'true') {
      safeLocalStorage.removeItem('bdt_checkout_in_progress');
      toast.info('No worries!', {
        description: 'You can still explore in demo mode.',
      });
      navigate('/onboarding', { replace: true });
    }
  }, [searchParams, navigate]);

  // Show welcome back toast for returning users
  useEffect(() => {
    if (isReturning) {
      toast.info('Welcome back!', {
        description: 'Let\'s continue where you left off.',
      });
      setIsReturning(false);
    }
  }, [isReturning]);

  const setHourlyWage = useCallback((wage: number | null, pay?: { payType: PayType; annualSalary?: number | null | undefined }) => {
    setData((prev) => ({
      ...prev,
      hourlyWage: wage,
      ...(pay ? { payType: pay.payType, annualSalary: pay.payType === 'salary' ? pay.annualSalary ?? null : null } : {}),
    }));
  }, []);

  const setPrimaryDebt = useCallback((debt: DebtEntry | null) => {
    setData((prev) => ({ ...prev, primaryDebt: debt }));
  }, []);

  const setMoatTarget = useCallback((target: number) => {
    setData((prev) => ({ ...prev, moatTarget: target }));
  }, []);

  const setReferral = useCallback((referral?: ReferralAnswer) => {
    setData(prev => ({ ...prev, referral }));
  }, []);

  // Existing signed-in users can answer too; this optional save never gates onboarding.
  useEffect(() => {
    if (!user || isDemoMode || !data.referral) return;
    const metadata = referralMetadata(data.referral);
    const timer = window.setTimeout(() => {
      void supabase.auth.updateUser({ data: metadata }).then(({ error }) => {
        if (error) console.error('Unable to save referral answer:', error.message);
      });
    }, 400);
    return () => window.clearTimeout(timer);
  }, [user?.id, isDemoMode, data.referral]);

  const saveProgress = useCallback((step: 1 | 2 | 3 | 4 | 5 | 6, currentData: OnboardingDataState) => {
    // Demo onboarding keeps its sample values in memory only; it must never
    // write onboarding_step / onboarding_data into shared browser storage.
    if (isDemoMode) return;
    const persistData: OnboardingData = {
      hourlyWage: currentData.hourlyWage || undefined,
      payType: currentData.payType,
      annualSalary: currentData.annualSalary ?? undefined,
      debtName: currentData.primaryDebt?.name,
      debtBalance: currentData.primaryDebt?.balance,
      debtApr: currentData.primaryDebt?.apr,
      debtMinPayment: currentData.primaryDebt?.minimumPayment,
      debtType: currentData.primaryDebt?.type,
      moatTarget: currentData.moatTarget,
      referral: currentData.referral,
      additionalDebts: currentData.additionalDebts?.length ? currentData.additionalDebts : undefined,
      planExtra: currentData.planExtra,
    };
    saveOnboardingProgress(step, persistData);
  }, [saveOnboardingProgress, isDemoMode]);

  const nextStep = useCallback(() => {
    if (currentStep < 3) {
      const newStep = (currentStep + 1) as 1 | 2 | 3 | 4 | 5 | 6;
      setCurrentStep(newStep);
      saveProgress(newStep, data);
    }
  }, [currentStep, data, saveProgress]);

  const prevStep = useCallback(() => {
    if (currentStep > 1 && currentStep <= 5) {
      const newStep = (currentStep - 1) as 1 | 2 | 3 | 4 | 5 | 6;
      setCurrentStep(newStep);
    }
  }, [currentStep]);

  const skipStep = useCallback(() => {
    nextStep();
  }, [nextStep]);

  const showAhaMoment = useCallback(() => {
    setCurrentStep(4);
    saveProgress(4, data);
  }, [data, saveProgress]);

  const showPricing = useCallback(() => {
    if (isDemoMode) {
      // Demo mode skips pricing, go straight to ceremony
      setIsCompleting(true);
      try {
        saveOnboardingData();
        setCurrentStep(6);
        saveProgress(6, data);
      } catch (error) {
        console.error('Onboarding error:', error);
        toast.error('Something went wrong. Please try again.');
      } finally {
        setIsCompleting(false);
      }
      return;
    }
    setCurrentStep(5);
    saveProgress(5, data);
  }, [data, saveProgress, isDemoMode]);

  const saveOnboardingData = useCallback(() => {
    // Update the per-account profile state as well as its browser storage.
    if (data.hourlyWage !== null) {
      setProfileHourlyWage(data.hourlyWage, { pay_type: data.payType, annual_salary: data.annualSalary ?? undefined });
    }

    // Create debt entry if provided
    if (data.primaryDebt && data.primaryDebt.name && data.primaryDebt.balance > 0) {
      addDebt({
        name: data.primaryDebt.name,
        balance: data.primaryDebt.balance,
        interest_rate: data.primaryDebt.apr,
        minimum_payment: data.primaryDebt.minimumPayment || 25,
        type: data.primaryDebt.type || 'credit_card',
      });
    }

    // Debts and extra payment carried over from the public calculator
    for (const debt of data.additionalDebts ?? []) {
      if (!debt.name || !(debt.balance > 0)) continue;
      addDebt({
        name: debt.name,
        balance: debt.balance,
        interest_rate: debt.apr,
        minimum_payment: debt.minimumPayment || 25,
        type: 'credit_card',
      });
    }
    // Signed-in accounts only: without one this would write into the demo profile.
    if (user && cleanPlanExtra(data.planExtra) > 0) setPlanExtra(cleanPlanExtra(data.planExtra));
    clearCalculatorHandoff();

    // Set moat target
    setProfileMoatTarget(data.moatTarget);
  }, [data, addDebt, setProfileMoatTarget, setProfileHourlyWage, setPlanExtra, user]);

  const showCeremony = useCallback(() => {
    setIsCompleting(true);
    try {
      saveOnboardingData();
      setCurrentStep(6);
      saveProgress(6, data);
    } catch (error) {
      console.error('Onboarding error:', error);
      toast.error('Something went wrong. Please try again.');
    } finally {
      setIsCompleting(false);
    }
  }, [saveOnboardingData, data, saveProgress]);

  const skipTrial = useCallback(() => {
    // User skipped trial - mark as demo mode user
    setTrialStarted(false);
    showCeremony();
  }, [setTrialStarted, showCeremony]);

  // "Skip to Demo Mode" leaves the ceremony without completing onboarding;
  // clear saved progress first so a later "Get Started Free" starts at step 1.
  const skipToDemo = useCallback(() => {
    clearOnboardingProgress();
  }, [clearOnboardingProgress]);

  const enterDashboard = useCallback(() => {
    if (isDemoMode) {
      // Clear onboarding progress first: its profile save would otherwise re-create
      // the setup profile right after loadDemoData() wipes the demo keys.
      clearOnboardingProgress();
      loadDemoData();
      toast.success('Demo Loaded! 🎉', {
        description: 'Explore a fully-populated financial dashboard.',
      });
      navigate('/dashboard');
      return;
    }
    markComplete();
    clearOnboardingProgress();
    toast.success('Welcome! You\'re ready to take control.', {
      description: 'Your profile has been created. Time to take control of your finances!',
    });
    navigate('/dashboard');
  }, [markComplete, clearOnboardingProgress, navigate, isDemoMode]);

  return {
    currentStep,
    data,
    setHourlyWage,
    setPrimaryDebt,
    setMoatTarget,
    setReferral,
    nextStep,
    prevStep,
    skipStep,
    showAhaMoment,
    showPricing,
    showCeremony,
    skipTrial,
    skipToDemo,
    enterDashboard,
    isCompleting,
    isReturning,
    isDemoMode,
    fromCalculator: !!freshHandoff || !!data.additionalDebts?.length || cleanPlanExtra(data.planExtra) > 0,
  };
}
