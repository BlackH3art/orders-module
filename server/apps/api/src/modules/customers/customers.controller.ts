import { Controller, Get, Query } from '@nestjs/common';
import { CustomersService } from '@app/orders';
import { ZodValidationPipe } from '../../pipes/zod-validation.pipe';
import {
  CustomerLookupQuerySchema,
  toCustomerResponse,
  type CustomerLookupQuery,
  type CustomerResponse,
} from './customers.dto.schema';

@Controller('customers')
export class CustomersController {
  constructor(private readonly customers: CustomersService) {}

  /**
   * GET /api/customers/lookup?email= — identifies the customer placing an order
   * (there is no auth) and returns their delivery country, currency and coupons.
   */
  @Get('lookup')
  async lookup(
    @Query(new ZodValidationPipe(CustomerLookupQuerySchema))
    query: CustomerLookupQuery,
  ): Promise<CustomerResponse> {
    return toCustomerResponse(await this.customers.getByEmail(query.email));
  }
}
