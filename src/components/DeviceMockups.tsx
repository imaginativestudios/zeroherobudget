import { useRef } from "react";
import { useParallax } from "@/hooks/useParallax";
import dashboardDesktop from "@/assets/product/dashboard-desktop.webp";
import dashboardPhone from "@/assets/product/dashboard-phone.webp";

export function DeviceMockups() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { parallaxOffset, rotateX, isInView } = useParallax(containerRef, {
    parallaxFactor: 0.08,
    maxRotation: 4,
  });

  return (
    <div
      ref={containerRef}
      className="relative flex items-end justify-center gap-4 lg:gap-8"
      style={{ perspective: '1000px' }}
    >
      {/* Desktop Monitor */}
      <div
        className="relative animate-float-slow will-change-transform"
        style={{
          transform: isInView
            ? `translateY(${parallaxOffset * 0.6}px) rotateX(${rotateX * 0.5}deg)`
            : undefined,
          transformStyle: 'preserve-3d',
          transition: 'transform 0.1s ease-out',
        }}
      >
        <div className="relative bg-foreground/90 rounded-lg p-2 shadow-2xl transition-shadow duration-300 hover:shadow-[0_25px_50px_-12px_rgba(0,0,0,0.5)]">
          <div className="w-[280px] sm:w-[400px] lg:w-[520px] h-[175px] sm:h-[250px] lg:h-[325px] bg-background rounded overflow-hidden">
            <img
              src={dashboardDesktop}
              alt="Zero Hero dashboard on desktop showing debts, monthly budget and a Snowball payoff plan debt-free by Dec 2028"
              width={1600}
              height={1000}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover object-top"
            />
          </div>
        </div>
        <div className="mx-auto w-16 lg:w-24 h-3 lg:h-4 bg-foreground/80 rounded-b" />
        <div className="mx-auto w-24 lg:w-36 h-1.5 lg:h-2 bg-foreground/70 rounded-b-lg" />
      </div>

      {/* Mobile Phone */}
      <div
        className="relative -mb-4 lg:-mb-8 animate-float will-change-transform"
        style={{
          transform: isInView
            ? `translateY(${parallaxOffset}px) rotateX(${rotateX}deg)`
            : undefined,
          transformStyle: 'preserve-3d',
          transition: 'transform 0.1s ease-out',
          animationDelay: '0.5s',
        }}
      >
        <div className="relative bg-foreground/90 rounded-2xl lg:rounded-3xl p-1.5 lg:p-2 shadow-2xl transition-shadow duration-300 hover:shadow-[0_25px_50px_-12px_rgba(0,0,0,0.5)]">
          <div className="w-[100px] sm:w-[120px] lg:w-[160px] h-[180px] sm:h-[220px] lg:h-[300px] bg-background rounded-xl lg:rounded-2xl overflow-hidden">
            <img
              src={dashboardPhone}
              alt="Zero Hero dashboard on a phone"
              width={480}
              height={888}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover object-top"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
