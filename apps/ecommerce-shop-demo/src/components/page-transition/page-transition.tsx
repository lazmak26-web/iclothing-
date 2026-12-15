"use client";

import { usePathname } from "next/navigation";
import { type ReactNode, ViewTransition } from "react";
import "./page-transition.scss";

// Moving to another page: the old one lifts away quickly, the new one rises into place
// (::view-transition-*(.page-exit / .page-enter) in styles/base/_motion.scss). Keyed by the
// path, so a filter or a sort on the same page (only the query changes) doesn't animate.
// Back and Forward swap without animation, as the browser restores their scroll position.
export function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <ViewTransition key={pathname} enter="page-enter" exit="page-exit" update="none" default="none">
      {/* One box, so a page is one snapshot rather than one per section. */}
      <div className="page-transition">{children}</div>
    </ViewTransition>
  );
}
