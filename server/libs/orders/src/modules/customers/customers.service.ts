import { Injectable } from '@nestjs/common';

import { DomainError, ErrorCode } from '@app/common';
import { PrismaService, type Prisma } from '@app/database';

import type { CustomerWithCoupons } from './customers.types';

import { normalizeEmail } from '../../utils/email.utils';

@Injectable()
export class CustomersService {
  constructor(private readonly prisma: PrismaService) {}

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

  async recordCompletedOrder(
    tx: Prisma.TransactionClient,
    customerId: string,
  ): Promise<void> {
    await tx.customer.update({
      where: { id: customerId },
      data: { completedOrdersCount: { increment: 1 } },
    });
  }

  async recordAbandonedOrder(
    tx: Prisma.TransactionClient,
    customerId: string,
  ): Promise<void> {
    await tx.customer.update({
      where: { id: customerId },
      data: { abandonedOrdersCount: { increment: 1 } },
    });
  }
}
