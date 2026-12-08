import { toRedisConnection } from './redis-connection.utils';

describe('toRedisConnection', () => {
  it('parses host, port and database', () => {
    expect(toRedisConnection('redis://localhost:6380/2')).toMatchObject({
      host: 'localhost',
      port: 6380,
      db: 2,
      tls: undefined,
    });
  });

  it('defaults the port, decodes credentials and enables TLS for rediss', () => {
    expect(
      toRedisConnection('rediss://user:p%40ss@cache.internal'),
    ).toMatchObject({
      host: 'cache.internal',
      port: 6379,
      username: 'user',
      password: 'p@ss',
      db: 0,
      tls: {},
    });
  });
});
