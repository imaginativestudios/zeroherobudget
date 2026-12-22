import demoPreview from '@/assets/product/demo-preview.webp';
import demoVideo from '@/assets/product/zero-hero-product-demo.mp4.asset.json';

/**
 * Inline, visitor-controlled demo. Load only metadata until playback starts.
 */
export function DemoVideoPreview() {
  return (
    <video
      aria-label="Zero Hero product demo"
      src={demoVideo.url}
      poster={demoPreview}
      controls
      playsInline
      preload="metadata"
      className="block aspect-video w-full rounded-lg bg-card shadow-md focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    />
  );
}
