import { STRIPE_PRICES } from './stripePrices';

export interface RouteMeta {
  title: string;
  description: string;
}

/**
 * Title and description for every public, indexable page.
 * Pages pass these to <SEO>, and each public route sends them in its HTML head
 * (see publicRouteHead.ts), so link previews on LinkedIn, Facebook and similar
 * describe the page that was shared.
 */
export const PUBLIC_ROUTE_META = {
  '/': {
    title: 'Zero Hero: AI Debt Coach and Debt Payoff Planner',
    description: 'Pay off debt with a plan. Zero Hero drafts your budget, picks snowball or avalanche, and shows your debt-free date. Budgeting is free.',
  },
  '/pricing': {
    title: 'Pricing — Zero Hero',
    description: `Budgeting is free on Zero Hero. Premium adds bank sync for $${STRIPE_PRICES.monthly.amount}/mo or $${STRIPE_PRICES.annual.amount}/yr, with a 7-day free trial. Cancel anytime.`,
  },
  '/debt-payoff-calculator': {
    title: 'Debt Snowball and Avalanche Calculator | Zero Hero',
    description: 'Free debt snowball and avalanche calculator. Compare your debt-free date, payoff time and interest with extra payments. No sign-up or bank login.',
  },
  '/learn/debt-strategies': {
    title: 'Debt Snowball vs. Debt Avalanche: Which Strategy Is Your Path to Freedom? | Zero Hero',
    description: 'Compare debt snowball and avalanche: smallest balance or highest interest first, payment rollover, and how to choose a plan you can keep. Try the free calculator.',
  },
  '/articles': {
    title: 'Articles on Paying Off Debt | Zero Hero',
    description: "Plain-language guides and real stories about paying off debt, from snowball vs. avalanche to how Zero Hero's founder paid off $75K.",
  },
  '/learn/how-i-paid-off-75k': {
    title: 'How I Paid Off $75K of Debt in Four Years | Zero Hero',
    description: "Zero Hero's founder on closing her business, taking a library job, shooting weddings on weekends and paying off more than $75K in four years.",
  },
  '/data-privacy': {
    title: 'Data Privacy FAQ — Zero Hero',
    description: 'Learn how Zero Hero stores and protects your financial data, what syncs with your account, what stays in your browser, and how deletion works.',
  },
  '/help': {
    title: 'Help and Support — Zero Hero',
    description: 'Find answers about setting up Zero Hero, budgets, debt payoff, accounts, data backups, and how to contact support.',
  },
  '/legal': {
    title: 'Legal and Privacy — Zero Hero',
    description: "Understand Zero Hero's privacy practices, terms, payment rules, bank connections, and financial information disclaimer.",
  },
  '/privacy': {
    title: 'Privacy Policy — Zero Hero',
    description: 'Read what data Zero Hero collects, where it is stored, who receives it, and how to access or delete it.',
  },
  '/terms': {
    title: 'Terms of Service — Zero Hero',
    description: 'Read the rules for using Zero Hero, including free features, paid plans, trial terms, cancellation, and your responsibilities.',
  },
} satisfies Record<string, RouteMeta>;

export type PublicRoutePath = keyof typeof PUBLIC_ROUTE_META;
