"use client";

import Lenis from "lenis";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { gsap, registerMotion, ScrollTrigger } from "@/lib/motion/gsap";
import { MEDIA } from "@/lib/motion/tokens";
import "lenis/dist/lenis.css";

let instance: Lenis | null = null;

/** The page's Lenis while the glide is on (a mouse or trackpad, motion allowed), else null. */
export function getLenis(): Lenis | null {
  return instance;
}

// Wheel and trackpad scrolling with a little glide, on GSAP's ticker so that Lenis and every
// scroll effect move in the same frame: one requestAnimationFrame loop for the whole page.
//
// Touch screens keep the phone's own scrolling, which is already smooth and never lags the
// finger (Lenis wouldn't smooth it anyway), and they're spared a loop that runs every frame.
export function SmoothScroll() {
  const pathname = usePathname();

  useEffect(() => {
    registerMotion();
    const media = gsap.matchMedia();

    media.add(`${MEDIA.motion} and ${MEDIA.finePointer}`, () => {
      const lenis = new Lenis({
        autoRaf: false,
        lerp: 0.11,
        // In-page links glide too, and stop clear of the sticky header (Lenis honours each
        // target's scroll-margin-top, set in base/_elements.scss).
        anchors: true,
        // A link to another page stops the glide, so it can't drag the new page along.
        stopInertiaOnNavigate: true,
        // A rail or carousel that scrolls sideways keeps its own wheel.
        allowNestedScroll: true,
        // Drawers and menus scroll by themselves.
        prevent: (node) =>
          node.closest('[role="dialog"], [role="menu"], [role="listbox"]') !== null,
      });
      instance = lenis;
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

      // Back and Forward restore their own position; Lenis follows it instead of fighting it.
      const onPopState = () => lenis.reset();
      window.addEventListener("popstate", onPopState);

      return () => {
        window.removeEventListener("popstate", onPopState);
        observer.disconnect();
        gsap.ticker.remove(tick);
        lenis.destroy();
        instance = null;
      };
    });

    return () => media.revert();
  }, []);

  // A navigation from code (a search, a sort) isn't a link click: stop any glide still running
  // where the router puts the page, then measure the new page's triggers.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs once for every new path
  useEffect(() => {
    instance?.reset();
    const frame = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(frame);
  }, [pathname]);

  return null;
}
