import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Compass, Check, Loader2, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useAuth } from '@/hooks/useAuth';
import { useSubscriptionStatus } from '@/hooks/useSubscriptionStatus';
import { AuthModal } from '@/components/AuthModal';
import { toast } from 'sonner';
import { STRIPE_PRICES, type PricingInterval } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { Link, useNavigate } from 'react-router-dom';
import type { OnboardingData } from '@/hooks/useHeroProfile';
import { applyPendingOnboarding, stageOnboarding } from '@/lib/onboardingHandoff';
import { supabase } from '@/integrations/supabase/client';
import { safeLocalStorage } from '@/lib/safeStorage';

interface PricingStepProps {
  onStartTrial: () => void;
  onSkipTrial: () => void;
  setupData: OnboardingData;
}

const features = [
  'Bank linking with automatic transaction sync',
  'Budgeting, debt payoff and reports stay free for everyone',
];

export function PricingStep({ onStartTrial, onSkipTrial, setupData }: PricingStepProps) {
  const navigate = useNavigate();
  const [freeAccount, setFreeAccount] = useState(false);
  const [selectedInterval, setSelectedInterval] = useState<PricingInterval>('annual');
  const [processing, setProcessing] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const pendingCheckoutRef = useRef(false);
  
  const { user } = useAuth();
  const { createCheckout, subscribed, isTrialing, loading: statusLoading, interval: currentInterval } = useSubscriptionStatus();
  
  const hasActiveSubscription = subscribed || isTrialing;
  const selectedPrice = STRIPE_PRICES[selectedInterval];

  // When user logs in after opening auth modal, trigger checkout
  useEffect(() => {
    if (user && pendingCheckoutRef.current) {
      pendingCheckoutRef.current = false;
      handleCheckout();
    }
  }, [user]);

  const handleCheckout = async () => {
    if (!user) return;
    
    setProcessing(true);
    try {
      const checkoutUrl = await createCheckout(selectedInterval);
      
      // Save that we're in checkout flow
      safeLocalStorage.setItem('bdt_checkout_in_progress', 'true');
      
      window.location.assign(checkoutUrl);
    } catch (error) {
      console.error('Checkout error:', error);
      const message = error instanceof Error ? error.message : 'Failed to start checkout. Please try again.';
      toast.error(message);
      setProcessing(false);
    }
  };

  const handleStartTrial = async () => {
    setFreeAccount(false);
    if (!user) {
      pendingCheckoutRef.current = true;
      setShowAuthModal(true);
      return;
    }

    await handleCheckout();
  };

  // Show active subscription status instead of pricing
  if (hasActiveSubscription && !statusLoading) {
    return (
      <>
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', duration: 0.5 }}
          className="bg-card border border-border rounded-2xl p-6 sm:p-8 shadow-lg"
        >
          {/* Success Icon */}
          <motion.div 
            className="flex justify-center mb-6"
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.1, type: 'spring', stiffness: 200 }}
          >
            <div className="w-16 h-16 sm:w-20 sm:h-20 bg-primary/10 rounded-full flex items-center justify-center">
              <Check className="w-8 h-8 sm:w-10 sm:h-10 text-primary" />
            </div>
          </motion.div>

          {/* Status Message */}
          <motion.div 
            className="text-center mb-6"
            initial={{ y: 10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.15 }}
          >
            <h1 className="text-xl sm:text-2xl font-bold text-foreground mb-2">
              {isTrialing ? 'Your Trial is Active!' : 'You\'re Subscribed!'}
            </h1>
            <p className="text-muted-foreground">
              {isTrialing 
                ? 'Your trial is active. Let\'s continue your journey.'
                : 'Your subscription is active.'}
            </p>
          </motion.div>

          {/* Current Plan Badge */}
          <motion.div
            initial={{ y: 15, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-center mb-8"
          >
            <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-2">
              <Check className="w-6 h-6 text-primary" />
            </div>
            <p className="text-lg font-bold text-primary">
              {currentInterval === 'annual' ? 'Annual' : 'Monthly'} Plan
            </p>
          </motion.div>

          {/* Actions */}
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="space-y-3"
          >
            <Button
              onClick={onStartTrial}
              className="w-full h-12"
              size="lg"
            >
              Continue to Dashboard
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </motion.div>
        </motion.div>
      </>
    );
  }

  return (
    <>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: 'spring', duration: 0.5 }}
        className="bg-card border border-border rounded-2xl p-6 sm:p-8 shadow-lg"
      >
        {/* Icon */}
        <motion.div 
          className="flex justify-center mb-6"
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.1, type: 'spring', stiffness: 200 }}
        >
          <div className="w-16 h-16 sm:w-20 sm:h-20 bg-primary/10 rounded-full flex items-center justify-center">
            <Compass className="w-8 h-8 sm:w-10 sm:h-10 text-primary" />
          </div>
        </motion.div>

        {/* Title */}
        <motion.div 
          className="text-center mb-6"
          initial={{ y: 10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.15 }}
        >
          <h1 className="text-xl sm:text-2xl font-bold text-foreground mb-2">
            Choose your plan
          </h1>
          <p className="text-muted-foreground">
            Budgeting, debt payoff and reports are free. Add optional bank linking with a subscription.
          </p>
        </motion.div>

        {/* Pricing Content */}
        <motion.div
          initial={{ y: 15, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="space-y-6"
        >
          {/* Interval Toggle */}
          <div className="flex justify-center items-center gap-2">
            <div className="inline-flex items-center bg-muted p-1 rounded-lg">
              <button
                onClick={() => setSelectedInterval('monthly')}
                className={cn(
                  "px-4 py-1.5 rounded-md text-sm font-medium transition-all",
                  selectedInterval === 'monthly'
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                Monthly
              </button>
              <button
                onClick={() => setSelectedInterval('annual')}
                className={cn(
                  "px-4 py-1.5 rounded-md text-sm font-medium transition-all relative",
                  selectedInterval === 'annual'
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                Annual
              </button>
            </div>
            {/* Beside the toggle, not absolutely positioned on top of it: the
                badge used to overlap the word "Annual", and widening the text
                from "-$10" to the correct "Save $21" made that worse. */}
            <span className="bg-chart-3 text-chart-3-foreground text-[10px] px-2 py-0.5 rounded-full font-bold whitespace-nowrap">
              Save ${STRIPE_PRICES.annual.savings}
            </span>
          </div>

          {/* Pricing Cards */}
          <div className="grid grid-cols-2 gap-3">
            <Card 
              className={cn(
                "cursor-pointer transition-all border-2",
                selectedInterval === 'monthly' 
                  ? "border-primary bg-primary/5" 
                  : "border-border hover:border-border/80"
              )}
              onClick={() => setSelectedInterval('monthly')}
            >
              <CardContent className="p-4 text-center">
                <div className="text-2xl font-bold text-foreground">${STRIPE_PRICES.monthly.amount}</div>
                <div className="text-xs text-muted-foreground">/month</div>
              </CardContent>
            </Card>

            <Card 
              className={cn(
                "cursor-pointer transition-all border-2 relative",
                selectedInterval === 'annual' 
                  ? "border-primary bg-primary/5" 
                  : "border-border hover:border-border/80"
              )}
              onClick={() => setSelectedInterval('annual')}
            >
              <CardContent className="p-4 text-center">
                <div className="text-2xl font-bold text-foreground">${STRIPE_PRICES.annual.amount}</div>
                <div className="text-xs text-muted-foreground">/year</div>
                <div className="text-xs text-chart-3 font-medium mt-1">${STRIPE_PRICES.annual.monthlyEquivalent}/mo</div>
              </CardContent>
            </Card>
          </div>

          {/* Features */}
          <div className="bg-muted/50 rounded-xl p-4 space-y-2">
            {features.map((feature, idx) => (
              <div key={idx} className="flex items-center gap-2 text-sm">
                <Check className="h-4 w-4 text-primary flex-shrink-0" />
                <span className="text-foreground">{feature}</span>
              </div>
            ))}
          </div>

          {/* Trial Info */}
          <div className="text-center text-sm text-muted-foreground bg-accent/10 rounded-lg p-3">
            <span className="text-accent font-medium">✨ Try free for 7 days</span>
            <span className="block mt-1">
              then ${selectedPrice.amount}/{selectedInterval === 'annual' ? 'year' : 'month'} · Cancel anytime
            </span>
          </div>

          {/* Data-handling reassurance at the moment people decide whether to
              hand over financial information. */}
          <p className="text-center text-xs sm:text-sm text-foreground">
            Your bank login stays with Plaid, and we never sell your data.{' '}
            <Link
              to="/data-privacy"
              className="text-primary underline underline-offset-4 hover:text-primary/80 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Learn more
            </Link>
          </p>
        </motion.div>

        {/* Buttons */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="mt-8 space-y-3"
        >
          <Button
            onClick={handleStartTrial}
            disabled={processing || statusLoading}
            className="w-full h-12"
            size="lg"
          >
            {processing ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Initializing...
              </>
            ) : (
              <>
                Start 7-Day Free Trial
                <ArrowRight className="ml-2 h-4 w-4" />
              </>
            )}
          </Button>

          <Button
            variant="ghost"
            onClick={() => {
              if (user) { onSkipTrial(); return; }
              pendingCheckoutRef.current = false;
              setFreeAccount(true);
              setShowAuthModal(true);
            }}
            className="w-full text-muted-foreground"
            disabled={processing}
          >
            Continue with a Free Account
          </Button>

          <p className="text-xs text-center text-muted-foreground pt-2">
            No hidden fees · Cancel anytime · Your data stays private
          </p>
        </motion.div>
      </motion.div>

      <AuthModal 
        open={showAuthModal} 
        onOpenChange={setShowAuthModal}
        signupFirst={true}
        contextTitle={freeAccount ? 'Create Your Free Account' : 'Start Your Free Trial'}
        freeAccount={freeAccount}
        referral={setupData.referral}
        onAccountCreated={(userId) => {
          if (freeAccount) stageOnboarding(userId, setupData, true);
        }}
        onAuthenticated={async () => {
          // Stay on this step: the effect above starts the pending checkout
          // as soon as the signed-in user is available.
          setShowAuthModal(false);
          if (freeAccount) {
            const { data: { user: authenticatedUser } } = await supabase.auth.getUser();
            if (!authenticatedUser) return;
            stageOnboarding(authenticatedUser.id, setupData, true);
            applyPendingOnboarding(authenticatedUser.id);
            navigate('/dashboard');
          }
        }}
      />
    </>
  );
}
