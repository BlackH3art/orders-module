import { useState, type FC, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { getQuoteOrderQueryOptions } from '@api/generated/endpoints/orders/orders.ts';
import type {
  Coupon,
  ErrorResponse,
  OrderItem,
  ProductCategory,
} from '@api/generated/models/index.ts';
import { Badge } from '@shadcn/badge.tsx';
import { Button } from '@shadcn/button.tsx';
import { Input } from '@shadcn/input.tsx';

import { BADGE_TONES } from '@constants/badge.constants.ts';
import { CATEGORY_LABELS } from '@constants/labels.constants.ts';
import { CouponState } from '@enums/coupon-state.enum.ts';
import { getApiError } from '@utils/api-error.utils.ts';
import { getCouponState, normalizeCouponCode } from '@utils/coupon.utils.ts';


interface CouponPickerProps {
  email: string;
  items: OrderItem[];
  coupons: Coupon[];
  cartCategories: ReadonlySet<ProductCategory | null>;
  appliedCode: string | undefined;
  quoteCouponError: ErrorResponse | undefined;
  onApply: (code: string) => void;
  onRemove: () => void;
}

export const CouponPicker: FC<CouponPickerProps> = ({
  email,
  items,
  coupons,
  cartCategories,
  appliedCode,
  quoteCouponError,
  onApply,
  onRemove,
}) => {
  const STATE_BADGES: Record<CouponState, { label: string; tone: string }> = {
    [CouponState.Eligible]: { label: 'Eligible', tone: BADGE_TONES.success },
    [CouponState.Applied]: { label: 'Applied', tone: 'border-transparent bg-foreground text-background' },
    [CouponState.Expired]: { label: 'Expired', tone: BADGE_TONES.neutral },
    [CouponState.NoMatchingItems]: { label: 'No matching items', tone: BADGE_TONES.warning },
  };

  const queryClient = useQueryClient();
  
  const [draft, setDraft] = useState('');
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string>();

  const apply = async (rawCode: string) => {
    const couponCode = normalizeCouponCode(rawCode);

    if (!couponCode) return;

    setChecking(true);
    setError(undefined);

    try {
      await queryClient.fetchQuery(getQuoteOrderQueryOptions({ email, items, couponCode }));
      onApply(couponCode);
      setDraft('');
    } catch (quoteError) {
      setError(getApiError(quoteError)?.message ?? "Couldn't check the coupon");
    } finally {
      setChecking(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void apply(draft);
  };

  const message = error ?? quoteCouponError?.message;

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={handleSubmit} className="flex gap-2">
        <Input
          aria-label="Coupon code"
          placeholder="Coupon code"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />
        <Button type="submit" variant="outline" disabled={checking || !draft.trim()}>
          Apply
        </Button>
      </form>

      {message && <p className="text-sm text-destructive">{message}</p>}

      {coupons.length > 0 && (
        <ul className="flex flex-col divide-y divide-border">
          {coupons.map((coupon) => {
            const state = getCouponState(coupon, appliedCode, cartCategories);
            const badge = STATE_BADGES[state];

            return (
              <li key={coupon.code} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0 text-sm">
                  <p className="font-mono font-medium">{coupon.code}</p>
                  <p className="text-muted-foreground">
                    {coupon.discountPercentage}% off{' '}
                    {coupon.category ? CATEGORY_LABELS[coupon.category].toLowerCase() : 'everything'}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Badge variant="outline" className={badge.tone}>
                    {badge.label}
                  </Badge>
                  {state === CouponState.Applied ? (
                    <Button variant="ghost" size="sm" onClick={onRemove}>
                      Remove
                    </Button>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={checking || state !== CouponState.Eligible}
                      onClick={() => void apply(coupon.code)}
                    >
                      Apply
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};
