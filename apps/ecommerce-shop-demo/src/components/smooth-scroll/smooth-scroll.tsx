"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import "lenis/dist/lenis.css";

// Wheel scrolling with a little glide, on GSAP's clock so scroll effects stay in step with it.
// Touch keeps the phone's own scrolling, which is already smooth and never lags the finger.
export function SmoothScroll() {
  const pathname = usePathname();
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const media = gsap.matchMedia();

    media.add("(prefers-reduced-motion: no-preference)", () => {
      const lenis = new Lenis({
        lerp: 0.11,
        anchors: true,
        // Drawers and menus scroll by themselves.
        prevent: (node) =>
          node.closest('[role="dialog"], [role="menu"], [role="listbox"]') !== null,
      });
      lenisRef.current = lenis;
      lenis.on("scroll", ScrollTrigger.update);
      const tick = (time: number) => lenis.raf(time * 1000);
      gsap.ticker.add(tick);

      // An open drawer or menu takes the page out of reach; the glide has to stop with it.
      const { body } = document;
      const syncLock = () => {
        const locked = body.style.pointerEvents === "none" || "scrollLocked" in body.dataset;
        if (locked) lenis.stop();
        else lenis.start();
      };
      const observer = new MutationObserver(syncLock);
      observer.observe(body, { attributeFilter: ["style", "data-scroll-locked"] });

      return () => {
        observer.disconnect();
        gsap.ticker.remove(tick);
        lenis.destroy();
        lenisRef.current = null;
      };
    });

    return () => media.revert();
  }, []);

  // A glide still running when the page changes would drag the new page along.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs once for every new path
  useEffect(() => {
    const lenis = lenisRef.current;
    if (lenis && !lenis.isStopped) {
      lenis.stop();
      lenis.start();
    }
    const frame = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(frame);
  }, [pathname]);

  return null;
}
