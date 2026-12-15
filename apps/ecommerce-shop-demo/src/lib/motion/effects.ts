import { gsap, ScrollTrigger, SplitText } from "./gsap";
import { DURATION, EASE, STAGGER } from "./tokens";

// The store's effects, each a plain function over elements already in the page. Server
// components opt in with data attributes (see SiteMotion), so nothing here adds a client
// component per card. Every function runs inside a gsap.matchMedia() context: the tweens,
// triggers and splits it makes are reverted with it.
//
// Two rules hold throughout:
// - Only what is still below the first screen is hidden, so nothing visible ever flashes out
//   and back in, and the HTML on its own is complete.
// - Hidden means opacity, never visibility: a keyboard user can still tab to a card that
//   hasn't been revealed yet, and the browser scrolling it into view plays its reveal.

/** Below the first screen at the moment it's wired. */
export const isAhead = (element: Element) =>
  element.getBoundingClientRect().top > window.innerHeight;

/** Rises and fades in, in batches as they arrive, each batch staggered. */
export function revealUp(elements: readonly HTMLElement[]) {
  const ahead = elements.filter(isAhead);
  if (!ahead.length) return;
  gsap.set(ahead, { opacity: 0, y: 36 });
  ScrollTrigger.batch(ahead, {
    start: "top 92%",
    once: true,
    onEnter: (batch) =>
      gsap.to(batch, {
        opacity: 1,
        y: 0,
        duration: DURATION.base,
        stagger: STAGGER,
        overwrite: true,
        clearProps: "opacity,transform",
      }),
  });
}

/**
 * A heading rises line by line out of its own baseline, the way React Bits' SplitText does it,
 * here with GSAP's SplitText and line masks. Once it has played, the split is undone: the
 * heading is plain text again for reflow, find-in-page and screen readers.
 */
export function revealLines(headings: readonly HTMLElement[]) {
  for (const heading of headings.filter(isAhead)) {
    SplitText.create(heading, {
      type: "lines",
      mask: "lines",
      autoSplit: true,
      onSplit: (split) =>
        gsap.from(split.lines, {
          yPercent: 115,
          duration: DURATION.slow,
          stagger: STAGGER,
          scrollTrigger: { trigger: heading, start: "top 90%", once: true },
          onComplete: () => split.revert(),
        }),
    });
  }
}

/**
 * The frame opens upward like a blind while the photograph inside settles from a slight
 * zoom. The photograph's own CSS transition is held off while GSAP drives it, or every frame
 * of the tween would be eased a second time.
 */
export function revealImages(frames: readonly HTMLElement[]) {
  for (const frame of frames.filter(isAhead)) {
    const image = frame.querySelector("img");
    const timeline = gsap.timeline({
      scrollTrigger: { trigger: frame, start: "top 88%", once: true },
    });
    timeline.fromTo(
      frame,
      { clipPath: "inset(100% 0% 0% 0%)" },
      {
        clipPath: "inset(0% 0% 0% 0%)",
        duration: DURATION.slow,
        ease: EASE.inOut,
        clearProps: "clipPath",
      },
    );
    if (image) {
      timeline.fromTo(
        image,
        { scale: 1.16, transition: "none" },
        { scale: 1, duration: DURATION.slow + 0.5, clearProps: "transform,transition" },
        0,
      );
    }
  }
}

/**
 * The layer drifts against the scroll inside its frame. `data-parallax` is the share of its
 * height it travels; it's scaled up by the same share so its edges never show.
 */
export function parallax(layers: readonly HTMLElement[]) {
  for (const layer of layers) {
    const frame = layer.parentElement;
    if (!frame) continue;
    const share = gsap.utils.clamp(0.02, 0.3, Number(layer.dataset.parallax) || 0.1);
    gsap.fromTo(
      layer,
      { yPercent: -share * 50, scale: 1 + share },
      {
        yPercent: share * 50,
        ease: "none",
        scrollTrigger: { trigger: frame, start: "top bottom", end: "bottom top", scrub: true },
      },
    );
  }
}

/**
 * Buttons that lean toward the pointer and spring back when it leaves, after React Bits'
 * Magnet. One listener for the whole page; a mouse or trackpad only.
 */
export function magnetic(selector: string) {
  const strength = 0.28;
  const reach = 10; // px the button may travel at most
  let current: HTMLElement | null = null;
  const setters = new WeakMap<
    HTMLElement,
    { x: gsap.QuickToFunc; y: gsap.QuickToFunc; tx?: gsap.QuickToFunc; ty?: gsap.QuickToFunc }
  >();

  const settersFor = (element: HTMLElement) => {
    let found = setters.get(element);
    if (!found) {
      const text = element.querySelector<HTMLElement>(".cta__text");
      const options = { duration: 0.5, ease: EASE.soft };
      found = {
        x: gsap.quickTo(element, "x", options),
        y: gsap.quickTo(element, "y", options),
        ...(text
          ? { tx: gsap.quickTo(text, "x", options), ty: gsap.quickTo(text, "y", options) }
          : {}),
      };
      setters.set(element, found);
    }
    return found;
  };

  const release = (element: HTMLElement) => {
    const text = element.querySelector(".cta__text");
    gsap.to(text ? [element, text] : element, {
      x: 0,
      y: 0,
      duration: 0.9,
      ease: EASE.spring,
      overwrite: true,
    });
  };

  const onMove = (event: PointerEvent) => {
    if (event.pointerType === "touch") return;
    const target =
      event.target instanceof Element ? event.target.closest<HTMLElement>(selector) : null;
    if (target !== current) {
      if (current) release(current);
      current = target;
    }
    if (!target) return;
    const rect = target.getBoundingClientRect();
    const dx = gsap.utils.clamp(
      -reach,
      reach,
      (event.clientX - rect.left - rect.width / 2) * strength,
    );
    const dy = gsap.utils.clamp(
      -reach,
      reach,
      (event.clientY - rect.top - rect.height / 2) * strength,
    );
    const set = settersFor(target);
    set.x(dx);
    set.y(dy);
    set.tx?.(dx * 0.4);
    set.ty?.(dy * 0.4);
  };
  const onLeave = () => {
    if (current) release(current);
    current = null;
  };

  document.addEventListener("pointermove", onMove, { passive: true });
  document.documentElement.addEventListener("pointerleave", onLeave);
  window.addEventListener("blur", onLeave);
  return () => {
    document.removeEventListener("pointermove", onMove);
    document.documentElement.removeEventListener("pointerleave", onLeave);
    window.removeEventListener("blur", onLeave);
  };
}

/**
 * A soft light that follows the pointer across a card, after React Bits' SpotlightCard. Only
 * the card under the pointer is written to, two custom properties on one element; the light
 * itself is the card's own CSS (`--spot-x`, `--spot-y`).
 */
export function spotlight(selector: string) {
  let frame = 0;
  let pending: { card: HTMLElement; x: number; y: number } | null = null;
  const write = () => {
    frame = 0;
    if (!pending) return;
    pending.card.style.setProperty("--spot-x", `${pending.x}px`);
    pending.card.style.setProperty("--spot-y", `${pending.y}px`);
    pending = null;
  };
  const onMove = (event: PointerEvent) => {
    if (event.pointerType === "touch" || !(event.target instanceof Element)) return;
    const card = event.target.closest<HTMLElement>(selector);
    if (!card) return;
    const rect = card.getBoundingClientRect();
    pending = {
      card,
      x: Math.round(event.clientX - rect.left),
      y: Math.round(event.clientY - rect.top),
    };
    frame ||= requestAnimationFrame(write);
  };
  document.addEventListener("pointermove", onMove, { passive: true });
  return () => {
    document.removeEventListener("pointermove", onMove);
    cancelAnimationFrame(frame);
  };
}

/**
 * A small ink disc that says what a click on a photograph does ("View", "Shop"). The system
 * cursor stays where it is: the disc only labels, it never replaces.
 */
export function cursorLabel(selector: string) {
  const disc = document.createElement("div");
  disc.className = "cursor-label";
  disc.setAttribute("aria-hidden", "true");
  const label = document.createElement("span");
  label.className = "cursor-label__text";
  disc.append(label);
  document.body.append(disc);

  gsap.set(disc, { xPercent: -50, yPercent: -50, scale: 0 });
  const toX = gsap.quickTo(disc, "x", { duration: 0.45, ease: EASE.soft });
  const toY = gsap.quickTo(disc, "y", { duration: 0.45, ease: EASE.soft });
  let shown = false;
  let placed = false;

  const show = (text: string) => {
    if (label.textContent !== text) label.textContent = text;
    if (shown) return;
    shown = true;
    gsap.to(disc, { scale: 1, duration: DURATION.fast, ease: EASE.soft, overwrite: "auto" });
  };
  const hide = () => {
    if (!shown) return;
    shown = false;
    gsap.to(disc, { scale: 0, duration: 0.25, ease: "power2.in", overwrite: "auto" });
  };

  const onMove = (event: PointerEvent) => {
    if (event.pointerType === "touch") return hide();
    if (!placed) {
      gsap.set(disc, { x: event.clientX, y: event.clientY });
      placed = true;
    }
    toX(event.clientX);
    toY(event.clientY);
    const target =
      event.target instanceof Element ? event.target.closest<HTMLElement>(selector) : null;
    if (target) show(target.dataset.cursor || "View");
    else hide();
  };
  // A click starts a navigation; the disc mustn't follow the visitor onto the next page.
  const onDown = () => hide();

  document.addEventListener("pointermove", onMove, { passive: true });
  document.addEventListener("pointerdown", onDown, { passive: true });
  document.documentElement.addEventListener("pointerleave", hide);
  window.addEventListener("scroll", hide, { passive: true });
  return () => {
    document.removeEventListener("pointermove", onMove);
    document.removeEventListener("pointerdown", onDown);
    document.documentElement.removeEventListener("pointerleave", hide);
    window.removeEventListener("scroll", hide);
    gsap.killTweensOf(disc);
    disc.remove();
  };
}

/**
 * A line of words that drifts sideways and speeds up, and leans, with the speed of the scroll,
 * after React Bits' ScrollVelocity (rebuilt on GSAP rather than a second animation library).
 * The ticker only runs while the band is on screen. The track holds the words twice, so
 * wrapping at half its width is seamless.
 */
export function velocityMarquee(band: HTMLElement, { lean }: { lean: boolean }) {
  const track = band.querySelector<HTMLElement>("[data-marquee-track]");
  if (!track) return () => {};
  const speed = Number(band.dataset.marquee) || 40; // px per second at rest
  let half = track.scrollWidth / 2;
  let x = 0;
  let direction = -1;
  let boost = 0;
  let skew = 0;
  const setX = gsap.quickSetter(track, "x", "px");
  const setSkew = gsap.quickSetter(track, "skewX", "deg");

  const resize = new ResizeObserver(() => {
    half = track.scrollWidth / 2;
  });
  resize.observe(track);

  let trigger: ScrollTrigger | undefined;
  const tick = (_time: number, delta: number) => {
    const dt = Math.min(delta, 50) / 1000;
    const velocity = trigger?.getVelocity() ?? 0;
    // Eased toward the scroll's speed, so a flick swells and then settles.
    boost += (Math.min(Math.abs(velocity) / 220, 9) - boost) * Math.min(1, dt * 6);
    x += speed * (1 + boost) * direction * dt;
    if (half > 0) x = gsap.utils.wrap(-half, 0, x);
    setX(x);
    if (lean) {
      skew += (gsap.utils.clamp(-7, 7, velocity / -260) - skew) * Math.min(1, dt * 8);
      setSkew(Math.abs(skew) < 0.01 ? 0 : skew);
    }
  };

  trigger = ScrollTrigger.create({
    trigger: band,
    start: "top bottom",
    end: "bottom top",
    onToggle: (self) => {
      if (self.isActive) gsap.ticker.add(tick);
      else gsap.ticker.remove(tick);
    },
    onUpdate: (self) => {
      direction = self.direction === 1 ? -1 : 1;
    },
  });

  return () => {
    gsap.ticker.remove(tick);
    resize.disconnect();
    track.style.transform = "";
  };
}
