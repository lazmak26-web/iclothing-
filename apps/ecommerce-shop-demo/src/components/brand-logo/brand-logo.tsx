"use client";

import { lazy, Suspense, useEffect, useState } from "react";
import { isLowPower, MEDIA } from "@/lib/motion/tokens";
import "./brand-logo.scss";

// The WebGL wordmark is decoration: its code loads on its own, once the page has settled, and
// stays out of the bundle every page needs before it can respond.
const NeonLogo = lazy(() => import("@/components/neon-logo/neon-logo"));

const COLORS = [
  "#ffc9f4",
  "#ea6fe0",
  "#d351b6",
  "#a6f3fa",
  "#6fd6f7",
  "#5aaef0",
  "#2b4bb8",
  "#121646",
];

type Idle = "drift" | "lit";

// The store's name in neon. Plain text stands in until the browser is known to draw WebGL 2
// and has a moment to spare, so the name is never missing.
//
// The light drifts across the letters only where that's cheap and someone is looking: a mouse
// or trackpad, motion allowed, a capable machine, and the page at its top. Everywhere else
// (a phone, a page being read further down) the wordmark is lit and still, and draws nothing
// until it's touched.
export function BrandLogo({ name, fontFamily }: { name: string; fontFamily: string }) {
  const [neon, setNeon] = useState(false);
  const [idle, setIdle] = useState<Idle>("lit");

  useEffect(() => {
    const start = () => {
      const gl = document.createElement("canvas").getContext("webgl2");
      setNeon(gl !== null);
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    };
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(start, { timeout: 2500 });
      return () => window.cancelIdleCallback(id);
    }
    const id = window.setTimeout(start, 1200);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    if (!neon) return;
    const media = window.matchMedia(`${MEDIA.motion} and ${MEDIA.finePointer}`);
    const capable = !isLowPower();
    const header = document.querySelector(".site-header");
    const update = () =>
      setIdle(media.matches && capable && !header?.hasAttribute("data-scrolled") ? "drift" : "lit");
    update();
    media.addEventListener("change", update);
    // SiteMotion marks the header once the page has scrolled.
    const observer = new MutationObserver(update);
    if (header) observer.observe(header, { attributeFilter: ["data-scrolled"] });
    return () => {
      media.removeEventListener("change", update);
      observer.disconnect();
    };
  }, [neon]);

  return (
    <span className="brand-logo">
      {neon ? (
        <Suspense fallback={name}>
          <NeonLogo
            text={name}
            fontFamily={fontFamily}
            fontWeight={700}
            colors={COLORS}
            baseColor="#a855f7"
            scale={0.88}
            heat={0.5}
            radius={1.5}
            softness={0.25}
            swell={0.1}
            idle={idle}
            speed={2}
            igniteOnClick
          />
        </Suspense>
      ) : (
        name
      )}
    </span>
  );
}
