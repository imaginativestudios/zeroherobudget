import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import { VitePWA } from "vite-plugin-pwa";
import istanbul from "vite-plugin-istanbul";
import { routeHead, routeHeadFiles } from "./vite-route-head";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
  },
  build: {
    sourcemap: mode === 'test' || process.env.COVERAGE === 'true',
  },
  plugins: [
    react(),
    mode === 'development' && componentTagger(),
    // Enable coverage instrumentation for E2E tests
    process.env.COVERAGE === 'true' && istanbul({
      include: 'src/*',
      exclude: ['node_modules', 'e2e', 'src/integrations/supabase/types.ts'],
      extension: ['.ts', '.tsx'],
      requireEnv: true,
    }),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: null,
      devOptions: { enabled: false },
      includeAssets: ['favicon.ico', 'favicon-16x16.png', 'favicon-32x32.png', 'apple-touch-icon.png', 'android-chrome-192x192.png', 'android-chrome-512x512.png'],
      manifest: {
        name: 'Zero Hero - Transform Debt Into Victory',
        short_name: 'Zero Hero',
        description: 'Track budgets, manage subscriptions, and optimize debt payoff with proven snowball strategies.',
        theme_color: '#0D7377',
        background_color: '#0D7377',
        display: 'standalone',
        orientation: 'portrait',
        scope: '/',
        start_url: '/',
        icons: [
          {
            src: '/android-chrome-192x192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: '/android-chrome-512x512.png',
            sizes: '512x512',
            type: 'image/png'
          },
          {
            src: '/android-chrome-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable'
          }
        ]
      },
      workbox: {
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024, // 5 MiB
        // 'html' matters: without it index.html was never precached, so with
        // navigateFallback also null an offline navigation had nothing to serve
        // -- while /install advertised "Works Offline".
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        // Per-page HTML copies exist only for link-preview crawlers; the app shell is index.html.
        globIgnores: ['**/node_modules/**/*', ...routeHeadFiles],
        navigateFallback: '/index.html',
        // The OAuth callback must reach the network, never the SPA shell.
        navigateFallbackDenylist: [/^\/~oauth/],
        runtimeCaching: [
          {
            urlPattern: ({ request, url }) => request.mode === 'navigate' && !url.pathname.startsWith('/~oauth'),
            handler: 'NetworkFirst',
            options: {
              cacheName: 'pages',
              networkTimeoutSeconds: 3,
            }
          },
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365 // 1 year
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'gstatic-fonts-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365 // 1 year
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          }
        ]
      }
    }),
    routeHead(),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
