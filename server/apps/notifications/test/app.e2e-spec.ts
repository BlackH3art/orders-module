import { Test, TestingModule } from '@nestjs/testing';
import { INestApplicationContext } from '@nestjs/common';
import { NotificationsModule } from './../src/notifications.module';

describe('Notifications (e2e)', () => {
  let app: INestApplicationContext;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [NotificationsModule],
    }).compile();

    app = await moduleFixture.init();
  });

  it('bootstraps the application context', () => {
    expect(app).toBeDefined();
  });

  afterEach(async () => {
    await app.close();
  });
});
