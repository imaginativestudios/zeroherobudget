import "@/lib/storageFallback";
import { useEffect } from "react";
import {
  HeadContent,
  Link,
  Outlet,
  Scripts,
  createRootRouteWithContext,
  type ErrorComponentProps,
  useRouter,
} from "@tanstack/react-router";
import { QueryClientProvider, type QueryClient } from "@tanstack/react-query";
import { Helmet, HelmetProvider } from "react-helmet-async";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppErrorBoundary } from "@/components/AppErrorBoundary";
import { PublicPageFooter } from "@/components/PublicPageFooter";
import { ChatbotWidget } from "@/components/ChatbotWidget";
import { OfflineBanner } from "@/components/OfflineBanner";
import { BetaTesterBadge } from "@/components/BetaTesterBadge";
import { HouseholdViewProvider } from "@/contexts/HouseholdViewContext";
import { BehavioralTriggerProvider } from "@/contexts/BehavioralTriggerContext";
import { useLocation } from "@/lib/router-compat";
import { publicRouteHead } from "@/lib/publicRouteHead";
import { isFocusedPage } from "@/lib/focusedPages";
import { founderArticleSchema } from "@/lib/articles";
import { reportLovableError } from "@/lib/lovable-error-reporting";
import NotFound from "@/pages/NotFound";
import appCss from "../styles.css?url";

const OG_IMAGE = "https://zeroherobudget.com/og-image-v4.png";
const OG_IMAGE_ALT =
  "Zero Hero. From balances due to a more balanced you. An AI debt coach that shows your debt-free date.";

const splash = (file: string, w: number, h: number, ratio: number) => ({
  rel: "apple-touch-startup-image",
  href: `/${file}`,
  media: `(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${ratio}) and (orientation: portrait)`,
});

const STRUCTURED_DATA = JSON.stringify({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      name: "Zero Hero",
      url: "https://zeroherobudget.com",
      logo: "https://zeroherobudget.com/favicon.svg",
    },
    {
      "@type": "WebSite",
      name: "Zero Hero",
      url: "https://zeroherobudget.com",
    },
  ],
});

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()(
  {
    // Pages render in the browser, so only this head runs on the server: it picks the
    // title, description and URL for the page being requested.
    head: ({ matches }) => {
      const isFounderArticle = matches[matches.length - 1]?.pathname === "/learn/how-i-paid-off-75k";
      const {
        title: TITLE,
        description: DESCRIPTION,
        url: URL,
      } = publicRouteHead(matches[matches.length - 1]?.pathname ?? "/");
      return {
        meta: [
          { charSet: "utf-8" },
          {
            name: "viewport",
            content: "width=device-width, initial-scale=1.0",
          },
          {
            name: "google-site-verification",
            content: "yJnf_4FOgU4pqSGVtYoePQQLQ3KwZgLR8qGli-aEACk",
          },
          { title: TITLE },
          { name: "description", content: DESCRIPTION },
          { name: "author", content: "Zero Hero" },
          { name: "application-name", content: "Zero Hero" },
          { name: "theme-color", content: "#0D7377" },
          { property: "og:type", content: isFounderArticle ? "article" : "website" },
          { property: "og:url", content: URL },
          { property: "og:site_name", content: "Zero Hero" },
          { property: "og:title", content: TITLE },
          { property: "og:description", content: DESCRIPTION },
          { property: "og:image", content: OG_IMAGE },
          { property: "og:image:type", content: "image/png" },
          { property: "og:image:alt", content: OG_IMAGE_ALT },
          { property: "og:image:width", content: "1200" },
          { property: "og:image:height", content: "630" },
          { property: "og:locale", content: "en_US" },
          { name: "twitter:card", content: "summary_large_image" },
          { property: "twitter:domain", content: "zeroherobudget.com" },
          { property: "twitter:url", content: URL },
          { name: "twitter:title", content: TITLE },
          { name: "twitter:description", content: DESCRIPTION },
          { name: "twitter:image", content: OG_IMAGE },
          { name: "twitter:image:alt", content: OG_IMAGE_ALT },
          { name: "language", content: "English" },
          { name: "apple-mobile-web-app-capable", content: "yes" },
          {
            name: "apple-mobile-web-app-status-bar-style",
            content: "black-translucent",
          },
          { name: "apple-mobile-web-app-title", content: "Zero Hero" },
        ],
        links: [
          { rel: "stylesheet", href: appCss },
          { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
          { rel: "icon", type: "image/x-icon", href: "/favicon.ico" },
          {
            rel: "apple-touch-icon",
            sizes: "180x180",
            href: "/apple-touch-icon.png",
          },
          { rel: "manifest", href: "/manifest.webmanifest" },
          splash("apple-splash-1125x2436.png", 375, 812, 3),
          splash("apple-splash-1242x2688.png", 414, 896, 3),
          splash("apple-splash-1170x2532.png", 390, 844, 3),
          splash("apple-splash-1284x2778.png", 428, 926, 3),
          splash("apple-splash-2048x2732.png", 1024, 1366, 2),
          splash("apple-splash-1668x2388.png", 834, 1194, 2),
          { rel: "preconnect", href: "https://fonts.googleapis.com" },
          {
            rel: "preconnect",
            href: "https://fonts.gstatic.com",
            crossOrigin: "anonymous",
          },
          {
            rel: "stylesheet",
            href: "https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&family=Playfair+Display:wght@400;500;600;700&display=swap",
          },
        ],
        scripts: [
          { type: "application/ld+json", children: STRUCTURED_DATA },
          ...(isFounderArticle ? [{ type: "application/ld+json", children: JSON.stringify(founderArticleSchema) }] : []),
        ],
      };
    },
    // The app keeps its data in the browser (saved budgets, demo data, sign-in), so pages render
    // there. The server still sends this shell and each route's head tags for crawlers.
    ssr: false,
    shellComponent: RootShell,
    component: RootComponent,
    notFoundComponent: NotFound,
    errorComponent: RootError,
  },
);

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

const INDEXED_PATHS = [
  "/",
  "/landing",
  "/pricing",
  "/help",
  "/privacy",
  "/terms",
  "/legal",
  "/data-privacy",
  "/debt-payoff-calculator",
  "/learn/debt-strategies",
  "/articles",
  "/learn/how-i-paid-off-75k",
];

function RouteIndexing() {
  const { pathname } = useLocation();
  return (
    <Helmet>
      <meta
        name="robots"
        content={
          INDEXED_PATHS.includes(pathname) ? "index, follow" : "noindex, follow"
        }
      />
    </Helmet>
  );
}

// Feedback and Ask Zoe (with her intro bubble) stay off pages where someone is
// finishing one step. They return on the next app page without a reload.
function FloatingHelp() {
  const { pathname } = useLocation();
  if (isFocusedPage(pathname)) return null;
  return (
    <>
      <BetaTesterBadge />
      <ChatbotWidget />
    </>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  return (
    <AppErrorBoundary>
      <HelmetProvider>
        <QueryClientProvider client={queryClient}>
          <TooltipProvider>
            <HouseholdViewProvider>
              <Toaster />
              <Sonner />
              <RouteIndexing />
              <BehavioralTriggerProvider>
                <Outlet />
                <PublicPageFooter />
                <OfflineBanner />
                <FloatingHelp />
              </BehavioralTriggerProvider>
            </HouseholdViewProvider>
          </TooltipProvider>
        </QueryClientProvider>
      </HelmetProvider>
    </AppErrorBoundary>
  );
}

function RootError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  useEffect(() => {
    console.error(error);
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);
  return (
    <main
      role="alert"
      className="min-h-screen flex items-center justify-center bg-background p-6"
    >
      <div className="max-w-md w-full rounded-lg border border-border bg-card p-8 text-center shadow-xs">
        <h1 className="text-xl font-semibold text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our side. Trying again usually fixes it.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <button
            type="button"
            className="inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            onClick={() => {
              router.invalidate();
              reset();
            }}
          >
            Try again
          </button>
          <Link
            to="/"
            className="inline-flex h-10 items-center rounded-md border border-border bg-background px-4 text-sm font-medium text-foreground hover:bg-muted"
          >
            Go home
          </Link>
        </div>
      </div>
    </main>
  );
}
