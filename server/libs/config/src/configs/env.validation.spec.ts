import { validateEnv } from './env.validation';

const base = {
  DATABASE_URL: 'postgresql://orders:orders@localhost:5432/orders_test',
  REDIS_URL: 'redis://localhost:6379',
};

describe('validateEnv', () => {
  it('applies defaults and coerces numeric strings', () => {
    const env = validateEnv({
      ...base,
      PORT: '3001',
      EMAIL_FAILURE_RATE: '0.3',
      REFUND_FAILURE_RATE: '0.2',
    });

    expect(env).toMatchObject({
      APP_ENV: 'dev',
      NODE_ENV: 'development',
      PORT: 3001,
      PAYMENT_EXPIRY_MINUTES: 10,
      EMAIL_FAILURE_RATE: 0.3,
      REFUND_FAILURE_RATE: 0.2,
    });
  });

  it.each([
    ['missing DATABASE_URL', { DATABASE_URL: undefined }, 'DATABASE_URL'],
    [
      'non-postgres DATABASE_URL',
      { DATABASE_URL: 'mysql://x/db' },
      'DATABASE_URL',
    ],
    ['non-redis REDIS_URL', { REDIS_URL: 'http://localhost' }, 'REDIS_URL'],
    ['unknown APP_ENV', { APP_ENV: 'production' }, 'APP_ENV'],
    ['non-numeric PORT', { PORT: 'abc' }, 'PORT'],
    [
      'EMAIL_FAILURE_RATE above 1',
      { EMAIL_FAILURE_RATE: '2' },
      'EMAIL_FAILURE_RATE',
    ],
    [
      'negative REFUND_FAILURE_RATE',
      { REFUND_FAILURE_RATE: '-0.1' },
      'REFUND_FAILURE_RATE',
    ],
  ])('rejects %s', (_case, override, field) => {
    expect(() => validateEnv({ ...base, ...override })).toThrow(field);
  });
});
