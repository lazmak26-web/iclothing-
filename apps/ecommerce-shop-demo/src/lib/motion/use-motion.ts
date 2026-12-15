import { useEffect } from "react";
import { gsap, registerMotion } from "./gsap";
import { MEDIA } from "./tokens";

export interface MotionConditions {
  /** A mouse or trackpad. */
  finePointer: boolean;
  /** 48rem and wider. */
  wide: boolean;
  /** 64rem and wider. */
  desktop: boolean;
}

export type MotionSetup = (
  conditions: MotionConditions,
  context: gsap.Context,
) => (() => void) | undefined;

/**
 * Runs `setup` only for visitors who haven't asked for reduced motion, inside a
 * gsap.matchMedia() context: every tween, ScrollTrigger and SplitText made in it is reverted
 * on unmount, and the whole setup runs again when the pointer or the width class changes (a
 * tablet turned on its side). Return a function to remove anything else, such as listeners.
 * A change of `key` (a new page's path, say) reverts everything and runs `setup` again.
 */
export function useMotion(setup: MotionSetup, key?: unknown) {
  // biome-ignore lint/correctness/useExhaustiveDependencies: `setup` is read once per key, by design
  useEffect(() => {
    registerMotion();
    const media = gsap.matchMedia();
    media.add(
      {
        motion: MEDIA.motion,
        finePointer: MEDIA.finePointer,
        wide: MEDIA.wide,
        desktop: MEDIA.desktop,
      },
      (context) => {
        const { motion, finePointer, wide, desktop } = context.conditions as Record<
          string,
          boolean
        >;
        if (!motion) return;
        return setup(
          { finePointer: Boolean(finePointer), wide: Boolean(wide), desktop: Boolean(desktop) },
          context,
        );
      },
    );
    return () => media.revert();
  }, [key]);
}
