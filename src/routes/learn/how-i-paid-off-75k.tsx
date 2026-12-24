import { createFileRoute, Link } from '@tanstack/react-router';
import { ArrowRight, Home } from 'lucide-react';
import { Logo } from '@/components/Logo';
import { SEO } from '@/components/SEO';
import { Button } from '@/components/ui/button';
import { PUBLIC_ROUTE_META } from '@/lib/publicRouteMeta';

export const Route = createFileRoute('/learn/how-i-paid-off-75k')({
  head: () => ({
    meta: [
      { title: PUBLIC_ROUTE_META['/learn/how-i-paid-off-75k'].title },
      { name: 'description', content: PUBLIC_ROUTE_META['/learn/how-i-paid-off-75k'].description },
      { property: 'og:title', content: PUBLIC_ROUTE_META['/learn/how-i-paid-off-75k'].title },
      { property: 'og:description', content: PUBLIC_ROUTE_META['/learn/how-i-paid-off-75k'].description },
      { property: 'og:type', content: 'article' },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
  }),
  component: FounderStory,
});

function FounderStory() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SEO {...PUBLIC_ROUTE_META['/learn/how-i-paid-off-75k']} path="/learn/how-i-paid-off-75k" />
      <header className="border-b border-border">
        <div className="mx-auto flex min-h-20 max-w-6xl flex-wrap items-center justify-between gap-4 px-4 lg:px-8">
          <Link to="/" aria-label="Zero Hero home" className="rounded focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary">
            <Logo variant="dark" className="h-8 dark:hidden" />
            <Logo className="hidden h-8 dark:block" />
          </Link>
          <Button asChild variant="outline" className="min-h-11"><Link to="/"><Home className="mr-2 h-4 w-4" aria-hidden="true" />Home</Link></Button>
        </div>
      </header>
      <main className="mx-auto max-w-4xl space-y-12 px-4 py-12 lg:px-8">
        <article className="space-y-12">
          <header className="space-y-4">
            <p className="text-sm font-medium text-primary">Founder story</p>
            <h1 className="text-3xl font-bold lg:text-4xl">How I paid off $75K of debt in four years</h1>
            <p className="text-sm text-muted-foreground">By Gina Bartley, founder of Zero Hero · <time dateTime="2027-01-01">January 1, 2027</time></p>
            <p className="text-sm text-muted-foreground">Educational information, not personalized financial, legal, or tax advice.</p>
          </header>
          <div className="space-y-6 leading-relaxed text-muted-foreground" data-testid="founder-story-body">
            <p>In 2008 I was in serious financial trouble. The problem was I didn't know it yet.</p>
            <p>I was running a photography studio in Chicago, and it was doing really well. I had just built out a storefront. The year before, I photographed more than 33 weddings, won awards and had my images printed in top wedding magazines. I was also pregnant with my son. I set up a pack n play in the studio and pictured him napping peacefully while I worked. I had no idea what I was in for.</p>
            <p>Then the recession hit. High-end photography is a luxury, and couples actually started putting their weddings on hold. At the same time I was struggling with severe postpartum anxiety and depression. I didn't know that's what it was. I just thought I had lost my mind, and I was afraid someone would find out and take my son away.</p>
            <p>I was the breadwinner, and I was caring for my son full time during the day because we couldn't afford daycare. So I kept drawing a salary from the business to cover our rent and living expenses.</p>
            <p>By 2010 I was doing half the weddings I used to, and the new studio cost more than it brought in. I had always said I would keep the business going unless it started to hurt my family. There was no doubt we were losing more than we were making, and it had gone on too long. So I made the hard decision to close the storefront and get a 9 to 5 job again.</p>
            <p>I was lucky enough to become Manager of Creative Services at a beautiful library in the suburbs. Libraries have always been my safe place, and that's where I slowly started to heal. I finally got treatment for my postpartum symptoms and felt worlds better.</p>
            <p>And I had every book I could ever want right outside my office. I read everything I could find about financial literacy, debt and budgeting. One of those books said to add up every debt, so I would know exactly where I stood.</p>
            <p>So I did. Student loans, car payments, and the debt I ran up paying myself a salary when the business wasn't making money. It came to more than $75K.</p>
            <p>That's when I started to hustle. I worked full time at the library and photographed weddings and portraits on the weekends. Every extra dollar went to the debt. I learned the debt snowball and the debt avalanche, and I switched between them depending on what I needed, a quick win or less interest.</p>
            <p>It took four years. And then it was gone.</p>
            <p>It wasn't easy, and the tools were a big part of why. I cobbled together my own Excel spreadsheets to work out my payoff dates, and I used Mint for budgeting. Mint doesn't exist anymore. Ever since, I've looked for one app that does all of it and that we would actually stick to.</p>
            <p>I've spent more than ten years designing products for financial institutions. So I built the tool I wish I'd had back then. Zero Hero drafts your budget, builds your snowball or avalanche plan, and shows you the date you'll be debt free. Its AI coach is focused on one thing, helping you get out of consumer debt.</p>
            <p>If you're starting 2027 with a balance that feels too big, I want you to know it can be done. Start where I did. Add it all up, then find your date. The free debt payoff calculator is at zeroherobudget.com/debt-payoff-calculator, and you don't need to sign up.</p>
            <p>From balances due to a more balanced you.</p>
          </div>
          <section aria-labelledby="next-heading" className="space-y-6 border-t border-border pt-12">
            <h2 id="next-heading" className="text-2xl font-semibold">See your own debt-free date</h2>
            <Button asChild size="lg" className="min-h-11"><Link to="/debt-payoff-calculator">Find your debt-free date<ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" /></Link></Button>
            <p><Link to="/learn/debt-strategies" className="inline-flex min-h-11 items-center rounded font-medium text-primary underline underline-offset-4 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary">Snowball vs. avalanche</Link></p>
          </section>
        </article>
      </main>
    </div>
  );
}