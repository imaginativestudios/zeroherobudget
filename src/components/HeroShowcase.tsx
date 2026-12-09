import { useState } from 'react';
import { Play } from 'lucide-react';
import { useReducedMotion } from 'framer-motion';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import dashboardHero from '@/assets/product/dashboard-hero.webp';
import demoVideo from '@/assets/product/zero-hero-product-demo.mp4.asset.json';

/**
 * Landing hero product window. The play control sits in the window's title
 * bar, not over the screenshot, so it is always above the fold and never
 * covers the product. The video loads only once the dialog opens.
 */
export function HeroShowcase() {
  const [open, setOpen] = useState(false);
  const reducedMotion = useReducedMotion();

  return (
    <>
      <div className="mx-auto w-full max-w-[1040px] overflow-hidden rounded-xl border border-primary-foreground/20 bg-card text-card-foreground shadow-2xl md:rounded-2xl">
        <div className="relative flex items-center justify-center border-b border-border bg-card px-3 py-1">
          <div className="absolute left-4 hidden items-center gap-2 sm:flex" aria-hidden="true">
            <span className="h-3 w-3 rounded-full bg-muted-foreground/30" />
            <span className="h-3 w-3 rounded-full bg-muted-foreground/30" />
            <span className="h-3 w-3 rounded-full bg-muted-foreground/30" />
          </div>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold text-foreground transition-colors duration-200 hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <Play className="h-3 w-3 fill-current" aria-hidden="true" />
            </span>
            Watch the demo
            <span className="font-normal text-muted-foreground">0:42</span>
          </button>
        </div>
        <img
          src={dashboardHero}
          alt="Zero Hero dashboard showing a debt-free date of December 2028, the next debt to pay off, and budget and debt cards"
          width={2400}
          height={1500}
          decoding="async"
          className="block h-auto w-full"
        />
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="gap-0 p-0 sm:max-w-4xl">
          <DialogHeader className="flex h-12 justify-center px-4 text-left">
            <DialogTitle className="text-base font-semibold">Zero Hero product demo</DialogTitle>
            <DialogDescription className="sr-only">
              A 42-second walkthrough of the dashboard, budget, debt strategy, transactions and reports. Music only, no narration.
            </DialogDescription>
          </DialogHeader>
          <video
            src={demoVideo.url}
            poster={dashboardHero}
            controls
            playsInline
            autoPlay={!reducedMotion}
            preload="metadata"
            className="block aspect-video w-full bg-card"
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
