import type { Prisma } from '../generated/prisma/client';

/**
 * Initial customers and products, taken from the demo data in the design prototype
 * (.doc/frontend-design-handoff/reference/fena-orders-prototype.dc.html).
 * They cover every case the UI distinguishes: GB/GBP and IE/EUR customers, active,
 * expired and category coupons, low stock, backorder, out of stock and a EUR-only product.
 * Ids are not set here: Prisma generates them (uuid v7) on insert.
 */

export const SEED_CUSTOMERS: Prisma.CustomerCreateInput[] = [
  {
    name: 'Alex Morgan',
    email: 'alex@example.com',
    deliveryCountry: 'GB',
    orderCurrency: 'GBP',
    discountCoupons: {
      create: [
        {
          code: 'SPRING10',
          discountPercentage: 10,
          category: 'furniture',
          expired: false,
        },
        {
          code: 'WELCOME5',
          discountPercentage: 5,
          category: null,
          expired: false,
        },
        {
          code: 'TECH15',
          discountPercentage: 15,
          category: 'electronics',
          expired: true,
        },
      ],
    },
  },
  {
    name: 'Siobhán Byrne',
    email: 'siobhan@example.ie',
    deliveryCountry: 'IE',
    orderCurrency: 'EUR',
    discountCoupons: {
      create: [
        {
          code: 'ELEC20',
          discountPercentage: 20,
          category: 'electronics',
          expired: false,
        },
        {
          code: 'OLD10',
          discountPercentage: 10,
          category: null,
          expired: true,
        },
      ],
    },
  },
  {
    name: 'Jordan Lee',
    email: 'jordan@example.com',
    deliveryCountry: 'GB',
    orderCurrency: 'GBP',
  },
];

export const SEED_PRODUCTS: Prisma.ProductCreateManyInput[] = [
  {
    name: 'Oak dining table',
    shortDescription: 'Solid oak, seats six. Oiled finish.',
    category: 'furniture',
    priceGbpMinor: 44900,
    priceEurMinor: 52900,
    inStock: 4,
    allowSellingWhenOutOfStock: false,
  },
  {
    name: 'Wireless headphones',
    shortDescription: 'Over-ear, noise cancelling, 30-hour battery.',
    category: 'electronics',
    priceGbpMinor: 12900,
    priceEurMinor: 14900,
    inStock: 23,
    allowSellingWhenOutOfStock: false,
  },
  {
    name: 'Linen armchair',
    shortDescription: 'Deep seat with removable, washable covers.',
    category: 'furniture',
    priceGbpMinor: 31900,
    priceEurMinor: 37500,
    inStock: 0,
    allowSellingWhenOutOfStock: true,
  },
  {
    name: '27" 4K monitor',
    shortDescription: 'IPS panel, USB-C with 65W charging.',
    category: 'electronics',
    priceGbpMinor: 27900,
    priceEurMinor: 32900,
    inStock: 0,
    allowSellingWhenOutOfStock: false,
  },
  {
    name: 'Ceramic desk lamp',
    shortDescription: 'Warm dimmable LED, handmade base.',
    category: null,
    priceGbpMinor: 3900,
    priceEurMinor: 4500,
    inStock: 58,
    allowSellingWhenOutOfStock: false,
  },
  {
    name: 'USB-C dock',
    shortDescription: 'Dual display, 10 ports. Sold in EUR only.',
    category: 'electronics',
    priceGbpMinor: null,
    priceEurMinor: 9900,
    inStock: 12,
    allowSellingWhenOutOfStock: false,
  },
];
