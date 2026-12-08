import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types';
import type { OrderListResponse } from '../src/modules/orders/orders.dto.schema';
import { createTestApp } from './create-test-app';
import { createOrderFixtures } from './order-fixtures';

describe('GET /api/orders (e2e)', () => {
  let app: INestApplication<App>;
  let fx: Awaited<ReturnType<typeof createOrderFixtures>>;
  const placed: string[] = [];

  beforeAll(async () => {
    app = await createTestApp();
    fx = await createOrderFixtures(app);
    for (const quantity of [1, 2, 3]) {
      const res = await request(app.getHttpServer())
        .post('/api/orders')
        .send({
          email: fx.customer.email,
          items: [{ productId: fx.products.regular.id, quantity }],
        })
        .expect(201);
      placed.push((res.body as { id: string }).id);
    }
    // One order already paid, to exercise the status filter.
    await fx.prisma.order.update({
      where: { id: placed[0] },
      data: { status: 'confirmed', paymentStatus: 'paid', paidAt: new Date() },
    });
  });

  afterAll(async () => {
    await fx.cleanup();
    await app.close();
  });

  const list = (query: Record<string, string | number>) =>
    request(app.getHttpServer()).get('/api/orders').query(query);

  it("lists the customer's orders newest first, with paging", async () => {
    const res = await list({
      email: fx.customer.email.toUpperCase(),
      pageSize: 2,
    }).expect(200);
    const body = res.body as OrderListResponse;

    expect(body).toMatchObject({ page: 1, pageSize: 2, total: 3 });
    expect(body.items.map((o) => o.id)).toEqual([placed[2], placed[1]]);
    expect(body.items[0]).toMatchObject({
      itemCount: 3,
      paymentStatus: 'pending',
      lastPaymentOutcome: null,
    });
    expect(body.items[0].reference).toMatch(/^ORD-\d+$/);

    const page2 = (
      await list({ email: fx.customer.email, pageSize: 2, page: 2 })
    ).body as OrderListResponse;
    expect(page2.items.map((o) => o.id)).toEqual([placed[0]]);
  });

  it('filters by payment status', async () => {
    const res = await list({
      email: fx.customer.email,
      paymentStatus: 'paid',
    }).expect(200);
    const body = res.body as OrderListResponse;
    expect(body.total).toBe(1);
    expect(body.items[0].id).toBe(placed[0]);
  });

  it('returns an empty page for an unknown email and 400 for bad filters', async () => {
    const res = await list({ email: 'nobody@example.com' }).expect(200);
    expect(res.body).toMatchObject({ items: [], total: 0 });

    await list({ email: fx.customer.email, paymentStatus: 'lost' }).expect(400);
    await list({ email: fx.customer.email, pageSize: 1000 }).expect(400);
  });
});
