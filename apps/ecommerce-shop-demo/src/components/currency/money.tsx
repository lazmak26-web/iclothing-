"use client";

import { AnimatedNumber } from "@nuvui/react";
import { site } from "@/lib/site";

interface MoneyProps {
  /** The amount in US dollars, the catalog's currency. */
  usd: number;
  /** Leave out the cents, for round figures in running text such as a threshold. */
  whole?: boolean;
  className?: string;
}

// An amount in the store's currency. When the amount changes, the digits that differ roll to the new value; the server's HTML already has the right figure.
export function Money({ usd, whole = false, className }: MoneyProps) {
  const digits = whole ? 0 : 2;

  return (
    <AnimatedNumber
      {...(className ? { className } : {})}
      value={whole ? Math.round(usd) : usd}
      currency={site.currency}
      locale={site.locale}
      minimumFractionDigits={digits}
      maximumFractionDigits={digits}
    />
  );
}
