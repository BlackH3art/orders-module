import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import type { EnvironmentVariables } from '@app/config';

import { MailDeliveryError } from '../../errors/mail-delivery.error';
import type { MailMessage } from '../../interfaces/mail-message.interface';

/**
 * Simulated mail provider. Fails at random with EMAIL_FAILURE_RATE (0–1) to demonstrate
 * retries; a delivered message is logged (its content is stored on the Notification).
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  constructor(
    private readonly config: ConfigService<EnvironmentVariables, true>,
  ) {}

  async send(message: MailMessage): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, 50));

    if (
      Math.random() < this.config.get('EMAIL_FAILURE_RATE', { infer: true })
    ) {
      throw new MailDeliveryError(
        'Simulated provider failure: 421 service temporarily unavailable',
      );
    }

    this.logger.log(`Sent "${message.subject}" to ${message.to}`);
  }
}
