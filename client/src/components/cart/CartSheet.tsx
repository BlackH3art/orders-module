import { useState, type FC } from 'react';
import { ShoppingCart } from 'lucide-react';

import { Button } from '@shadcn/button.tsx';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@shadcn/sheet.tsx';

import { useCartStore } from '@stores/cart.store.ts';

import { CartPanel } from './CartPanel.tsx';

export const CartSheet: FC = () => {
  const [open, setOpen] = useState(false);

  const count = useCartStore((state) =>
    state.items.reduce((sum, item) => sum + item.quantity, 0),
  );

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger render={<Button variant="outline" size="sm" />}>
        <ShoppingCart />
        Cart
        <span className="tabular-nums text-muted-foreground">{count}</span>
      </SheetTrigger>

      <SheetContent>
        <SheetHeader>
          <SheetTitle>Cart</SheetTitle>
        </SheetHeader>
        <div className="px-4">
          <CartPanel onCheckout={() => setOpen(false)} />
        </div>
      </SheetContent>
    </Sheet>
  );
};
