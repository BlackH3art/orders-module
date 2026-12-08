import { Injectable } from '@nestjs/common';

import { DomainError, ErrorCode } from '@app/common';
import { PrismaService } from '@app/database';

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
}
