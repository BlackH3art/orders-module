import type { FC } from 'react';
import { NavLink, Outlet, ScrollRestoration } from 'react-router';

import { Paths } from '@router/paths.ts';
import { cn } from '@lib/utils.ts';

const NAV_ITEMS = [
  { to: Paths.Products, label: 'Products', end: true },
  { to: Paths.Orders, label: 'Orders', end: false },
] as const;

export const AppLayout: FC = () => {
  return (
    <div className="min-h-svh bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex h-14 max-w-[1200px] items-center gap-6 px-6">
          <span className="font-semibold tracking-tight">Fena Orders</span>

          <nav className="flex items-center gap-1">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'rounded-xl px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground',
                    isActive && 'bg-muted text-foreground',
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-[1200px] px-6 py-7">
        <Outlet />
      </main>

      <ScrollRestoration />
    </div>
  );
};
