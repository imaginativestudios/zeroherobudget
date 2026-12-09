import { LegalFooterNotice } from '@/components/LegalFooterNotice';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { AuthModal } from '@/components/AuthModal';
import { Logo } from '@/components/Logo';
import { SEO } from '@/components/SEO';
import { PUBLIC_ROUTE_META } from '@/lib/publicRouteMeta';
import { DeviceMockups } from '@/components/DeviceMockups';
import { ArrowRight, Shield, TrendingDown, Target, Heart, Zap, Sprout, ChevronRight, PlayCircle, Building2, CreditCard, Lock, EyeOff } from 'lucide-react';
import { loadDemoData } from '@/lib/demoDataLoader';
import { useToast } from '@/hooks/use-toast';
import { ScrollCue } from '@/components/ScrollCue';
import { ProductHuntBadge } from '@/components/ProductHuntBadge';
import { DemoVideoPreview } from '@/components/DemoVideoPreview';
import heroWide from '@/assets/product/home-evening-wide.webp.asset.json';
import heroLaptop from '@/assets/product/home-evening-laptop.webp.asset.json';
import heroTall from '@/assets/product/home-evening-tall.webp.asset.json';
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
        'Complete onboarding',
        'Log your first month of transactions',
        'Set spending categories',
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
        <section aria-label="Welcome to Zero Hero" className="relative min-h-[calc(100vh-3.5rem)] overflow-hidden bg-primary-dark md:min-h-[calc(100vh-4rem)] lg:flex lg:min-h-[calc(100vh-4.5rem)] lg:items-center text-primary-foreground [&_button]:duration-200 [&_button]:transition-[opacity,transform]">
          {/* Decorative lifestyle photo behind the text; the tint keeps white text at AA. */}
          <picture aria-hidden="true" className="lg:hidden">
            <source media="(max-width: 767px)" srcSet={heroTall.url} />
            <img src={heroWide.url} alt="" width={1792} height={1008} decoding="async" className="absolute inset-0 h-full w-full object-cover object-[70%_center] md:object-center" />
          </picture>
          <div className="absolute inset-0 bg-primary-dark/80 lg:hidden" aria-hidden="true" />



          <div className="relative mx-auto w-full max-w-6xl px-5 pb-24 pt-12 text-center md:px-10 md:pt-16 lg:grid lg:max-w-7xl lg:grid-cols-2 lg:gap-x-12 lg:px-8 lg:pt-12 lg:text-left [&>*]:lg:col-start-1">
            <motion.h1 {...heroMotion} className="mx-auto max-w-[960px] text-[34px] font-bold leading-[1.08] md:text-[56px] md:tracking-[-1px] lg:mx-0 lg:text-[44px] xl:text-[56px]">
              From balances due to{' '}<br />a more balanced you
            </motion.h1>
            <motion.p {...heroMotion} className="mx-auto mt-4 max-w-[720px] text-[17px] font-normal leading-[1.5] md:max-w-[600px] md:text-[19px] lg:mx-0 lg:mt-6 lg:max-w-none">
              Zero Hero is an AI debt coach that drafts your budget, picks your payoff order and shows your debt-free date.
            </motion.p>

            <motion.div {...heroMotion} className="mt-8 flex items-center justify-center lg:justify-start">
              <Button
                size="lg"
                variant="inverse"
                className="h-14 sm:h-14 w-full rounded-xl bg-primary-foreground px-8 text-lg font-semibold text-primary-dark hover:bg-primary-foreground hover:text-primary-dark focus-visible:ring-primary-dark md:w-auto md:px-10 lg:px-8"
                onClick={startForFree}
              >
                Get Started Free
                <ArrowRight className="ml-2 h-5 w-5" aria-hidden="true" />
              </Button>
            </motion.div>
            <p className="mx-auto mt-3 max-w-[720px] text-center text-[14px] font-normal leading-[1.5] text-primary-foreground md:text-[16px] lg:mx-0 lg:text-left">
              Make your own plan with your real numbers. Free to start, with guided setup.
            </p>

            <motion.div {...heroMotion} aria-label="Data protection" role="region" className="mx-auto mt-6 flex w-full flex-col lg:order-1 lg:!col-span-2 gap-0 rounded-xl border border-primary-foreground/20 bg-primary-foreground/[0.07] px-4 py-3 text-left text-sm font-medium md:mt-8 md:max-w-[656px] md:rounded-2xl md:px-6 md:py-4 md:text-base lg:w-fit lg:max-w-none lg:flex-row lg:items-center lg:gap-4 lg:rounded-full lg:px-5 lg:py-3 xl:gap-6 xl:px-6">
              {[
                { icon: Lock, text: 'Your bank login stays with Plaid' },
                { icon: Shield, text: 'Encrypted connection' },
                { icon: EyeOff, text: 'We never sell your data' },
              ].map(({ icon: Icon, text }) => (
                <div key={text} className="flex items-center gap-3 py-1 lg:py-0">
                  <Icon className="h-[18px] w-[18px] shrink-0 text-accent" aria-hidden="true" />
                  <span>{text}</span>
                </div>
              ))}
              <Link to="/data-privacy" className={`${heroLink} relative font-semibold lg:min-h-0 lg:border-l lg:border-primary-foreground/20 lg:pl-4 xl:pl-6 lg:after:absolute lg:after:inset-x-0 lg:after:top-1/2 lg:after:h-11 lg:after:-translate-y-1/2 lg:after:content-['']`}>
                How we protect your data
              </Link>
            </motion.div>

            <motion.div {...heroMotion} className="mt-6 flex justify-center md:mt-8 lg:mt-6 lg:justify-start">
              <Button variant="link" onClick={exploreDemo} className={`${heroLink} w-full px-0 text-[16px] font-semibold hover:text-primary-foreground md:w-auto md:text-[18px]`}>
                <PlayCircle className="h-[18px] w-[18px]" aria-hidden="true" />
                Explore the demo
              </Button>
            </motion.div>
            <p className="mt-3 text-center text-[14px] font-normal leading-[1.5] text-primary-foreground md:text-[16px] lg:mt-1 lg:text-left">
              Look around with sample data. No sign-up needed.
            </p>

            {/* Desktop only: the photo fills the right column beside the copy. */}
            <motion.div {...heroMotion} className="relative hidden lg:!col-start-2 lg:row-span-6 lg:row-start-1 lg:block">
              <img
                src={heroLaptop.url}
                alt="A woman on her sofa in the evening with the Zero Hero dashboard open on her laptop"
                width={1260}
                height={1008}
                decoding="async"
                className="absolute inset-0 h-full w-full rounded-2xl object-cover shadow-2xl"
              />
            </motion.div>

            <motion.div {...heroMotion} role="region" aria-label="Plan pricing" className="mx-auto mt-6 grid w-full max-w-[656px] lg:order-2 lg:!col-span-2 rounded-2xl border border-primary-foreground/[0.32] bg-primary-foreground/[0.07] px-5 py-6 text-left md:mt-8 md:grid-cols-[1fr_1.4fr_auto] md:items-center md:gap-8 md:px-8">
              <div className="flex items-center justify-between border-b border-primary-foreground/[0.32] pb-3 md:block md:border-b-0 md:border-r md:pb-0 md:pr-8">
                <p className="text-sm font-semibold uppercase tracking-[1.2px]">Budgeting</p>
                <p className="text-[17px] font-bold md:mt-1 md:text-[22px]">Free</p>
                <p className="hidden text-sm md:block">Budget and debt plan</p>
              </div>
              <div className="flex items-start justify-between gap-3 pt-3 md:block md:border-r md:border-primary-foreground/[0.32] md:pt-0 md:pr-8">
                <p className="text-sm font-semibold uppercase tracking-[1.2px]">Bank linking</p>
                <div className="text-right md:text-left">
                  <p className="whitespace-nowrap text-[17px] font-bold md:mt-1 md:text-[22px]">$10/mo or $99/yr</p>
                  <p className="text-sm">after a 7-day free trial</p>
                </div>
              </div>
              <Link to="/pricing" className={`${heroLink} mt-4 text-base font-semibold md:mt-0`}>See pricing</Link>
            </motion.div>

            <motion.div {...heroMotion} className="mt-4 flex justify-center lg:order-3 lg:!col-span-2">
              <ProductHuntBadge theme="dark" />
            </motion.div>
          </div>
          <ScrollCue targetId="principles-section" />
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
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: idx * 0.15 }}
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
                  initial={{ opacity: 0, x: idx % 2 === 0 ? -30 : 30 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: idx * 0.1 }}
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

        {/* Demo Section with Device Mockups */}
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

            <div className="mb-12 px-0">
              <DemoVideoPreview />
            </div>

            <div className="max-w-5xl mx-auto [&>div]:flex-wrap sm:[&>div]:flex-nowrap">
              <DeviceMockups />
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
            <div className="flex flex-col md:flex-row justify-between items-center gap-4">
              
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
