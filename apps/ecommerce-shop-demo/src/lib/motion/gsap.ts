import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { DURATION, EASE } from "./tokens";

// Client code only: every component that animates imports GSAP from here, so the plugins are
// registered and the defaults set once, whichever component loads first.

let ready = false;

export function registerMotion() {
  if (ready || typeof window === "undefined") return;
  ready = true;
  gsap.registerPlugin(ScrollTrigger, SplitText);
  gsap.defaults({ ease: EASE.out, duration: DURATION.base });
  // A long frame (a tab coming back, a heavy hydration) mustn't slow GSAP's clock: scrubbed
  // effects would trail the scroll that Lenis drives on the same ticker.
  gsap.ticker.lagSmoothing(0);
  // The address bar showing and hiding on a phone resizes the viewport; re-measuring every
  // trigger for that would stutter the scroll it's meant to follow.
  ScrollTrigger.config({ ignoreMobileResize: true });
}

export { gsap, ScrollTrigger, SplitText };
