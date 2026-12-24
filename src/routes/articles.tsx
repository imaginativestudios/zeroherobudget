import { createFileRoute, Link } from '@tanstack/react-router';
import { ArrowRight, Home } from 'lucide-react';
import { Logo } from '@/components/Logo';
import { SEO } from '@/components/SEO';
import { Button } from '@/components/ui/button';
import { articles } from '@/lib/articles';
import { PUBLIC_ROUTE_META } from '@/lib/publicRouteMeta';

export const Route = createFileRoute('/articles')({
  head: () => ({
    meta: [
      { title: PUBLIC_ROUTE_META['/articles'].title },
      { name: 'description', content: PUBLIC_ROUTE_META['/articles'].description },
      { property: 'og:title', content: PUBLIC_ROUTE_META['/articles'].title },
      { property: 'og:description', content: PUBLIC_ROUTE_META['/articles'].description },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
  }),
  component: Articles,
});

function Articles() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SEO {...PUBLIC_ROUTE_META['/articles']} path="/articles" />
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
        <header className="space-y-4">
          <h1 className="text-3xl font-bold lg:text-4xl">Articles</h1>
          <p className="text-lg text-muted-foreground">Plain-language guides and real stories about paying off debt.</p>
        </header>
        <ul className="space-y-8">
          {[...articles].sort((a, b) => b.date.localeCompare(a.date)).map((article) => (
            <li key={article.path}>
              <article className="space-y-4 rounded-xl border border-border bg-white p-6 dark:bg-card lg:p-8" aria-label={article.title}>
                <p className="text-sm font-medium text-primary">{article.label}</p>
                <h2 className="text-2xl font-semibold">{article.title}</h2>
                <p className="leading-relaxed text-muted-foreground">{article.summary}</p>
                <p className="text-sm text-muted-foreground"><time dateTime={article.date}>{article.displayDate}</time></p>
                <Link to={article.path} className="inline-flex min-h-11 items-center rounded font-medium text-primary underline underline-offset-4 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary">
                  Read the article<ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                </Link>
              </article>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}