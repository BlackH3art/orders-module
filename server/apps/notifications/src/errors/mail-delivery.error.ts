/** A (simulated) transient delivery failure: the email job is retried with backoff. */
export class MailDeliveryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MailDeliveryError';
  }
}
