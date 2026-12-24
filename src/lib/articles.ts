export const articles = [
  {
    path: '/learn/how-i-paid-off-75k',
    label: 'Founder story',
    title: 'How I paid off $75K of debt in four years',
    summary: 'Gina Bartley shares how closing her studio, working at a library and photographing weddings on weekends helped her pay off more than $75K in four years.',
    date: '2027-01-01',
    displayDate: 'January 1, 2027',
  },
  {
    path: '/learn/debt-strategies',
    label: 'Debt Strategy',
    title: 'Snowball vs. avalanche',
    summary: 'Compare the smallest-balance-first and highest-interest-first methods to choose a debt payoff plan you can keep.',
    date: '2026-11-16',
    displayDate: 'November 16, 2026',
  },
] as const;

export const founderArticleSchema = {
  '@context': 'https://schema.org',
  '@type': 'Article',
  headline: 'How I paid off $75K of debt in four years',
  author: { '@type': 'Person', name: 'Gina Bartley' },
  datePublished: '2027-01-01',
};