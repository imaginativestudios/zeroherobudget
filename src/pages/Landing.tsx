import { LegalFooterNotice } from '@/components/LegalFooterNotice';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { AuthModal } from '@/components/AuthModal';
import { Logo } from '@/components/Logo';
import { SEO } from '@/components/SEO';
import { DeviceMockups } from '@/components/DeviceMockups';
import { ArrowRight, Shield, TrendingDown, Target, Heart, Zap, Sprout, ChevronRight, PlayCircle, Building2, CreditCard, Lock } from 'lucide-react';
import { loadDemoData } from '@/lib/demoDataLoader';
import { useToast } from '@/hooks/use-toast';
import { ScrollCue } from '@/components/ScrollCue';
import { ProductHuntBadge } from '@/components/ProductHuntBadge';
import { motion } from 'framer-motion';

export default function Landing() {
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('signup');
  const navigate = useNavigate();
  const { toast } = useToast();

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
      description: 'Your first goal: A $1,000 emergency fund. This safety net protects 80% of people from falling back into debt.',
    },
    {
      icon: Zap,
      title: 'Prices in hours, not just dollars',
      description: 'We calculate the true cost of purchases—in hours of work, not just dollars.',
    },
    {
      icon: Sprout,
      title: 'Growth Over Guilt',
      description: 'Over budget one month? That is data, not a verdict. We show you what changed and what to do next.',
    },
  ];

  // The four steps shown in the 'How it works' section
  const howItWorksSteps = [
    {
      level: 1,
      title: 'Establish Your Budget',
      quote: 'You cannot plan what you have not written down.',
      milestones: [
        'Complete onboarding',
        'Log your first month of transactions',
        'Set spending categories',
      ],
    },
    {
      level: 2,
      title: 'Build Your Starter Fund',
      quote: 'Build the safety net before you attack the debt.',
      milestones: [
        'Save $1,000 emergency fund',
        'Maintain consistent tracking',
        'Build your safety net',
      ],
    },
    {
      level: 3,
      title: 'Eliminate Consumer Debt',
      quote: 'Clearing debt frees up money every single month.',
      milestones: [
        'Pay off your first debt',
        'Maintain momentum',
        'Build lasting habits',
      ],
    },
    {
      level: 4,
      title: 'Financial Freedom',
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
        title="Zero Hero: AI Debt Coach and Debt Payoff Planner"
        description="Pay off debt with a plan. Zero Hero drafts your budget, picks snowball or avalanche, and shows your debt-free date. Budgeting is free."
        path="/"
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
        {/* Hero Section */}
        {/* Bottom padding reserves room for the absolutely positioned ScrollCue so
            centered hero content can never sit underneath it on short viewports. */}
        <section className="relative min-h-screen flex items-center justify-center overflow-x-hidden pt-6 pb-24">
          {/* Solid Gradient Background */}
          <div className="absolute inset-0 bg-gradient-to-br from-primary via-primary-light to-primary-dark">
            {/* Subtle decorative elements for visual depth */}
            <div className="absolute top-20 left-10 w-72 h-72 bg-white/5 rounded-full blur-3xl" />
            <div className="absolute bottom-20 right-10 w-96 h-96 bg-accent/10 rounded-full blur-3xl" />
          </div>

          {/* Hero Content */}
          <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            {/* Logo - Focal Point */}
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="mb-4 sm:mb-6 md:mb-8 flex justify-center"
            >
              <Logo className="h-12 xs:h-16 sm:h-24 md:h-32 lg:h-40 w-auto max-w-[90vw]" />
            </motion.div>

            {/* Headline - THE MANIFESTO */}
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="text-2xl xs:text-3xl sm:text-4xl md:text-5xl lg:text-6xl xl:text-7xl font-bold text-white mb-4 sm:mb-6 leading-tight"
            >
              From Balances Due to a More Balanced You
            </motion.h1>

            <p className="text-sm sm:text-base md:text-lg font-normal text-primary-foreground mb-4 max-w-3xl mx-auto px-2">
              Zero Hero is an AI debt coach that drafts your budget, picks your payoff order and shows your debt-free date.
            </p>

            {/* Subheadline */}
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.4 }}
              className="text-sm sm:text-base md:text-lg lg:text-xl text-white/90 mb-6 sm:mb-8 max-w-3xl mx-auto px-2"
            >
              Budgeting is free. Bank linking is $10/month or $99/year after a 7-day free trial.{' '}
              <Link to="/pricing" className="text-sm font-medium text-white underline underline-offset-4 hover:text-white/80 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
                See pricing
              </Link>
            </motion.p>

            {/* CTA Buttons */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.6 }}
              className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center mb-3 px-2"
            >
              <Button
                size="lg"
                variant="inverse"
                className="text-sm sm:text-base md:text-lg px-6 sm:px-8 h-11 sm:h-12"
                onClick={startForFree}
              >
                Get Started Free
                <ArrowRight className="ml-2 h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
              </Button>
              <Button
                size="lg"
                variant="inverse-outline"
                className="text-sm sm:text-base md:text-lg px-6 sm:px-8 h-11 sm:h-12"
                onClick={() => openAuth('login')}
              >
                Sign In
              </Button>
            </motion.div>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.65 }}
              className="text-white/80 text-xs sm:text-sm max-w-xl mx-auto px-2 mb-8 sm:mb-12"
            >
              New here? Get Started Free sets up your plan step by step. Already have an account? Sign In.
            </motion.p>

            {/* Demo entry -- deliberately its own row rather than a third button
                in the one above, which would crowd the hero at small widths. */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.7 }}
              className="flex flex-col items-center gap-1.5 mb-8 sm:mb-12 px-2"
            >
              <Button
                variant="link"
                onClick={exploreDemo}
                className="text-white underline min-h-[44px] px-3 py-2 text-sm sm:text-base font-medium"
              >
                <PlayCircle className="mr-2 h-4 w-4" aria-hidden="true" />
                Explore the demo first
              </Button>
              <span className="text-white/80 text-xs sm:text-sm">
                No account needed. Real numbers, nothing to set up.
              </span>
            </motion.div>

            {/* Trust Badges */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.8 }}
              className="flex flex-wrap justify-center gap-3 sm:gap-4 md:gap-6 text-white text-xs sm:text-sm"
            >
              <Link to="/data-privacy" className="flex items-center gap-1.5 sm:gap-2 underline-offset-4 hover:underline rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
                <Shield className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
                <span>Privacy &amp; data controls</span>
              </Link>
              <div className="flex items-center gap-1.5 sm:gap-2">
                <TrendingDown className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
                <span>Proven Debt Strategies</span>
              </div>
              <div className="flex items-center gap-1.5 sm:gap-2">
                <Target className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
                <span>Track Every Dollar</span>
              </div>
            </motion.div>

            {/* Product Hunt launch badge */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 1 }}
              className="mt-4 flex justify-center"
            >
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

            <div className="grid md:grid-cols-3 gap-6 sm:gap-8 max-w-6xl mx-auto">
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
                See It In Action
              </h2>
              <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto">
                Manage your finances from any device. Beautiful, intuitive, and designed for clarity.
              </p>
            </div>

            <div className="max-w-5xl mx-auto [&>div]:flex-wrap sm:[&>div]:flex-nowrap">
              <DeviceMockups />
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
                  <p className="text-sm sm:text-base text-muted-foreground">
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
        <section className="py-12 sm:py-16 md:py-24 bg-gradient-to-br from-primary to-primary-light text-primary-foreground">
          <div className="container mx-auto px-4 sm:px-6 text-center">
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-2xl xs:text-3xl sm:text-4xl md:text-5xl font-bold mb-4 sm:mb-6"
            >
              Ready to Take Control?
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
              className="text-sm sm:text-base md:text-lg lg:text-xl mb-8 sm:mb-12 text-white/90 max-w-2xl mx-auto px-2"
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

            <p className="mt-4 text-xs sm:text-sm text-white/90">
              Or{' '}
              <button
                onClick={exploreDemo}
                className="underline hover:text-white transition-colors font-medium"
              >
                explore the demo
              </button>{' '}
              without an account.
            </p>

            <p className="mt-6 sm:mt-8 text-xs sm:text-sm text-white/90">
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
