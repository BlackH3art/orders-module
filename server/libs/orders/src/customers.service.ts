import { Injectable } from '@nestjs/common';
import { DomainError, ErrorCode } from '@app/common';
import { PrismaService } from '@app/database';
import type { CustomerWithCoupons } from './orders.types';

/** Emails are stored trimmed + lowercased; every lookup normalises its input the same way. */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** Read access to the (seeded, externally managed) customers. */
@Injectable()
export class CustomersService {
  constructor(private readonly prisma: PrismaService) {}

  /** @throws DomainError CUSTOMER_NOT_FOUND */
  async getByEmail(email: string): Promise<CustomerWithCoupons> {
    const customer = await this.prisma.customer.findUnique({
      where: { email: normalizeEmail(email) },
      include: { discountCoupons: { orderBy: { code: 'asc' } } },
    });
    if (!customer) {
      throw new DomainError(
        ErrorCode.CustomerNotFound,
        'No customer uses this email address',
      );
    }
    return customer;
  }
}
