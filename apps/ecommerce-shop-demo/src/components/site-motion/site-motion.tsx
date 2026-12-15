"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import {
  cursorLabel,
  magnetic,
  parallax,
  revealImages,
  revealLines,
  revealUp,
  spotlight,
  velocityMarquee,
} from "@/lib/motion/effects";
import { registerMotion, ScrollTrigger } from "@/lib/motion/gsap";
import { markHydrated } from "@/lib/motion/hydrated";
import { isLowPower, MEDIA } from "@/lib/motion/tokens";
import { useMotion } from "@/lib/motion/use-motion";
import "./cursor-label.scss";

// The one client component behind the store's motion. Server components ask for an effect
// with a data attribute and ship no JavaScript of their own:
//
//   data-reveal="up"      rises and fades in as it scrolls into view (batched, staggered)
//   data-reveal="lines"   a heading that rises line by line
//   data-reveal="image"   a photograph's frame that opens like a blind
//   data-parallax="0.12"  a layer that drifts inside its frame (wide screens)
//   data-marquee="40"     a band of words that runs faster as the page scrolls
//   data-spotlight        a card lit where the pointer is (mouse and trackpad)
//   data-cursor="View"    a photograph that labels its click (mouse and trackpad)
//   .cta, data-magnetic   a button that leans toward the pointer (mouse and trackpad)
//
// With reduced motion none of it runs and the page is exactly the server's HTML.

const REVEAL_ROOT = "main";

type Kind = "up" | "image" | "lines" | "parallax" | "marquee";

const SELECTORS: Record<Kind, string> = {
  up: '[data-reveal="up"]',
  image: '[data-reveal="image"]',
  lines: '[data-reveal="lines"]',
  parallax: "[data-parallax]",
  marquee: "[data-marquee]",
};

export function SiteMotion() {
  const pathname = usePathname();

  // From here on, pages that stream in may animate their arrival (components/page-transition).
  useEffect(markHydrated, []);

  // Pointer effects: delegated listeners, set up once for the life of the page.
  useMotion(({ finePointer }) => {
    if (!finePointer) return;
    const stops = [
      magnetic(".cta, [data-magnetic]"),
      spotlight("[data-spotlight]"),
      cursorLabel("[data-cursor]"),
    ];
    return () => {
      for (const stop of stops) stop();
    };
  });

  // Scroll effects, for each page and for whatever streams into it after the first paint.
  useMotion(({ wide }, context) => {
    const root = document.querySelector(REVEAL_ROOT);
    if (!root) return;
    const lean = !isLowPower();
    const wired: Record<Kind, WeakSet<Element>> = {
      up: new WeakSet(),
      image: new WeakSet(),
      lines: new WeakSet(),
      parallax: new WeakSet(),
      marquee: new WeakSet(),
    };
    const stops: Array<() => void> = [];
    let alive = true;

    const fresh = (kind: Kind) =>
      Array.from(root.querySelectorAll<HTMLElement>(SELECTORS[kind])).filter((element) => {
        if (wired[kind].has(element)) return false;
        wired[kind].add(element);
        return true;
      });

    const wire = () =>
      context.add(() => {
        revealUp(fresh("up"));
        revealImages(fresh("image"));
        if (wide && lean) parallax(fresh("parallax"));
        for (const band of fresh("marquee")) stops.push(velocityMarquee(band, { lean }));
        // Lines are measured, so the display face has to be in first.
        const headings = fresh("lines");
        if (headings.length) {
          document.fonts.ready.then(() => {
            if (alive) context.add(() => revealLines(headings));
          });
        }
      });
    wire();

    // A page that streams in behind a skeleton arrives after this ran.
    let pending = 0;
    const mutations = new MutationObserver(() => {
      pending ||= requestAnimationFrame(() => {
        pending = 0;
        wire();
      });
    });
    mutations.observe(root, { childList: true, subtree: true });

    // Content that changes height (streamed sections, an open accordion, a late image)
    // moves every trigger below it: measure again once it has settled.
    let refresh = 0;
    const resize = new ResizeObserver(() => {
      window.clearTimeout(refresh);
      refresh = window.setTimeout(() => ScrollTrigger.refresh(), 200);
    });
    resize.observe(root);

    return () => {
      alive = false;
      cancelAnimationFrame(pending);
      window.clearTimeout(refresh);
      mutations.disconnect();
      resize.disconnect();
      for (const stop of stops) stop();
    };
  }, pathname);

  // The header steps out of the way while the visitor reads down the page, and comes back as
  // soon as they scroll up. It stays while one of its menus is open or holds keyboard focus.
  useEffect(() => {
    registerMotion();
    const header = document.querySelector<HTMLElement>(".site-header");
    if (!header) return;
    const motion = window.matchMedia(MEDIA.motion);
    let scrolled = false;
    let hidden = false;
    // Measured off the scroll path: a scroll handler that reads layout can stall the frame.
    let height = header.offsetHeight;
    const measure = new ResizeObserver(() => {
      height = header.offsetHeight;
    });
    measure.observe(header);

    const trigger = ScrollTrigger.create({
      start: 0,
      end: "max",
      onUpdate: (self) => {
        const y = self.scroll();
        const nowScrolled = y > 8;
        if (nowScrolled !== scrolled) {
          scrolled = nowScrolled;
          header.toggleAttribute("data-scrolled", scrolled);
        }
        const busy =
          header.querySelector('[data-state="open"], [aria-expanded="true"], :focus-visible') !==
          null;
        const nowHidden = motion.matches && !busy && y > height * 3 && self.direction === 1;
        if (nowHidden !== hidden && (nowHidden || self.direction === -1 || busy)) {
          hidden = nowHidden;
          header.toggleAttribute("data-hidden", hidden);
        }
      },
    });

    // Tabbing into the header brings it back at once.
    const onFocus = () => {
      if (!hidden) return;
      hidden = false;
      header.removeAttribute("data-hidden");
    };
    header.addEventListener("focusin", onFocus);

    return () => {
      trigger.kill();
      measure.disconnect();
      header.removeEventListener("focusin", onFocus);
      header.removeAttribute("data-hidden");
      header.removeAttribute("data-scrolled");
    };
  }, []);

  return null;
}
