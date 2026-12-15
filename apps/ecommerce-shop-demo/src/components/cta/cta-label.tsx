import { ArrowRightIcon } from "@nuvui/icons";
import type { ReactNode } from "react";
import "./cta.scss";

// What goes inside a Button with className="cta": a dot that floods the button with color on
// hover, the words, and an arrow that leaves on one side and returns on the other. The idea of
// the dot is from Magic UI's interactive hover button.
export function CtaLabel({ children, arrow = true }: { children: ReactNode; arrow?: boolean }) {
  return (
    <>
      <span className="cta__dot" aria-hidden="true" />
      <span className="cta__text">{children}</span>
      {arrow && (
        <span className="cta__arrow" aria-hidden="true">
          <ArrowRightIcon size={16} className="cta__arrow-out" />
          <ArrowRightIcon size={16} className="cta__arrow-in" />
        </span>
      )}
    </>
  );
}
