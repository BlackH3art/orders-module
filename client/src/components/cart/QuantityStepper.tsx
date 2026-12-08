import type { FC } from 'react';
import { Minus, Plus } from 'lucide-react';

import { Button } from '@shadcn/button.tsx';

interface QuantityStepperProps {
  label: string;
  quantity: number;
  canIncrement: boolean;
  onChange: (quantity: number) => void;
}

export const QuantityStepper: FC<QuantityStepperProps> = ({
  label,
  quantity,
  canIncrement,
  onChange,
}) => {
  return (
    <div className="flex items-center gap-1">
      <Button
        variant="outline"
        size="icon-sm"
        aria-label={`Remove one ${label}`}
        onClick={() => onChange(quantity - 1)}
      >
        <Minus />
      </Button>
      <span className="w-7 text-center text-sm tabular-nums" aria-label="Quantity">
        {quantity}
      </span>
      <Button
        variant="outline"
        size="icon-sm"
        aria-label={`Add one ${label}`}
        disabled={!canIncrement}
        onClick={() => onChange(quantity + 1)}
      >
        <Plus />
      </Button>
    </div>
  );
};
