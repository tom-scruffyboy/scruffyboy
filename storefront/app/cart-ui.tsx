'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';

// Shared open/close state for the cart drawer, so the header button, the
// add-to-cart action, and the drawer itself all talk to one source of truth.
type CartUI = { open: boolean; setOpen: (v: boolean) => void };

const Ctx = createContext<CartUI>({ open: false, setOpen: () => {} });

export function CartUIProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return <Ctx.Provider value={{ open, setOpen }}>{children}</Ctx.Provider>;
}

export const useCartUI = () => useContext(Ctx);
