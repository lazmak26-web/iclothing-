"use client";

import { type ReactNode, Suspense, useState, ViewTransition } from "react";
import { isHydrated } from "@/lib/motion/hydrated";

// A page that reads the request and streams in behind a skeleton. After a client navigation the
// skeleton fades out and the page rises into its place instead of swapping in a single frame
// (::view-transition-*(.skeleton-exit / .content-enter) in styles/base/_motion.scss).
//
// The page a visitor lands on streams in as before: a view transition there would make the
// streaming runtime wait on startViewTransition and hold back the largest paint. The choice is
// made once per mount, so a boundary never switches modes and remounts its content.
export function Streamed({ fallback, children }: { fallback: ReactNode; children: ReactNode }) {
  const [animate] = useState(isHydrated);

  if (!animate) {
    return (
      <Suspense fallback={<div>{fallback}</div>}>
        <div>{children}</div>
      </Suspense>
    );
  }

  return (
    <Suspense
      fallback={
        <ViewTransition exit="skeleton-exit" default="none">
          <div>{fallback}</div>
        </ViewTransition>
      }
    >
      <ViewTransition enter="content-enter" default="none">
        <div>{children}</div>
      </ViewTransition>
    </Suspense>
  );
}
