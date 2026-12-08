import type { INestApplicationContext } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Job } from 'bullmq';
import { randomUUID } from 'node:crypto';

import { PrismaService } from '@app/database';
import { OrdersService } from '@app/orders';
import type { OrderJobData } from '@app/queue';

import { MailService } from '../src/modules/mail/mail.service';
import { OrderConfirmationProcessor } from '../src/modules/order-confirmation/order-confirmation.processor';
import { OrderConfirmationService } from '../src/modules/order-confirmation/order-confirmation.service';
import { NotificationsModule } from '../src/notifications.module';

describe('Order confirmation email (e2e)', () => {
  let app: INestApplicationContext;
  let prisma: PrismaService;
  let service: OrderConfirmationService;
  const mail = { send: jest.fn<Promise<void>, [unknown]>() };
  const tag = randomUUID().slice(0, 8);
  let customerId: string;
  let productId: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [NotificationsModule],
    })
      .overrideProvider(MailService)
      .useValue(mail)
      .compile();

    app = await moduleRef.init();
    prisma = app.get(PrismaService);
    service = app.get(OrderConfirmationService);

    customerId = (
      await prisma.customer.create({
        data: {
          name: 'Mail Test',
          email: `mail-${tag}@example.com`,
          deliveryCountry: 'GB',
          orderCurrency: 'GBP',
        },
      })
    ).id;
    productId = (
      await prisma.product.create({
        data: {
          name: `Mail product ${tag}`,
          shortDescription: 'notifications e2e fixture',
          inStock: 10,
          priceGbpMinor: 2500,
        },
      })
    ).id;
  });

  afterAll(async () => {
    await prisma.order.deleteMany({ where: { customerId } });
    await prisma.product.delete({ where: { id: productId } });
    await prisma.customer.delete({ where: { id: customerId } });
    await app.close();
  });

  beforeEach(() => mail.send.mockReset());

  /** A paid order, set directly in the DB so no outbox event reaches a running worker. */
  const paidOrder = async (): Promise<string> => {
    const { order } = await app.get(OrdersService).create({
      email: `mail-${tag}@example.com`,
      items: [{ productId, quantity: 1 }],
    });

    await prisma.order.update({
      where: { id: order.id },
      data: { status: 'confirmed', paymentStatus: 'paid', paidAt: new Date() },
    });

    return order.id;
  };

  const notificationOf = (orderId: string) =>
    prisma.notification.findFirstOrThrow({ where: { orderId } });

  it('a temporary failure is retried; the order stays paid; the email is sent once', async () => {
    const orderId = await paidOrder();

    mail.send.mockRejectedValueOnce(new Error('421 try again later'));

    await expect(
      service.send(orderId, { finalAttempt: false }),
    ).rejects.toThrow('421');
    expect(await notificationOf(orderId)).toMatchObject({
      status: 'pending',
      attempts: 1,
      lastError: expect.stringContaining('421') as string,
    });
    expect(
      (await prisma.order.findUniqueOrThrow({ where: { id: orderId } }))
        .paymentStatus,
    ).toBe('paid');

    mail.send.mockResolvedValueOnce(undefined);

    await expect(service.send(orderId, { finalAttempt: false })).resolves.toBe(
      'sent',
    );
    expect(await notificationOf(orderId)).toMatchObject({
      status: 'sent',
      attempts: 2,
      lastError: null,
      sentAt: expect.any(Date) as Date,
      subject: expect.stringMatching(/^Order ORD-\d+ confirmed$/) as string,
    });

    // A duplicate job (at-least-once delivery) doesn't send it again.
    await expect(service.send(orderId, { finalAttempt: false })).resolves.toBe(
      'already-sent',
    );
    expect(mail.send).toHaveBeenCalledTimes(2);
  });

  it('marks the notification failed after the last attempt; the order is unaffected', async () => {
    const orderId = await paidOrder();
    const processor = app.get(OrderConfirmationProcessor);

    mail.send.mockRejectedValue(new Error('provider down'));

    await expect(
      processor.process({
        data: { orderId },
        attemptsMade: 5,
        opts: { attempts: 6 },
      } as Job<OrderJobData>),
    ).rejects.toThrow('provider down');

    const order = await app.get(OrdersService).getById(orderId);

    expect((await notificationOf(orderId)).status).toBe('failed');
    expect(order).toMatchObject({ status: 'confirmed', paymentStatus: 'paid' });
  });

  it('skips orders that are unpaid or no longer exist', async () => {
    const { order } = await app.get(OrdersService).create({
      email: `mail-${tag}@example.com`,
      items: [{ productId, quantity: 1 }],
    });

    await expect(service.send(order.id, { finalAttempt: false })).resolves.toBe(
      'skipped',
    );
    await expect(
      service.send(randomUUID(), { finalAttempt: false }),
    ).resolves.toBe('skipped');
    expect(mail.send).not.toHaveBeenCalled();
  });
});
