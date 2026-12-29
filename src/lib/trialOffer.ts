// What a person is told before checkout. Checkout gives the 7-day trial only
// to an email with no past plan, so signed-in wording follows the answer from
// the subscription check and never promises a trial it has not confirmed.
import { STRIPE_PRICES } from './stripePrices';

export type TrialOffer = 'trial' | 'no_trial' | 'unknown';
type Interval = 'monthly' | 'annual';

export function resolveTrialOffer(input: {
  signedIn: boolean;
  loading: boolean;
  failed: boolean;
  trialEligible: boolean | null;
}): TrialOffer {
  // Signed-out visitors see the standard offer.
  if (!input.signedIn) return 'trial';
  if (input.loading || input.failed || input.trialEligible === null) return 'unknown';
  return input.trialEligible ? 'trial' : 'no_trial';
}

const period = (interval: Interval) => (interval === 'annual' ? 'year' : 'month');

export function checkoutButtonLabel(offer: TrialOffer): string {
  if (offer === 'trial') return 'Start 7-day free trial';
  if (offer === 'no_trial') return 'Subscribe';
  return 'Continue to checkout';
}

export function chargeToday(interval: Interval): string {
  const { amount } = STRIPE_PRICES[interval];
  return `You've used your free trial. You'll be charged $${amount} today, then $${amount}/${period(interval)} until you cancel.`;
}

export function checkoutTerms(offer: TrialOffer, interval: Interval): string {
  const { amount } = STRIPE_PRICES[interval];
  if (offer === 'trial') {
    return `Card required to start. Free for 7 days, then $${amount}/${period(interval)}. Cancel before day 7 and you won't be charged.`;
  }
  if (offer === 'no_trial') return chargeToday(interval);
  return `$${amount}/${period(interval)} until you cancel. Checkout shows what you'll pay today before you confirm.`;
}

export function closingLine(offer: TrialOffer): string {
  if (offer === 'trial') return "Start your 7-day free trial today and cancel anytime if it's not right for you.";
  if (offer === 'no_trial') return "You've used your free trial. Subscribe today and cancel anytime if it's not right for you.";
  return "Cancel anytime if it's not right for you.";
}

export function noPlanLine(offer: TrialOffer): string {
  if (offer === 'trial') return "You don't have an active subscription yet. Start your 7-day free trial.";
  if (offer === 'no_trial') return "You don't have an active subscription. You've used your free trial, so you'll be charged when you subscribe.";
  return "You don't have an active subscription yet.";
}

/** The bank-linking card. Its button starts a monthly checkout. */
export function bankLinkOffer(offer: TrialOffer): { heading: string; terms: string; button: string; badge: string } {
  const monthly = STRIPE_PRICES.monthly.amount;
  const annual = STRIPE_PRICES.annual.amount;
  if (offer === 'trial') {
    return {
      heading: 'Link your bank with a 7-day free trial',
      terms: `Free for 7 days, then $${monthly}/month or $${annual}/year. Cancel anytime. Budgeting stays free.`,
      button: 'Start free trial',
      badge: 'Free trial',
    };
  }
  if (offer === 'no_trial') {
    return {
      heading: 'Link your bank with a paid plan',
      terms: `${chargeToday('monthly')} Budgeting stays free.`,
      button: 'Subscribe',
      badge: 'Paid plan',
    };
  }
  return {
    heading: 'Link your bank with a paid plan',
    terms: `$${monthly}/month or $${annual}/year. Cancel anytime. Budgeting stays free.`,
    button: 'Continue to checkout',
    badge: 'Paid plan',
  };
}

export function checklistBankOffer(offer: TrialOffer): { description: string; badge: string } {
  if (offer === 'trial') return { description: 'Included in your 7-day free trial', badge: 'Free trial' };
  if (offer === 'no_trial') return { description: "Needs a paid plan. You've used your free trial", badge: 'Paid plan' };
  return { description: 'Needs a paid plan', badge: 'Paid plan' };
}
