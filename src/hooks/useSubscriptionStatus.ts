import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { invokeApi } from '@/lib/apiInvoke';
import { useAuth } from '@/hooks/useAuth';
import type { PricingInterval } from '@/lib/constants';
import { resolveTrialOffer } from '@/lib/trialOffer';

interface SubscriptionStatus {
  subscribed: boolean;
  isTrialing: boolean;
  interval: PricingInterval | null;
  amount: number | null;
  subscriptionEnd: string | null;
  trialEnd: string | null;
  // Whether checkout would give the 7-day trial; null until the check answers.
  trialEligible: boolean | null;
}

export const useSubscriptionStatus = () => {
  const { user, session } = useAuth();
  const [status, setStatus] = useState<SubscriptionStatus>({
    subscribed: false,
    isTrialing: false,
    interval: null,
    amount: null,
    subscriptionEnd: null,
    trialEnd: null,
    trialEligible: null,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const checkSubscription = useCallback(async () => {
    if (!user || !session) {
      setStatus({
        subscribed: false,
        isTrialing: false,
        interval: null,
        amount: null,
        subscriptionEnd: null,
        trialEnd: null,
        trialEligible: null,
      });
      setLoading(false);
      return;
    }

    try {
      setError(null);
      const { data, error: fnError } = await invokeApi('check-subscription', {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (fnError) {
        throw new Error(fnError.message);
      }

      if (data.error) {
        throw new Error(data.error);
      }

      setStatus({
        subscribed: data.subscribed,
        isTrialing: data.is_trialing || false,
        interval: data.interval || null,
        amount: data.amount,
        subscriptionEnd: data.subscription_end,
        trialEnd: data.trial_end || null,
        trialEligible: typeof data.trial_eligible === 'boolean' ? data.trial_eligible : null,
      });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to check subscription';
      setError(errorMessage);
      console.error('Subscription check error:', errorMessage);
    } finally {
      setLoading(false);
    }
  }, [user, session]);

  useEffect(() => {
    checkSubscription();

    // Auto-refresh every 60 seconds as fallback
    const interval = setInterval(checkSubscription, 60000);
    return () => clearInterval(interval);
  }, [checkSubscription]);

  // Realtime listener for profile subscription status changes
  useEffect(() => {
    if (!user) {
      return;
    }

    // Subscribe to profile changes for this user
    const channel = supabase
      // Each effect owns a fresh channel, including overlapping hook instances
      // and remounts while an older channel is still being removed.
      .channel(`profile-subscription-${user.id}-${crypto.randomUUID()}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'profiles',
          filter: `id=eq.${user.id}`,
        },
        () => {
          // Immediately refresh subscription status when profile changes
          checkSubscription();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [user, checkSubscription]);

  const createCheckout = async (interval: PricingInterval) => {
    if (!session) {
      throw new Error('You must be logged in to subscribe');
    }

    const { data, error: fnError } = await invokeApi('create-checkout', {
      body: { interval },
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
    });

    if (fnError) {
      throw new Error(fnError.message);
    }

    if (data.error) {
      throw new Error(data.error);
    }

    return data.url;
  };

  const openCustomerPortal = async () => {
    if (!session) {
      throw new Error('You must be logged in to manage your subscription');
    }

    const { data, error: fnError } = await invokeApi('customer-portal', {
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
    });

    if (fnError) {
      throw new Error(fnError.message);
    }

    if (data.error) {
      throw new Error(data.error);
    }

    return data.url;
  };

  const trialOffer = resolveTrialOffer({
    signedIn: !!user,
    loading,
    failed: error !== null,
    trialEligible: status.trialEligible,
  });

  return {
    ...status,
    trialOffer,
    loading,
    error,
    checkSubscription,
    createCheckout,
    openCustomerPortal,
  };
};
