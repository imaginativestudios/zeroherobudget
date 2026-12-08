// Stripe pricing configuration. Kept free of other imports so build tooling can read it.
export const STRIPE_PRICES = {
  monthly: {
    priceId: 'price_1T8uXbLOOLpslU1kYziRovGh',
    productId: 'prod_U78pyZd39SBV1J',
    amount: 10,
    interval: 'month' as const,
    label: 'Monthly',
  },
  annual: {
    priceId: 'price_1T8uY7LOOLpslU1kOaOq6kVT',
    productId: 'prod_U78pT2HaHyVVq9',
    amount: 99,
    interval: 'year' as const,
    label: 'Annual',
    savings: 21, // $120 - $99 = $21 saved
    monthlyEquivalent: 8.25,
  },
} as const;
