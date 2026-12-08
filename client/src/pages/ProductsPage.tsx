import { useState, type FC } from 'react';
import { CircleAlert } from 'lucide-react';

import { useListProducts } from '@api/generated/endpoints/products/products.ts';
import { Alert, AlertAction, AlertDescription, AlertTitle } from '@shadcn/alert.tsx';
import { Button } from '@shadcn/button.tsx';
import { Card, CardContent, CardHeader, CardTitle } from '@shadcn/card.tsx';
import { Skeleton } from '@shadcn/skeleton.tsx';

import { CartPanel } from '@components/cart/CartPanel.tsx';
import { IdentifyCustomer } from '@components/customer/IdentifyCustomer.tsx';
import { CategoryTabs } from '@components/products/CategoryTabs.tsx';
import { ProductCard } from '@components/products/ProductCard.tsx';
import { CategoryFilter } from '@enums/category-filter.enum.ts';
import { useCustomer } from '@hooks/useCustomer.ts';
import { useCartStore } from '@stores/cart.store.ts';
import { matchesCategory } from '@utils/product.utils.ts';

export const ProductsPage: FC = () => {
  const [filter, setFilter] = useState<CategoryFilter>(CategoryFilter.All);
  const products = useListProducts();
  const { customer } = useCustomer();
  const cartItems = useCartStore((state) => state.items);
  const addToCart = useCartStore((state) => state.add);

  const visible = products.data?.filter((product) => matchesCategory(product, filter));

  return (
    <div className="flex flex-wrap items-start gap-6">
      <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-6">
        <Card size="sm">
          <CardContent>
            <IdentifyCustomer />
          </CardContent>
        </Card>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-semibold">Products</h1>
          <CategoryTabs value={filter} onChange={setFilter} />
        </div>

        {products.isError && (
          <Alert variant="destructive">
            <CircleAlert />
            <AlertTitle>Couldn't load products</AlertTitle>
            <AlertDescription>Check your connection and try again.</AlertDescription>
            <AlertAction>
              <Button variant="outline" size="sm" onClick={() => void products.refetch()}>
                Retry
              </Button>
            </AlertAction>
          </Alert>
        )}

        <div className="grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-4">
          {products.isLoading &&
            Array.from({ length: 6 }, (_, index) => (
              <Skeleton key={index} className="h-56 rounded-xl" />
            ))}

          {visible?.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              currency={customer?.orderCurrency}
              quantityInCart={
                cartItems.find((item) => item.productId === product.id)?.quantity ?? 0
              }
              onAdd={addToCart}
            />
          ))}
        </div>

        {visible?.length === 0 && (
          <p className="text-sm text-muted-foreground">No products in this category.</p>
        )}
      </div>

      <aside className="sticky top-6 hidden flex-[1_1_300px] lg:block">
        <Card>
          <CardHeader>
            <CardTitle>Cart</CardTitle>
          </CardHeader>
          <CardContent>
            <CartPanel />
          </CardContent>
        </Card>
      </aside>
    </div>
  );
};
