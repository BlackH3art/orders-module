/** Payload of every per-order job. Jobs carry ids only; handlers read current state from the DB. */
export interface OrderJobData {
  orderId: string;
}
