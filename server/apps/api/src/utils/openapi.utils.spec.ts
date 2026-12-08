import { findDanglingSchemaRefs, removeFormatPatterns } from './openapi.utils';

describe('removeFormatPatterns', () => {
  it('drops patterns that duplicate a format, keeps other patterns', () => {
    expect(
      removeFormatPatterns({
        properties: {
          at: { type: 'string', format: 'date-time', pattern: '^\\d{4}…' },
          code: { type: 'string', pattern: '^[A-Z]+$' },
          tags: [{ format: 'uuid', pattern: '…' }],
        },
      }),
    ).toEqual({
      properties: {
        at: { type: 'string', format: 'date-time' },
        code: { type: 'string', pattern: '^[A-Z]+$' },
        tags: [{ format: 'uuid' }],
      },
    });
  });
});

describe('findDanglingSchemaRefs', () => {
  it('lists refs to schemas missing from components', () => {
    expect(
      findDanglingSchemaRefs({
        components: { schemas: { Product: {} } },
        paths: {
          '/a': { items: { $ref: '#/components/schemas/Product' } },
          '/b': { items: { $ref: '#/components/schemas/ProductResponseDto' } },
        },
      } as never),
    ).toEqual(['ProductResponseDto']);
  });
});
