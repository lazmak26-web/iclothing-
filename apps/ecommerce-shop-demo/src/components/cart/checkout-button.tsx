"use client";

import { LockIcon } from "@nuvui/icons";
import { Button, toast } from "@nuvui/react";
import { CtaLabel } from "@/components/cta/cta-label";
import { cx } from "@/lib/cx";

// The demo has no payment provider. Point this at Shopify's checkout URL, a Stripe Checkout
// session created in a Server Action, or your own flow.
export function CheckoutButton({ className }: { className?: string }) {
  return (
    <Button
      className={cx("cta", className)}
      size="lg"
      onClick={() =>
        toast("Checkout isn't connected yet", {
          intent: "info",
          description:
            "This is a demo store. Connect Shopify, Stripe or your own checkout to take payments.",
        })
      }
    >
      <CtaLabel>
        <LockIcon size={16} />
        Secure checkout
      </CtaLabel>
    </Button>
  );
}
