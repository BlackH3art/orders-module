import { Test, TestingModule } from '@nestjs/testing';
import { INestApplicationContext } from '@nestjs/common';
import { WorkerModule } from './../src/worker.module';

describe('Worker (e2e)', () => {
  let app: INestApplicationContext;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [WorkerModule],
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
