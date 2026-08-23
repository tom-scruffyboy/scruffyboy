'use client';

import { Money } from '@shopify/hydrogen-react';
import type { ComponentProps } from 'react';

// Thin wrapper over hydrogen-react's <Money>. The Storefront API hands us
// currencyCode as a plain string; hydrogen types it as its CurrencyCode enum.
// We cast once here so every call site stays currency-agnostic and cast-free.
type MoneyData = ComponentProps<typeof Money>['data'];

export function Price({
  amount,
  currencyCode,
}: {
  amount?: string | null;
  currencyCode?: string | null;
}) {
  if (!amount || !currencyCode) return null;
  return <Money data={{ amount, currencyCode } as MoneyData} />;
}
