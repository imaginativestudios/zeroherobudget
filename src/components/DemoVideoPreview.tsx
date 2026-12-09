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
import demoPreview from '@/assets/product/demo-preview.webp';
import demoVideo from '@/assets/product/zero-hero-product-demo.mp4.asset.json';

/**
 * Small clickable still of the product demo. The video file is requested
 * only once the dialog opens, so the landing page does not pay for it.
 */
export function DemoVideoPreview() {
  const [open, setOpen] = useState(false);
  const reducedMotion = useReducedMotion();

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="group relative mx-auto block w-full max-w-md overflow-hidden rounded-xl border border-border bg-card text-left shadow-md transition-[transform,opacity] duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none motion-reduce:hover:translate-y-0"
      >
        <img
          src={demoPreview}
          alt=""
          width={960}
          height={540}
          loading="lazy"
          decoding="async"
          className="block aspect-video w-full object-cover"
        />
        <span className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-foreground text-primary-dark shadow-lg">
            <Play className="ml-0.5 h-6 w-6 fill-current" />
          </span>
        </span>
        <span className="flex min-h-11 items-center justify-between gap-3 px-4 py-2 text-sm font-semibold text-foreground">
          Watch the demo
          <span className="font-normal text-muted-foreground">0:42</span>
        </span>
      </button>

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
            poster={demoPreview}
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
