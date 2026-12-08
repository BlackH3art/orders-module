import { useState, type FC } from 'react';
import { Link } from 'react-router';

import { useListProducts } from '@api/generated/endpoints/products/products.ts';
import { Button } from '@shadcn/button.tsx';
import { Card, CardContent } from '@shadcn/card.tsx';

import { CheckoutItems } from '@components/checkout/CheckoutItems.tsx';
import { CheckoutStep } from '@components/checkout/CheckoutStep.tsx';
import { CouponPicker } from '@components/checkout/CouponPicker.tsx';
import { OrderSummary } from '@components/checkout/OrderSummary.tsx';
import { IdentifyCustomer } from '@components/customer/IdentifyCustomer.tsx';
import { COUPON_ERROR_CODES } from '@constants/coupon.constants.ts';
import { useCartQuote } from '@hooks/useCartQuote.ts';
import { useCustomer } from '@hooks/useCustomer.ts';
import { usePlaceOrder } from '@hooks/usePlaceOrder.ts';
import { Paths } from '@router/paths.ts';
import { useCartStore } from '@stores/cart.store.ts';
import { getApiError } from '@utils/api-error.utils.ts';

interface AppliedCoupon {
  email: string;
  code: string;
}

export const CheckoutPage: FC = () => {
  const items = useCartStore((state) => state.items);
  const products = useListProducts();
  const { email, customer } = useCustomer();
  const [coupon, setCoupon] = useState<AppliedCoupon>();
  const { placeOrder, isPending } = usePlaceOrder();

  const appliedCode = coupon && coupon.email === email ? coupon.code : undefined;
  const quote = useCartQuote(appliedCode);

  const quoteError = getApiError(quote.error);
  const couponError =
    quoteError && COUPON_ERROR_CODES.includes(quoteError.code) ? quoteError : undefined;
  const cartCategories = new Set(
    items.flatMap(({ productId }) => {
      const product = products.data?.find(({ id }) => id === productId);

      return product ? [product.category] : [];
    }),
  );
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const canPlaceOrder =
    customer !== undefined && quote.isSuccess && !quote.isPlaceholderData;

  if (items.length === 0) {
    return (
      <Card className="mx-auto max-w-md">
        <CardContent className="flex flex-col items-start gap-3">
          <h1 className="text-xl font-semibold">Your cart is empty</h1>
          <p className="text-sm text-muted-foreground">Add products to review an order.</p>
          <Button nativeButton={false} render={<Link to={Paths.Products} />}>
            Browse products
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Review order</h1>

      <div className="flex flex-wrap items-start gap-6">
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-6">
          <CheckoutStep step={1} title="Customer">
            <IdentifyCustomer />
          </CheckoutStep>

          <CheckoutStep step={2} title="Items">
            <CheckoutItems
              products={products.data}
              quoteLines={quote.isError ? undefined : quote.data?.lines}
              currency={customer?.orderCurrency}
            />
          </CheckoutStep>

          <CheckoutStep step={3} title="Discount coupon">
            {customer && email ? (
              <CouponPicker
                email={email}
                items={items}
                coupons={customer.coupons}
                cartCategories={cartCategories}
                appliedCode={appliedCode}
                quoteCouponError={couponError}
                onApply={(code) => setCoupon({ email, code })}
                onRemove={() => setCoupon(undefined)}
              />
            ) : (
              <p className="text-sm text-muted-foreground">
                Enter your email to see your coupons.
              </p>
            )}
          </CheckoutStep>
        </div>

        <aside className="flex-[1_1_300px] lg:sticky lg:top-6">
          <OrderSummary
            quote={quote.isError ? undefined : quote.data}
            isLoading={customer !== undefined && quote.isLoading}
            isStale={quote.isPlaceholderData}
            error={quoteError}
            itemCount={itemCount}
            canPlaceOrder={canPlaceOrder}
            isPlacing={isPending}
            onPlaceOrder={() => {
              if (email) placeOrder({ email, items, couponCode: appliedCode });
            }}
          />
        </aside>
      </div>
    </div>
  );
};
