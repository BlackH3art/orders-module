import { createBrowserRouter, redirect } from 'react-router';

import { AppLayout } from '@layouts/AppLayout.tsx';
import { CheckoutPage } from '@pages/CheckoutPage.tsx';
import { NotFoundPage } from '@pages/NotFoundPage.tsx';
import { OrderDetailsPage } from '@pages/OrderDetailsPage.tsx';
import { OrdersPage } from '@pages/OrdersPage.tsx';
import { ProductsPage } from '@pages/ProductsPage.tsx';
import { RouteErrorPage } from '@pages/RouteErrorPage.tsx';

import { Paths } from './paths.ts';

export const router = createBrowserRouter([
  {
    Component: AppLayout,
    ErrorBoundary: RouteErrorPage,
    children: [
      { 
        path: Paths.Home, 
        loader: () => redirect(Paths.Products)
      },
      {
        path: Paths.Products,
        element: <ProductsPage />,
      },
      {
        path: Paths.Checkout,
        element: <CheckoutPage />,
      },
      {
        path: Paths.Orders,
        element: <OrdersPage />,
      },
      {
        path: Paths.OrderDetails,
        element: <OrderDetailsPage />,
      },
      {
        path: '*',
        element: <NotFoundPage />,
      },
    ],
  },
]);
