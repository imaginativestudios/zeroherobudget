import { usePriorityLocalStorage } from './usePriorityLocalStorage';
import { useProgressiveLoad, useShouldLoad } from './useProgressiveLoad';
import { useAuth } from './useAuth';
import { v4 as uuidv4 } from 'uuid';

export interface Subscription {
  id: string;
  name: string;
  amount: number;
  billing_cycle: string;
  category?: string | undefined;
  next_billing_date?: string | undefined;
  is_active: boolean;
  user_id: string;
  household_id?: string | undefined;
  created_at: string;
  updated_at: string;
}

export function useLocalSubscriptions(priority: 'critical' | 'secondary' = 'critical') {
  const { user } = useAuth();
  const loadState = useProgressiveLoad();
  const shouldLoad = useShouldLoad(priority, loadState);
  const [subscriptions, setSubscriptions, isLoading] = usePriorityLocalStorage<Subscription[]>('subscriptions', [], priority, shouldLoad);

  const addSubscription = (subscription: Omit<Subscription, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
    const newSubscription: Subscription = {
      ...subscription,
      id: uuidv4(),
      user_id: user?.id || 'anonymous',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    setSubscriptions(prev => [...prev, newSubscription]);
  };

  const updateSubscription = (id: string, updates: Partial<Subscription>) => {
    setSubscriptions(prev => prev.map((subscription) =>
        subscription.id === id
          ? { ...subscription, ...updates, updated_at: new Date().toISOString() }
          : subscription
      )
    );
  };

  const removeSubscription = (id: string) => {
    setSubscriptions(prev => prev.filter((subscription) => subscription.id !== id));
  };

  const getTotalMonthlySpend = (): number => {
    return subscriptions
      .filter((sub) => sub.is_active)
      .reduce((total, sub) => {
        const monthlyAmount = sub.billing_cycle === 'yearly' ? sub.amount / 12 : sub.amount;
        return total + monthlyAmount;
      }, 0);
  };

  return {
    subscriptions,
    isLoading,
    addSubscription,
    updateSubscription,
    removeSubscription,
    getTotalMonthlySpend,
  };
}
