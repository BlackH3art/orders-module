import type { PaymentAttempt, PaymentAttemptOutcome } from '@app/database';
import type { OrderDetails } from '@app/orders';

export interface PaymentRequest {
  orderId: string;
  /** Simulated provider result chosen by the customer. */
  outcome: PaymentAttemptOutcome;
  idempotencyKey: string;
}

export interface PaymentResult {
  order: OrderDetails;
  attempt: PaymentAttempt;
  /** false when an Idempotency-Key replay returned the recorded attempt. */
  created: boolean;
}
