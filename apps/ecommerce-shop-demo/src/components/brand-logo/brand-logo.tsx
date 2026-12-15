"use client";

import { useEffect, useState } from "react";
import NeonLogo from "@/components/neon-logo/neon-logo";
import "./brand-logo.scss";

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

// The store's name in neon. Plain text stands in until the browser is known to draw WebGL 2,
// so the name is never missing.
export function BrandLogo({ name, fontFamily }: { name: string; fontFamily: string }) {
  const [neon, setNeon] = useState(false);

  useEffect(() => {
    const gl = document.createElement("canvas").getContext("webgl2");
    setNeon(gl !== null);
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  }, []);

  return (
    <span className="brand-logo">
      {neon ? (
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
          idle="drift"
          speed={2}
          igniteOnClick
        />
      ) : (
        name
      )}
    </span>
  );
}
