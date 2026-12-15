"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useEffect } from "react";

// The home page's scroll effects. The markup is complete without them: nothing is hidden in
// the HTML or CSS, and with reduced motion none of this runs.

/** Garments hang from the rail: scrolling the page, or sliding the rail, sets them swinging. */
function swingGarments(root: HTMLElement) {
  const garments = gsap.utils.toArray<HTMLElement>(".hanging-panel__sway", root);
  const scroller = root.querySelector<HTMLElement>(".hanging-panel__scroller");
  if (!garments.length || !scroller) return () => {};

  // Each one a pendulum with its own weight, so they never move as one.
  const swings = garments.map((element, index) => ({
    element,
    angle: 0,
    speed: 0,
    pull: 42 + ((index * 17) % 23),
    push: 0.75 + ((index * 7) % 5) * 0.12,
  }));
  let running = false;
  let pageY = window.scrollY;
  let railX = scroller.scrollLeft;

  const tick = (_time: number, delta: number) => {
    const dt = Math.min(delta, 33) / 1000;
    let resting = true;
    for (const swing of swings) {
      swing.speed += (-swing.pull * swing.angle - 2.6 * swing.speed) * dt;
      swing.angle = gsap.utils.clamp(-9, 9, swing.angle + swing.speed * dt);
      if (Math.abs(swing.angle) > 0.02 || Math.abs(swing.speed) > 0.05) resting = false;
      swing.element.style.transform = `rotate(${swing.angle.toFixed(3)}deg)`;
    }
    if (resting) {
      gsap.ticker.remove(tick);
      running = false;
    }
  };
  const push = (amount: number) => {
    const force = gsap.utils.clamp(-26, 26, amount);
    swings.forEach((swing, index) => {
      swing.speed += force * swing.push * (index % 2 ? 1 : 0.8);
    });
    if (!running) {
      running = true;
      gsap.ticker.add(tick);
    }
  };
  const onPage = () => {
    const moved = window.scrollY - pageY;
    pageY = window.scrollY;
    if (root.getBoundingClientRect().bottom > 0) push(moved * 0.5);
  };
  const onRail = () => {
    push((scroller.scrollLeft - railX) * 0.9);
    railX = scroller.scrollLeft;
  };

  window.addEventListener("scroll", onPage, { passive: true });
  scroller.addEventListener("scroll", onRail, { passive: true });
  push(26);

  return () => {
    window.removeEventListener("scroll", onPage);
    scroller.removeEventListener("scroll", onRail);
    gsap.ticker.remove(tick);
    for (const { element } of swings) element.style.transform = "";
  };
}

/** Below the first screen, and not yet scrolled past: safe to hide without a flash. */
const isAhead = (element: Element) => element.getBoundingClientRect().top > window.innerHeight;

function revealSections() {
  const pick = (selector: string) => gsap.utils.toArray<HTMLElement>(selector).filter(isAhead);

  const items = pick(
    ".section-heading__text, .category-tiles__tile, .product-rail .product-card, .product-grid .product-card, .editorial__content > *, .split-banners__banner, .testimonials__card, .manifesto__body",
  );
  gsap.set(items, { autoAlpha: 0, y: 28 });
  ScrollTrigger.batch(items, {
    start: "top 92%",
    once: true,
    onEnter: (batch) =>
      gsap.to(batch, {
        autoAlpha: 1,
        y: 0,
        duration: 0.8,
        ease: "power3.out",
        stagger: 0.07,
        clearProps: "opacity,visibility,transform",
      }),
  });

  // The big photograph opens like a curtain.
  for (const figure of pick(".editorial__figure")) {
    gsap.from(figure, {
      clipPath: "inset(0% 0% 100% 0%)",
      duration: 1.1,
      ease: "power3.inOut",
      clearProps: "clipPath",
      scrollTrigger: { trigger: figure, start: "top 80%", once: true },
    });
  }

  for (const figure of pick(".manifesto__figure")) {
    gsap.from(figure, {
      textContent: 0,
      duration: 1.2,
      ease: "power2.out",
      snap: { textContent: 1 },
      scrollTrigger: { trigger: figure, start: "top 90%", once: true },
    });
  }
}

/** The promise in the manifesto inks in word by word as it's read. */
function inkManifesto() {
  const title = document.querySelector<HTMLElement>(".manifesto__title");
  if (!title) return () => {};
  const split = SplitText.create(title, { type: "words" });
  gsap.from(split.words, {
    opacity: 0.14,
    stagger: 0.1,
    ease: "none",
    scrollTrigger: { trigger: title, start: "top 85%", end: "bottom 50%", scrub: true },
  });
  return () => split.revert();
}

export function HomeMotion() {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger, SplitText);
    const media = gsap.matchMedia();

    media.add("(prefers-reduced-motion: no-preference)", () => {
      const panel = document.querySelector<HTMLElement>(".hanging-panel");
      const stopSwing = panel ? swingGarments(panel) : undefined;
      revealSections();
      const stopInk = inkManifesto();
      return () => {
        stopSwing?.();
        stopInk();
      };
    });

    // Side by side, the two hero photographs drift apart.
    media.add("(prefers-reduced-motion: no-preference) and (min-width: 64rem)", () => {
      gsap.to(".hero__figure--offset", {
        y: -72,
        ease: "none",
        scrollTrigger: { trigger: ".hero", start: "top center", end: "bottom top", scrub: true },
      });
    });

    return () => media.revert();
  }, []);

  return null;
}
