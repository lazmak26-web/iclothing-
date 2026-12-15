// One vocabulary of motion for the whole store. The CSS twins of these live in
// src/styles/base/_motion.scss (--app-ease-*, --app-duration-*): keep the two in step.

/** GSAP eases. `out` is the house curve: a quick start that settles slowly, like fabric. */
export const EASE = {
  out: "expo.out",
  soft: "power3.out",
  inOut: "power4.inOut",
  spring: "elastic.out(1, 0.45)",
} as const;

/** Seconds. */
export const DURATION = {
  fast: 0.35,
  base: 0.9,
  slow: 1.3,
} as const;

/** Seconds between siblings in a staggered reveal. */
export const STAGGER = 0.08;

export const MEDIA = {
  motion: "(prefers-reduced-motion: no-preference)",
  /** A mouse or trackpad: hover effects, magnets, the cursor label and the glide. */
  finePointer: "(hover: hover) and (pointer: fine)",
  wide: "(min-width: 48rem)",
  desktop: "(min-width: 64rem)",
} as const;

/**
 * A phone or laptop that should be spared the decorative extras (parallax, the velocity skew,
 * the neon drift): few cores, little memory, or the visitor asked to save data.
 */
export function isLowPower(): boolean {
  if (typeof navigator === "undefined") return false;
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  return (
    (nav.hardwareConcurrency ?? 8) <= 4 ||
    (nav.deviceMemory ?? 8) <= 4 ||
    nav.connection?.saveData === true
  );
}
