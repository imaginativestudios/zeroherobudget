import { LegalFooterNotice } from '@/components/LegalFooterNotice';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { AuthModal } from '@/components/AuthModal';
import { Logo } from '@/components/Logo';
import { SEO } from '@/components/SEO';
import { PUBLIC_ROUTE_META } from '@/lib/publicRouteMeta';
import { ArrowRight, Shield, TrendingDown, Heart, Zap, Sprout, ChevronRight, PlayCircle, Building2, CreditCard, Lock, EyeOff } from 'lucide-react';
import { loadDemoData } from '@/lib/demoDataLoader';
import { useToast } from '@/hooks/use-toast';
import { ScrollCue } from '@/components/ScrollCue';
import { ProductHuntBadge } from '@/components/ProductHuntBadge';
import { DemoVideoPreview } from '@/components/DemoVideoPreview';
import heroPhoto from '@/assets/product/home-evening-glass.webp.asset.json';
import { motion, useReducedMotion } from 'framer-motion';

export default function Landing() {
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('signup');
  const navigate = useNavigate();
  const { toast } = useToast();
  const reducedMotion = useReducedMotion();
  const heroMotion = {
    initial: reducedMotion ? false as const : { opacity: 0, y: 12 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.18 },
  };
  const heroLink = 'inline-flex min-h-11 items-center justify-center rounded-sm text-primary-foreground underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-foreground';

  // The demo was reachable only from inside /dashboard, which redirects
  // unauthenticated visitors to /auth -- so there was no way in from here, and
  // a visitor's only options were a five-step signup or leaving. This drops
  // them straight into a populated dashboard; loadDemoData() seeds the profile,
  // income, debts, transactions and accounts, so no onboarding is needed.
  const exploreDemo = () => {
    const result = loadDemoData();
    if (result.loaded) {
      navigate('/dashboard');
      return;
    }
    toast({
      title: 'Demo not available',
      description: result.summary,
      variant: 'destructive',
    });
  };

  const openAuth = (mode: 'login' | 'signup') => {
    setAuthMode(mode);
    setAuthModalOpen(true);
  };

  const startForFree = () => {
    navigate('/onboarding');
  };

  const principles = [
    {
      icon: Heart,
      title: 'Your emergency fund first',
      description: "Your first goal: a $1,000 emergency fund, so a surprise bill doesn't send you back to the credit card.",
    },
    {
      icon: Zap,
      title: 'Prices in hours, not just dollars',
      description: 'We show the true cost of purchases in hours of work, not just dollars.',
    },
    {
      icon: Sprout,
      title: 'Growth over guilt',
      description: 'Over budget one month? That is data, not a verdict. We show you what changed and what to do next.',
    },
  ];

  // The four steps shown in the 'How it works' section
  const howItWorksSteps = [
    {
      level: 1,
      title: 'Establish your budget',
      quote: 'You cannot plan what you have not written down.',
      milestones: [
        'Add your income and debts, about two minutes',
        'See your payoff order and debt-free date',
        'Log transactions as the month goes',
      ],
    },
    {
      level: 2,
      title: 'Build your starter fund',
      quote: 'Build the safety net before you attack the debt.',
      milestones: [
        'Save $1,000 emergency fund',
        'Maintain consistent tracking',
        'Build your safety net',
      ],
    },
    {
      level: 3,
      title: 'Eliminate consumer debt',
      quote: 'Clearing debt frees up money every single month.',
      milestones: [
        'Pay off your first debt',
        'Maintain momentum',
        'Build lasting habits',
      ],
    },
    {
      level: 4,
      title: 'Financial freedom',
      quote: 'The goal is choosing how you spend your time.',
      milestones: [
        'All consumer debts eliminated',
        'Full emergency fund (3-6 months)',
        'You own your time',
      ],
    },
  ];

  // The four data-handling points shown before the closing CTA. Each line
  // restates a promise the Privacy Policy already makes; nothing here adds a
  // new claim.
  const privacyPromises = [
    {
      icon: Building2,
      text: 'Your bank login stays with Plaid. We never see your bank username, password or full account numbers.',
    },
    {
      icon: CreditCard,
      text: 'Payments run through Stripe. We never see your full card number.',
    },
    {
      icon: Lock,
      text: 'Every connection is encrypted, and your synced data is locked to your account.',
    },
    {
      icon: Shield,
      text: 'We never sell your data. Your budgets and debts stay in your browser, and you can export or delete your data anytime.',
    },
  ];

  return (
    <>
      <SEO
        {...PUBLIC_ROUTE_META['/']} path="/"
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'SoftwareApplication',
          name: 'Zero Hero',
          applicationCategory: 'FinanceApplication',
          operatingSystem: 'Web',
          url: 'https://zeroherobudget.com',
          offers: [
            { '@type': 'Offer', name: 'Free', price: 0, priceCurrency: 'USD' },
            {
              '@type': 'Offer', name: 'Premium', price: 10, priceCurrency: 'USD',
              priceSpecification: {
                '@type': 'UnitPriceSpecification', price: 10, priceCurrency: 'USD',
                unitText: 'month', billingDuration: 'P1M',
              },
            },
          ],
        }}
      />
      <div className="min-h-screen bg-gradient-to-br from-background via-secondary to-background">
        <header className="relative flex bg-primary-dark text-primary-foreground [&_button]:duration-200 [&_button]:transition-[opacity,transform] h-14 items-center justify-between border-b border-primary-foreground/[0.14] px-5 md:h-16 md:px-10 lg:h-[72px] lg:px-[72px]">
          <Logo className="h-5 w-auto md:h-6 lg:h-7" />
          <nav aria-label="Main" className="flex items-center gap-8">
            <Link to="/pricing" className={`${heroLink} hidden text-base font-medium no-underline md:inline-flex`}>Pricing</Link>
            <Button
              variant="inverse-outline"
              onClick={() => openAuth('login')}
              className="h-11 border-0 px-0 text-base font-semibold text-primary-foreground underline underline-offset-4 hover:bg-transparent hover:text-primary-foreground focus-visible:ring-primary-foreground md:border md:border-primary-foreground md:px-6 md:no-underline md:hover:bg-primary-foreground md:hover:text-primary-dark"
            >
              Sign In
            </Button>
          </nav>
        </header>
        <main>
        {/* Hero Section */}
        {/* Desktop: copy in the left half, photo filling the right half at full height.
            Below lg the same photo sits in the flow as a full-width band after the main button. */}
        <section aria-label="Welcome to Zero Hero" className="relative overflow-hidden bg-primary-dark text-primary-foreground lg:min-h-[calc(100vh-4.5rem)] [&_button]:duration-200 [&_button]:transition-[opacity,transform]">
          <div className="relative flex flex-col px-5 pt-12 text-center md:px-10 md:pt-16 lg:min-h-[calc(100vh-4.5rem)] lg:w-1/2 lg:justify-center lg:py-12 lg:pl-10 lg:pr-8 lg:text-left xl:pl-[72px] xl:pr-12">
            <motion.h1 {...heroMotion} className="mx-auto max-w-[960px] text-[34px] font-semibold leading-[1.08] md:text-[56px] md:tracking-[-1px] lg:mx-0 lg:text-[40px] xl:text-[48px] 2xl:text-[60px]">
              From balances due to{' '}<br />a more balanced you.
            </motion.h1>
            <motion.p {...heroMotion} className="mx-auto mt-4 max-w-[720px] text-[17px] font-normal leading-[1.5] text-primary-foreground/90 md:max-w-[600px] md:text-[19px] lg:mx-0 lg:max-w-[560px] lg:text-[17px] xl:text-[19px]">
              Zero Hero is an AI debt coach that drafts your budget, picks your payoff order and shows your debt-free date.
            </motion.p>

            {/* The two starting paths as one pair: sign up first, demo second. */}
            <motion.div {...heroMotion} className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:flex-wrap sm:justify-center lg:justify-start">
              <Button
                size="lg"
                variant="inverse"
                className="h-14 sm:h-14 w-full rounded-xl bg-primary-foreground px-8 text-lg font-semibold text-primary-dark hover:bg-primary-foreground hover:text-primary-dark hover:-translate-y-0.5 motion-reduce:hover:translate-y-0 focus-visible:ring-primary-dark sm:w-auto lg:px-5 lg:text-base xl:px-8 xl:text-lg"
                onClick={startForFree}
              >
                Get Started Free
                <ArrowRight className="ml-2 h-5 w-5" aria-hidden="true" />
              </Button>
              <Button
                size="lg"
                variant="inverse-outline"
                onClick={exploreDemo}
                className="h-14 sm:h-14 w-full rounded-xl border border-primary-foreground/60 px-8 text-lg font-semibold text-primary-foreground hover:border-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground hover:-translate-y-0.5 motion-reduce:hover:translate-y-0 focus-visible:ring-primary-foreground sm:w-auto lg:px-5 lg:text-base xl:px-8 xl:text-lg"
              >
                <PlayCircle className="mr-2 h-5 w-5" aria-hidden="true" />
                Explore the demo
              </Button>
            </motion.div>
            <p className="mx-auto mt-3 max-w-[560px] text-[14px] font-normal leading-[1.5] text-primary-foreground/80 lg:mx-0">
              Free to start, with guided setup. The demo uses sample data, no sign-up needed.
            </p>
            <p data-testid="us-only-notice" className="mx-auto mt-1 max-w-[560px] text-[14px] font-normal leading-[1.5] text-primary-foreground/80 lg:mx-0">
              Zero Hero accounts are US only for now. Anyone can use the free{' '}
              <Link to="/debt-payoff-calculator" className="text-primary-foreground underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground rounded-sm">
                debt calculator
              </Link>{' '}
              and the{' '}
              <button type="button" onClick={exploreDemo} className="text-primary-foreground underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground rounded-sm">
                demo
              </button>
              .
            </p>

            <motion.div {...heroMotion} aria-label="Data protection" role="region" className="mx-auto mt-8 flex w-full max-w-[656px] flex-wrap items-center justify-center gap-x-6 gap-y-1 text-sm font-medium lg:mx-0 lg:mt-10 lg:max-w-[560px] lg:justify-start">
              {[
                { icon: Lock, text: 'Your bank login stays with Plaid' },
                { icon: Shield, text: 'Encrypted connection' },
                { icon: EyeOff, text: 'We never sell your data' },
              ].map(({ icon: Icon, text }) => (
                <div key={text} className="flex items-center gap-2 py-1">
                  <Icon className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                  <span>{text}</span>
                </div>
              ))}
              <Link to="/data-privacy" className={`${heroLink} font-semibold`}>
                How we protect your data
              </Link>
            </motion.div>

            {/* The price stays up front, as one quiet line instead of a card. */}
            <motion.div {...heroMotion} role="region" aria-label="Plan pricing" className="mx-auto mt-2 flex w-full max-w-[656px] flex-wrap items-center justify-center gap-x-2 text-sm text-primary-foreground/80 lg:mx-0 lg:max-w-[560px] lg:justify-start">
              <span>Budgeting and payoff plan</span>
              <span className="font-semibold text-primary-foreground">Free</span>
              <span className="whitespace-nowrap"><span aria-hidden="true">·</span>{' '}Bank linking</span>
              <span className="whitespace-nowrap font-semibold text-primary-foreground">$10/mo or $99/yr</span>
              <span>after a 7-day free trial</span>
              <Link to="/pricing" className={`${heroLink} ml-2 font-semibold`}>See pricing</Link>
              <span className="basis-full text-center lg:text-left">Card required for trial. Cancel before day 7 and you won't be charged.</span>
            </motion.div>

            <motion.div {...heroMotion} className="mt-4 flex justify-center lg:justify-start">
              <ProductHuntBadge theme="dark" />
            </motion.div>

            {/* Below lg the photo closes the section, after all the copy and actions. */}
            <motion.div {...heroMotion} className="relative -mx-5 mt-10 aspect-[4/3] md:-mx-10 md:mt-12 md:aspect-[3/2] lg:absolute lg:inset-y-0 lg:left-full lg:m-0 lg:aspect-auto lg:w-full">
              <img
                src={heroPhoto.url}
                alt="A woman on her sofa in the evening with the Zero Hero dashboard open on her laptop"
                width={1152}
                height={1440}
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover object-[center_35%] md:object-[center_30%] lg:object-center"
              />
              {/* Small screens keep a soft top blend; desktop uses a clean split at the halfway point. */}
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-primary-dark to-transparent lg:hidden" />
            </motion.div>
          </div>
          {/* Centers the scroll cue across the full hero, and keeps it out of the way on short desktop screens. */}
          <div className="pointer-events-none absolute inset-y-0 left-0 w-full lg:[@media(max-height:899px)]:hidden">
            <ScrollCue targetId="principles-section" />
          </div>
        </section>

        {/* Principles Section */}
        <section id="principles-section" className="py-16 sm:py-24 bg-background/80 backdrop-blur-sm">
          <div className="container mx-auto px-4 sm:px-6">
            <div className="text-center mb-12 sm:mb-16">
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-4 text-foreground">
                What Zero Hero believes
              </h2>
              <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto">
                Three principles behind every number we show you
              </p>
            </div>

            <div className="grid gap-6 sm:gap-8 max-w-6xl mx-auto md:max-w-2xl lg:max-w-6xl lg:grid-cols-3">
              {principles.map((principle, idx) => (
                <motion.div
                  key={idx}
                  initial={reducedMotion ? false : { y: 12 }}
                  whileInView={{ y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.18, delay: reducedMotion ? 0 : idx * 0.04 }}
                  className="bg-card border border-border rounded-xl p-6 sm:p-8 hover:shadow-royal transition-all duration-300 hover:scale-[1.02]"
                >
                  <principle.icon className="w-10 h-10 sm:w-12 sm:h-12 text-primary mb-4" aria-hidden="true" />
                  <h3 className="text-xl sm:text-2xl font-bold mb-3 text-card-foreground">
                    {principle.title}
                  </h3>
                  <p className="text-muted-foreground text-sm sm:text-base">
                    {principle.description}
                  </p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="py-16 sm:py-24 bg-secondary overflow-x-clip">
          <div className="container mx-auto px-4 sm:px-6">
            <div className="text-center mb-12 sm:mb-16">
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-4 text-foreground">
                How it works
              </h2>
              <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto">
                Four steps, in order
              </p>
            </div>

            {/* Vertical Timeline */}
            <div className="max-w-3xl mx-auto relative">
              {/* Timeline Line */}
              <div className="absolute left-4 sm:left-1/2 top-0 bottom-0 w-0.5 bg-primary/30 transform sm:-translate-x-1/2" />

              {howItWorksSteps.map((level, idx) => (
                <motion.div
                  key={level.level}
                  initial={reducedMotion ? false : { x: idx % 2 === 0 ? -12 : 12 }}
                  whileInView={{ x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.18, delay: reducedMotion ? 0 : idx * 0.04 }}
                  className={`relative flex items-start gap-4 sm:gap-8 mb-8 sm:mb-12 ${
                    idx % 2 === 0 ? 'sm:flex-row' : 'sm:flex-row-reverse'
                  }`}
                >
                  {/* Timeline Node */}
                  <div className="absolute left-4 sm:left-1/2 w-8 h-8 bg-primary rounded-full border-4 border-background transform -translate-x-1/2 flex items-center justify-center z-10">
                    <span className="text-primary-foreground font-bold text-xs">{level.level}</span>
                  </div>

                  {/* Content Card */}
                  <div
                    className={`min-w-0 flex-1 ml-12 sm:flex-none sm:ml-0 sm:w-[calc(50%-2rem)] bg-card border border-border rounded-xl p-5 sm:p-6 ${
                      idx % 2 === 0 ? 'sm:mr-auto sm:text-right' : 'sm:ml-auto sm:text-left'
                    }`}
                  >
                    <h3 className="text-lg sm:text-xl font-bold text-card-foreground mb-1">
                      Step {level.level}: {level.title}
                    </h3>
                    <p className="text-accent font-normal text-sm mb-3">
                      "{level.quote}"
                    </p>
                    <ul className={`space-y-1.5 text-sm text-muted-foreground ${
                      idx % 2 === 0 ? 'sm:text-right' : 'sm:text-left'
                    }`}>
                      {level.milestones.map((milestone, mIdx) => (
                        <li key={mIdx} className={`flex items-center gap-2 ${
                          idx % 2 === 0 ? 'sm:flex-row-reverse' : ''
                        }`}>
                          <ChevronRight className="h-3 w-3 text-primary flex-shrink-0" />
                          <span>{milestone}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Inline product demo */}
        <section className="py-16 sm:py-24 bg-background/80 backdrop-blur-sm">
          <div className="container mx-auto px-4 sm:px-6">
            <div className="text-center mb-12 sm:mb-16">
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-4 text-foreground">
                See it in action
              </h2>
              <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto">
                Manage your finances from any device. Beautiful, intuitive, and designed for clarity.
              </p>
            </div>

            <div className="mx-auto max-w-5xl">
              <DemoVideoPreview />
            </div>
            <div className="mt-8 text-center">
              <Button asChild variant="outline" className="h-auto min-h-11 max-w-full whitespace-normal py-3 text-base">
                <Link to="/debt-payoff-calculator">
                  Try the free debt snowball and avalanche calculator
                  <ArrowRight className="ml-2 h-4 w-4 shrink-0" aria-hidden="true" />
                </Link>
              </Button>
              <p className="mt-3 text-sm text-muted-foreground">Compare your payoff plans. No sign-up or bank login needed.</p>
            </div>
          </div>
        </section>

        {/* Data handling Section -- testers asked what happens to their
            financial information, so the answer sits on the page itself. */}
        <section className="py-16 sm:py-24 bg-secondary overflow-x-clip">
          <div className="container mx-auto px-4 sm:px-6">
            <div className="text-center mb-10 sm:mb-14">
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-foreground">
                Your data, handled with care
              </h2>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 sm:gap-6 max-w-4xl mx-auto">
              {privacyPromises.map((promise, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: idx * 0.1 }}
                  className="flex items-start gap-3 sm:gap-4 bg-card border border-border rounded-xl p-5 sm:p-6"
                >
                  <promise.icon className="h-6 w-6 sm:h-7 sm:w-7 text-primary flex-shrink-0" aria-hidden="true" />
                  <p className="text-sm sm:text-base text-foreground">
                    {promise.text}
                  </p>
                </motion.div>
              ))}
            </div>

            <div className="text-center mt-8 sm:mt-10">
              <Link
                to="/data-privacy"
                className="inline-flex items-center gap-1.5 min-h-[44px] px-3 text-sm sm:text-base font-medium text-primary underline underline-offset-4 hover:text-primary/80 transition-colors rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                How we protect your data
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        {/* Final CTA Section */}
        <section className="py-12 sm:py-16 md:py-24 bg-primary-dark text-primary-foreground">
          <div className="container mx-auto px-4 sm:px-6 text-center">
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-2xl xs:text-3xl sm:text-4xl md:text-5xl font-bold mb-4 sm:mb-6"
            >
              Ready to take control?
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
              className="text-sm sm:text-base md:text-lg lg:text-xl mb-8 sm:mb-12 text-white max-w-2xl mx-auto px-2"
            >
              Add your debts, see your debt-free date. Takes about two minutes.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 }}
            >
              <Button
                size="lg"
                variant="inverse"
                onClick={startForFree}
                className="text-sm sm:text-base md:text-lg px-6 sm:px-8 py-4 sm:py-6"
              >
                Get Started Free
                <ArrowRight className="ml-2 h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
              </Button>
            </motion.div>

            <p className="mt-4 text-xs sm:text-sm text-white">
              Or{' '}
              <button
                onClick={exploreDemo}
                className="underline hover:text-white transition-colors font-medium"
              >
                explore the demo
              </button>{' '}
              without an account.
            </p>

            <p className="mt-6 sm:mt-8 text-xs sm:text-sm text-white">
              Already have an account?{' '}
              <button
                onClick={() => openAuth('login')}
                className="underline hover:text-white transition-colors font-medium"
              >
                Sign In
              </button>
            </p>
          </div>
        </section>
        </main>

        {/* Footer */}
        <footer className="py-8 bg-background border-t border-border">
          <div className="container mx-auto px-6">
            <div className="flex flex-col md:flex-row justify-center items-center gap-4">
              
              <div className="flex flex-wrap justify-center gap-6 text-sm text-muted-foreground">
                <Link to="/debt-payoff-calculator" className="hover:text-foreground transition-colors">
                  Debt payoff calculator
                </Link>
                <Link to="/learn/debt-strategies" className="hover:text-foreground transition-colors">
                  Snowball vs. avalanche
                </Link>
                <Link to="/pricing" className="hover:text-foreground transition-colors">
                  Pricing
                </Link>
                <Link to="/legal" className="hover:text-foreground transition-colors">
                  Legal
                </Link>
                <Link to="/help" className="hover:text-foreground transition-colors">
                  Support
                </Link>
              </div>

              <ProductHuntBadge theme="light" lazy />
            </div>
            <LegalFooterNotice />
          </div>
        </footer>
      </div>

      <AuthModal open={authModalOpen} onOpenChange={setAuthModalOpen} defaultMode={authMode} />
    </>
  );
}
