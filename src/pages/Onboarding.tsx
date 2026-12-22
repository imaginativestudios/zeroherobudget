import { LegalFooterNotice } from "@/components/LegalFooterNotice";
import { useState, useEffect } from 'react';
import { Link, useNavigate } from '@/lib/router-compat';
import { toast } from 'sonner';
import { loadDemoData } from '@/lib/demoDataLoader';
import { formatCurrency } from '@/lib/constants';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { CurrencyInput } from '@/components/ui/currency-input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { ONBOARDING_DEBT_TYPES, paymentLabel, type OnboardingDebtType } from '@/lib/debtTypes';
import { salaryToHourly, formatPay } from '@/lib/payRate';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { REFERRAL_SOURCES } from '@/lib/referralSource';
import { Logo } from '@/components/Logo';
import { StepIndicator } from '@/components/onboarding/StepIndicator';
import { HeroTip } from '@/components/onboarding/HeroTip';
import { MoatSelector } from '@/components/onboarding/MoatSelector';
import { AhaMomentStep } from '@/components/onboarding/AhaMomentStep';
import { PricingStep } from '@/components/onboarding/PricingStep';
import { useOnboardingState } from '@/hooks/useOnboardingState';
import { Clock, Compass, Target, ArrowRight, ArrowLeft, Loader2, Shield, AlertCircle } from 'lucide-react';
import { haptics } from '@/lib/haptics';

const stepIcons = {
  1: Clock,
  2: Target,
  3: Shield,
};

const stepTitles = {
  1: 'Define Your Life Value',
  2: 'Name Your Primary Debt',
  3: 'Set Your Emergency Fund Goal',
};

const stepSubtitles = {
  1: 'Enter what you earn',
  2: 'Enter your largest or highest-interest debt',
  3: 'Choose your savings target',
};

const stepQuestions = {
  1: 'We use this to calculate how much life you trade for money.',
  2: 'Naming your debt makes it a goal you can tackle.',
  3: 'How much protection do you want from life\'s surprises?',
};

// Premium slide-in animation variants
const slideVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 300 : -300,
    opacity: 0,
    scale: 0.95,
  }),
  center: {
    x: 0,
    opacity: 1,
    scale: 1,
  },
  exit: (direction: number) => ({
    x: direction < 0 ? 300 : -300,
    opacity: 0,
    scale: 0.95,
  }),
};

const slideTransition = {
  x: { type: 'spring' as const, stiffness: 300, damping: 30 },
  opacity: { duration: 0.3 },
  scale: { duration: 0.3 },
};

export default function Onboarding() {
  const {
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
    isDemoMode,
    fromCalculator,
  } = useOnboardingState();
  const navigate = useNavigate();

  // Same entry as the landing page's Explore the demo button.
  const exploreDemo = () => {
    const result = loadDemoData();
    if (result.loaded) {
      navigate('/dashboard');
      return;
    }
    toast.error('Demo not available', { description: result.summary });
  };

  // Track slide direction for animations
  const [slideDirection, setSlideDirection] = useState(1);

  // Local form state for step 2
  const [debtType, setDebtType] = useState<OnboardingDebtType>(data.primaryDebt?.type || 'credit_card');
  const [debtName, setDebtName] = useState(data.primaryDebt?.name || '');
  const [debtBalance, setDebtBalance] = useState(data.primaryDebt?.balance?.toString() || '');
  const [debtApr, setDebtApr] = useState(data.primaryDebt?.apr?.toString() || '');
  const [debtMinPayment, setDebtMinPayment] = useState(data.primaryDebt?.minimumPayment?.toString() || '');

  // Validation errors for step 2
  const [errors, setErrors] = useState<{
    balance?: string | undefined;
    apr?: string | undefined;
  }>({});

  // Local form state for step 1
  const [payType, setPayType] = useState<'salary' | 'hourly'>(data.payType);
  const [hourlyWageInput, setHourlyWageInput] = useState(
    data.payType === 'hourly' ? data.hourlyWage?.toString() || '' : ''
  );
  const [salaryInput, setSalaryInput] = useState(data.annualSalary?.toString() || '');

  // What came over from the public calculator beyond the debt shown in the form.
  const otherDebts = data.additionalDebts ?? [];
  const calculatorNote = [
    'We filled this in from the calculator.',
    otherDebts.length > 0
      ? `Your other ${otherDebts.length === 1 ? 'debt' : `${otherDebts.length} debts`} (${otherDebts.map(d => d.name).join(', ')}) will be saved with your plan.`
      : '',
    data.planExtra ? `So will your extra ${formatCurrency(data.planExtra)} a month.` : '',
  ].filter(Boolean).join(' ');

  const StepIcon = currentStep <= 3 ? stepIcons[currentStep as 1 | 2 | 3] : Shield;

  // Trigger ceremony effects when step 6 is reached
  useEffect(() => {
    if (currentStep === 6) {
      // No confetti or sound here: celebrations are reserved for real milestones.
      haptics.success();
    }
  }, [currentStep]);

  const validateDebtForm = (): boolean => {
    const newErrors: typeof errors = {};

    if (debtBalance) {
      const balanceValue = parseFloat(debtBalance);
      if (isNaN(balanceValue) || balanceValue <= 0) {
        newErrors.balance = 'Balance must be a positive amount';
      }
    }

    if (debtApr) {
      const aprValue = parseFloat(debtApr);
      if (isNaN(aprValue) || aprValue < 0 || aprValue > 100) {
        newErrors.apr = 'APR must be between 0% and 100%';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleStep1Continue = () => {
    if (payType === 'salary') {
      const salary = parseFloat(salaryInput);
      if (!isNaN(salary) && salary > 0) {
        setHourlyWage(salaryToHourly(salary), { payType: 'salary', annualSalary: salary });
      }
    } else {
      const wage = parseFloat(hourlyWageInput);
      if (!isNaN(wage) && wage > 0) {
        setHourlyWage(wage, { payType: 'hourly' });
      }
    }
    setSlideDirection(1);
    nextStep();
  };

  const handleStep2Continue = () => {
    if (!validateDebtForm()) {
      return;
    }

    const balance = parseFloat(debtBalance);
    const apr = parseFloat(debtApr);
    const minPayment = parseFloat(debtMinPayment);

    if (debtName && balance > 0) {
      setPrimaryDebt({
        name: debtName,
        balance,
        apr: isNaN(apr) ? 0 : apr,
        minimumPayment: isNaN(minPayment) ? 25 : minPayment,
        type: debtType,
      });
    }
    setSlideDirection(1);
    nextStep();
  };

  const handleStep3Complete = () => {
    setSlideDirection(1);
    showAhaMoment();
  };

  const handleAhaMomentContinue = () => {
    setSlideDirection(1);
    showPricing();
  };

  const handlePricingStartTrial = () => {
    // This is called after successful checkout redirect
    // The useOnboardingState hook handles the redirect
    showCeremony();
  };

  const handlePricingSkip = () => {
    setSlideDirection(1);
    skipTrial();
  };

  const handlePrevStep = () => {
    setSlideDirection(-1);
    prevStep();
  };

  const handleSkip = () => {
    setSlideDirection(1);
    skipStep();
  };

  const handleEnterDashboard = () => {
    haptics.medium();
    enterDashboard();
  };

  // Calculate total steps shown in indicator (show 5 for steps 1-5, hide for ceremony)
  const getTotalSteps = () => {
    if (currentStep === 6) return 0; // Don't show indicator on ceremony
    return 5;
  };

  const getDisplayStep = () => {
    if (currentStep === 6) return 0;
    return currentStep;
  };

  return (
    <div className="min-h-screen bg-linear-to-br from-background via-secondary to-background flex flex-col">
      {/* Header */}
      <header className="p-4 sm:p-6 flex flex-wrap items-center justify-between gap-2">
        <Link to="/">
          <Logo className="h-8 sm:h-10" variant="dark" />
        </Link>
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          {isDemoMode && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-info/10 border border-info/30 text-xs font-medium text-info">
              Demo Mode
            </span>
          )}
          {currentStep <= 5 && (
            <StepIndicator currentStep={getDisplayStep()} totalSteps={isDemoMode ? 4 : getTotalSteps()} />
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-lg">
          <AnimatePresence mode="wait" custom={slideDirection}>
            {/* Steps 1-3: Data Collection */}
            {currentStep <= 3 && (
              <motion.div
                key={currentStep}
                custom={slideDirection}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={slideTransition}
                className="bg-card border border-border rounded-2xl p-6 sm:p-8 shadow-xl ring-1 ring-black/5"
              >
                {/* Step Icon */}
                <motion.div 
                  className="flex justify-center mb-6"
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.1, type: 'spring', stiffness: 200 }}
                >
                  <div className="w-16 h-16 sm:w-20 sm:h-20 bg-primary/10 rounded-full flex items-center justify-center">
                    <StepIcon className="w-8 h-8 sm:w-10 sm:h-10 text-primary" />
                  </div>
                </motion.div>

                {/* Step Title & Question */}
                <motion.div 
                  className="text-center mb-6 sm:mb-8"
                  initial={{ y: 10, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.15 }}
                >
                  <h1 className="text-xl sm:text-2xl font-bold text-foreground mb-2">
                    {stepTitles[currentStep as 1 | 2 | 3]}
                  </h1>
                  <p className="text-sm font-medium text-primary mb-2">
                    {stepSubtitles[currentStep as 1 | 2 | 3]}
                  </p>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {stepQuestions[currentStep as 1 | 2 | 3]}
                  </p>
                </motion.div>

                {/* Step Content */}
                <motion.div
                  initial={{ y: 15, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.2 }}
                >
                  {currentStep === 1 && (
                    <div className="space-y-4">
                      <div className="flex flex-col items-center gap-2">
                        <Label id="pay-type-label" className="text-sm font-medium text-foreground">
                          How are you paid?
                        </Label>
                        <RadioGroup
                          aria-labelledby="pay-type-label"
                          value={payType}
                          onValueChange={(value) => setPayType(value as 'salary' | 'hourly')}
                          className="grid grid-cols-2 gap-2 w-full max-w-[320px]"
                        >
                          {([['salary', 'Yearly salary'], ['hourly', 'Hourly']] as const).map(([value, label]) => (
                            <Label
                              key={value}
                              htmlFor={`pay-type-${value}`}
                              className={`flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 text-sm font-medium text-foreground transition-colors ${payType === value ? 'border-primary bg-primary/10' : 'border-border hover:bg-muted'}`}
                            >
                              <RadioGroupItem id={`pay-type-${value}`} value={value} />
                              {label}
                            </Label>
                          ))}
                        </RadioGroup>
                      </div>

                      <div className="flex flex-col items-center">
                        {payType === 'salary' ? (
                          <>
                            <Label htmlFor="annual-salary" className="sr-only">
                              Yearly salary
                            </Label>
                            <CurrencyInput
                              id="annual-salary"
                              prefix="$"
                              placeholder="52000"
                              value={salaryInput}
                              onChange={(e) => setSalaryInput(e.target.value)}
                              className="text-center text-2xl h-16 max-w-[220px] font-semibold"
                              min="1"
                              step="1000"
                            />
                          </>
                        ) : (
                          <>
                            <Label htmlFor="hourly-wage" className="sr-only">
                              Hourly wage
                            </Label>
                            <CurrencyInput
                              id="hourly-wage"
                              prefix="$"
                              placeholder="30.00"
                              value={hourlyWageInput}
                              onChange={(e) => setHourlyWageInput(e.target.value)}
                              className="text-center text-2xl h-16 max-w-[200px] font-semibold"
                              min="1"
                              step="0.01"
                            />
                          </>
                        )}
                        <p className="text-center text-sm text-foreground mt-2">
                          {payType === 'salary' ? 'per year' : 'per hour'}
                        </p>
                      </div>

                      <HeroTip>
                        We use this to show how many hours of work you buy back by paying less interest. A yearly salary counts as 40 hours a week.
                      </HeroTip>

                      {!isDemoMode && (
                        <p className="text-center text-xs text-muted-foreground" data-testid="us-only-notice">
                          Zero Hero accounts are US only for now. Anyone can use the free{' '}
                          <Link to="/debt-payoff-calculator" className="underline underline-offset-4 hover:text-foreground">
                            debt calculator
                          </Link>{' '}
                          and the{' '}
                          <button type="button" onClick={exploreDemo} className="underline underline-offset-4 hover:text-foreground">
                            demo
                          </button>
                          .
                        </p>
                      )}
                    </div>
                  )}

                  {currentStep === 2 && (
                    <div className="space-y-4">
                      {fromCalculator && !isDemoMode && (
                        <p className="rounded-lg border border-border bg-muted/30 px-3 py-2 text-sm text-muted-foreground" data-testid="calculator-handoff-note">
                          {calculatorNote}
                        </p>
                      )}
                      <div>
                        <Label id="debt-type-label" className="text-foreground">Debt type</Label>
                        <RadioGroup
                          aria-labelledby="debt-type-label"
                          value={debtType}
                          onValueChange={(value) => setDebtType(value as OnboardingDebtType)}
                          className="mt-1.5 flex flex-wrap gap-2"
                        >
                          {ONBOARDING_DEBT_TYPES.map(({ value, label }) => (
                            <Label
                              key={value}
                              htmlFor={`debt-type-${value}`}
                              className={`flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm font-medium text-foreground transition-colors ${debtType === value ? 'border-primary bg-primary/10' : 'border-border hover:bg-muted'}`}
                            >
                              <RadioGroupItem id={`debt-type-${value}`} value={value} />
                              {label}
                            </Label>
                          ))}
                        </RadioGroup>
                      </div>

                      <div>
                        <Label htmlFor="debt-name">Debt Name</Label>
                        <Input
                          id="debt-name"
                          placeholder={ONBOARDING_DEBT_TYPES.find((t) => t.value === debtType)?.placeholder}
                          value={debtName}
                          onChange={(e) => setDebtName(e.target.value)}
                          className="mt-1.5"
                        />
                      </div>

                      <div>
                        <Label htmlFor="debt-balance">Balance</Label>
                        <CurrencyInput
                          id="debt-balance"
                          prefix="$"
                          value={debtBalance}
                          onChange={(e) => {
                            setDebtBalance(e.target.value);
                            if (errors.balance) setErrors((prev) => ({ ...prev, balance: undefined }));
                          }}
                          className={`mt-1.5 ${errors.balance ? 'border-destructive focus-visible:ring-destructive' : ''}`}
                          min="0"
                          step="0.01"
                        />
                        {errors.balance && (
                          <p className="text-sm text-destructive mt-1 flex items-center gap-1">
                            <AlertCircle className="h-3 w-3" />
                            {errors.balance}
                          </p>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="debt-apr">APR (%)</Label>
                          <CurrencyInput
                            id="debt-apr"
                            suffix="%"
                            value={debtApr}
                            onChange={(e) => {
                              setDebtApr(e.target.value);
                              if (errors.apr) setErrors((prev) => ({ ...prev, apr: undefined }));
                            }}
                            className={`mt-1.5 ${errors.apr ? 'border-destructive focus-visible:ring-destructive' : ''}`}
                            min="0"
                            max="100"
                            step="0.01"
                          />
                          {errors.apr && (
                            <p className="text-sm text-destructive mt-1 flex items-center gap-1">
                              <AlertCircle className="h-3 w-3" />
                              {errors.apr}
                            </p>
                          )}
                        </div>

                        <div>
                          <Label htmlFor="debt-min-payment">{paymentLabel(debtType, 'Minimum payment', 'Monthly payment')}</Label>
                          <CurrencyInput
                            id="debt-min-payment"
                            prefix="$"
                            value={debtMinPayment}
                            onChange={(e) => setDebtMinPayment(e.target.value)}
                            className="mt-1.5"
                            min="0"
                            step="0.01"
                          />
                        </div>
                      </div>

                      <HeroTip>
                        Naming your debt makes it a goal you can tackle. Most people start with their highest-interest credit card.
                      </HeroTip>
                    </div>
                  )}

                  {currentStep === 3 && (
                    <div className="space-y-6">
                      <MoatSelector value={data.moatTarget} onChange={setMoatTarget} />

                      <HeroTip>
                        A $1,000 emergency fund gives you a cushion, so a surprise bill doesn't send you back to the credit card.
                      </HeroTip>

                      {!isDemoMode && (
                        <div className="space-y-3">
                          <Label htmlFor="referral-source">How did you hear about Zero Hero?</Label>
                          <p className="text-sm text-muted-foreground">Optional</p>
                          <Select
                            value={data.referral?.source ?? 'skip'}
                            onValueChange={source => setReferral(source === 'skip' ? undefined : { source })}
                          >
                            <SelectTrigger id="referral-source">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="skip">Skip this question</SelectItem>
                              {REFERRAL_SOURCES.map(source => (
                                <SelectItem key={source} value={source}>{source}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          {data.referral?.source === 'Other' && (
                            <div className="space-y-2">
                              <Label htmlFor="referral-other">Where did you hear about us? (optional)</Label>
                              <Input
                                id="referral-other"
                                maxLength={120}
                                value={data.referral.other ?? ''}
                                onChange={event => setReferral({ source: 'Other', other: event.target.value })}
                              />
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </motion.div>

                {/* Navigation Buttons */}
                <motion.div 
                  className="mt-8 space-y-3"
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.25 }}
                >
                  {currentStep < 3 ? (
                    <>
                      <Button
                        onClick={currentStep === 1 ? handleStep1Continue : handleStep2Continue}
                        className="w-full h-12"
                        size="lg"
                      >
                        Continue
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </Button>
                      <div className="text-center">
                        <button
                          onClick={handleSkip}
                          className="text-sm text-muted-foreground hover:text-foreground transition-colors underline-offset-4 hover:underline"
                        >
                          Skip for now
                        </button>
                      </div>
                    </>
                  ) : (
                    <Button
                      onClick={handleStep3Complete}
                      disabled={isCompleting}
                      className="w-full h-12"
                      size="lg"
                    >
                      {isCompleting ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Calculating your timeline...
                        </>
                      ) : (
                        <>
                          See My Payoff Timeline
                          <ArrowRight className="ml-2 h-4 w-4" />
                        </>
                      )}
                    </Button>
                  )}

                  {currentStep > 1 && (
                    <Button
                      variant="outline"
                      onClick={handlePrevStep}
                      className="w-full"
                      disabled={isCompleting}
                    >
                      <ArrowLeft className="mr-2 h-4 w-4" />
                      Back
                    </Button>
                  )}
                </motion.div>
              </motion.div>
            )}

            {/* Step 4: Aha Moment */}
            {currentStep === 4 && (
              <motion.div
                key="aha-moment"
                custom={slideDirection}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={slideTransition}
              >
                <AhaMomentStep
                  hourlyWage={data.hourlyWage}
                  payType={data.payType}
                  annualSalary={data.annualSalary}
                  debt={data.primaryDebt}
                  onContinue={handleAhaMomentContinue}
                  isDemoMode={isDemoMode}
                />
              </motion.div>
            )}

            {/* Step 5: Pricing */}
            {currentStep === 5 && (
              <motion.div
                key="pricing"
                custom={slideDirection}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={slideTransition}
              >
                <PricingStep
                  setupData={{ hourlyWage: data.hourlyWage ?? undefined, payType: data.payType, annualSalary: data.annualSalary ?? undefined, debtName: data.primaryDebt?.name, debtBalance: data.primaryDebt?.balance, debtApr: data.primaryDebt?.apr, debtMinPayment: data.primaryDebt?.minimumPayment, debtType: data.primaryDebt?.type, moatTarget: data.moatTarget, referral: data.referral, additionalDebts: data.additionalDebts?.length ? data.additionalDebts : undefined, planExtra: data.planExtra }}
                  onStartTrial={handlePricingStartTrial}
                  onSkipTrial={handlePricingSkip}
                />
              </motion.div>
            )}

            {/* Step 6: Ceremony Screen */}
            {currentStep === 6 && (
              <motion.div
                key="ceremony"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: 'spring', duration: 0.6 }}
                className="bg-card border border-border rounded-2xl p-6 sm:p-8 shadow-lg text-center"
              >
                {/* Shield Icon with Glow */}
                <motion.div
                  initial={{ scale: 0, rotate: -180 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', delay: 0.2, stiffness: 200 }}
                  className="mx-auto w-24 h-24 bg-linear-to-br from-accent to-amber-500 rounded-full flex items-center justify-center shadow-lg mb-6"
                >
                  <Shield className="w-12 h-12 text-white" />
                </motion.div>

                {/* Title */}
                <motion.h1
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                  className="text-2xl sm:text-3xl font-bold text-foreground mb-2"
                >
                  Profile Created
                </motion.h1>

                {/* Subtitle */}
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.6 }}
                  className="text-lg sm:text-xl text-accent font-medium mb-6"
                >
                  Welcome! You're ready to take control.
                </motion.p>

                {/* Quest Summary Card */}
                <motion.div
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.8 }}
                  className="bg-muted/50 rounded-xl p-4 text-left space-y-2 mb-8"
                >
                  <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide mb-3">
                    Your goals
                  </h3>
                  {data.moatTarget && (
                    <p className="text-foreground">
                      Emergency Fund Goal: <span className="font-bold text-primary">${data.moatTarget.toLocaleString()}</span>
                    </p>
                  )}
                  {data.primaryDebt?.name && (
                    <p className="text-foreground">
                      First Debt: <span className="font-bold text-destructive">{data.primaryDebt.name}</span>{' '}
                      <span className="text-muted-foreground">(${data.primaryDebt.balance.toLocaleString()})</span>
                    </p>
                  )}
                  {data.hourlyWage && (
                    <p className="text-foreground">
                      Your Time Value: <span className="font-bold text-accent">{formatPay(data.hourlyWage, data.payType, data.annualSalary)}</span>
                    </p>
                  )}
                  {!data.primaryDebt?.name && !data.hourlyWage && (
                    <p className="text-muted-foreground italic">
                      You can add these details later from your dashboard.
                    </p>
                  )}
                </motion.div>

                {/* Enter Button */}
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 1 }}
                  className="space-y-4"
                >
                  <Button
                    onClick={handleEnterDashboard}
                    size="lg"
                    className="w-full h-14 text-lg"
                  >
                    Go to Dashboard
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </Button>
                  
                  {/* Skip to Demo Link */}
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 1.3 }}
                    className="text-center"
                  >
                    <Link
                      to="/dashboard"
                      onClick={skipToDemo}
                      className="text-sm text-muted-foreground hover:text-foreground transition-colors underline-offset-4 hover:underline"
                    >
                      Skip to Demo Mode
                    </Link>
                  </motion.div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Footer */}
      <footer className="p-4 text-center space-y-1">
        {isDemoMode && currentStep <= 5 && (
          <button
            onClick={handleEnterDashboard}
            className="text-xs text-muted-foreground hover:text-foreground transition-colors underline-offset-4 hover:underline"
          >
            Skip to Dashboard →
          </button>
        )}
        <p className="text-xs text-muted-foreground">
          Learn how your data is stored and protected.{' '}
          <Link to="/privacy" className="underline hover:text-foreground">
            Learn more
          </Link>
        </p>
        <LegalFooterNotice />
      </footer>
    </div>
  );
}
