import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { CustomersService } from '@app/orders';

import {
  CustomerLookupQueryDto,
  CustomerLookupQuerySchema,
  CustomerResponseDto,
  toCustomerResponse,
  type CustomerResponse,
} from './customers.dto.schema';

import { ApiErrorResponses } from '../../decorators/api-error-responses.decorator';
import { ZodValidationPipe } from '../../pipes/zod-validation.pipe';

@ApiTags('customers')
@Controller('customers')
export class CustomersController {
  constructor(private readonly customers: CustomersService) {}

  @Get('lookup')
  @ApiOperation({
    operationId: 'lookupCustomer',
    summary: 'Identify the customer by email (no auth)',
    description:
      'Returns delivery country, order currency and discount coupons.',
  })
  @ApiOkResponse({ type: CustomerResponseDto })
  @ApiErrorResponses(HttpStatus.BAD_REQUEST, HttpStatus.NOT_FOUND)
  async lookup(
    @Query(new ZodValidationPipe(CustomerLookupQuerySchema))
    query: CustomerLookupQueryDto,
  ): Promise<CustomerResponse> {
    return toCustomerResponse(await this.customers.getByEmail(query.email));
  }
}
