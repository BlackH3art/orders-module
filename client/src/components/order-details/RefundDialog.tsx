import { useState, type FC } from 'react';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@shadcn/alert-dialog.tsx';
import { Button } from '@shadcn/button.tsx';

interface RefundDialogProps {
  amount: string;
  disabled: boolean;
  onConfirm: () => void;
}

export const RefundDialog: FC<RefundDialogProps> = ({ amount, disabled, onConfirm }) => {
  const [open, setOpen] = useState(false);

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger render={<Button variant="outline" className="w-full" disabled={disabled} />}>
        Request full refund ({amount})
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Refund {amount}?</AlertDialogTitle>
          <AlertDialogDescription>
            The full amount is refunded to the original payment method. Partial refunds aren't
            supported, and a refund can't be cancelled.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => {
              setOpen(false);
              onConfirm();
            }}
          >
            Request refund
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
