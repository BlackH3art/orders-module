/** A (simulated) transient provider failure: the refund job is retried with backoff. */
export class RefundProviderError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'RefundProviderError';
  }
}
