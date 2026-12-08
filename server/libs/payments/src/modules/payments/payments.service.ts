import { Injectable } from '@nestjs/common';

import { DomainError, ErrorCode } from '@app/common';
import { isUniqueViolation, PrismaService } from '@app/database';
import { assertPayable, OrdersService } from '@app/orders';

import type { PaymentRequest, PaymentResult } from './payments.types';

import { SIMULATED_DECLINE_REASON } from '../../constants/payment.constants';

@Injectable()
export class PaymentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly orders: OrdersService,
  ) {}

  /**
   * Records a simulated payment attempt. A failed attempt leaves the order payable; a
   * successful one confirms the order in the same transaction (see OrdersService.confirmPayment).
   * The Idempotency-Key makes retries return the recorded attempt instead of paying twice.
   */
  async pay(request: PaymentRequest): Promise<PaymentResult> {
    const replay = await this.findReplay(request);

    if (replay) return replay;

    const order = await this.orders.getById(request.orderId);
    const now = new Date();

    assertPayable(order, now);

    try {
      const attempt = await this.prisma.$transaction(async (tx) => {
        const attempt = await tx.paymentAttempt.create({
          data: {
            orderId: order.id,
            outcome: request.outcome,
            amountMinor: order.totalMinor,
            currency: order.currency,
            failureReason:
              request.outcome === 'failed' ? SIMULATED_DECLINE_REASON : null,
            idempotencyKey: request.idempotencyKey,
            createdAt: now,
          },
        });

        if (request.outcome === 'succeeded') {
          await this.orders.confirmPayment(tx, order, now);
        }

        return attempt;
      });

      return {
        order: await this.orders.getById(order.id),
        attempt,
        created: true,
      };
    } catch (error) {
      if (isUniqueViolation(error)) {
        const replay = await this.findReplay(request);

        if (replay) return replay;
      }

      throw error;
    }
  }

  /** @throws DomainError IDEMPOTENCY_KEY_REUSED when the key was used for another order or outcome */
  private async findReplay(
    request: PaymentRequest,
  ): Promise<PaymentResult | null> {
    const attempt = await this.prisma.paymentAttempt.findUnique({
      where: { idempotencyKey: request.idempotencyKey },
    });

    if (!attempt) return null;

    if (
      attempt.orderId !== request.orderId ||
      attempt.outcome !== request.outcome
    ) {
      throw new DomainError(
        ErrorCode.IdempotencyKeyReused,
        'This Idempotency-Key was already used for a different request',
      );
    }

    return {
      order: await this.orders.getById(attempt.orderId),
      attempt,
      created: false,
    };
  }
}
