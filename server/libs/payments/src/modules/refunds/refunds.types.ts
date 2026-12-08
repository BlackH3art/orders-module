import type { Refund } from '@app/database';
import type { OrderDetails } from '@app/orders';

export interface RefundResult {
  order: OrderDetails;
  refund: Refund;
  /** false when the order already had a refund (repeated request). */
  created: boolean;
}
