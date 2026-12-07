import { Test, TestingModule } from '@nestjs/testing';
import { HealthController } from './health.controller.js';
import { HealthService } from './health.service.js';

describe('HealthController', () => {
  let controller: HealthController;

  beforeEach(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [HealthService],
    }).compile();

    controller = moduleRef.get(HealthController);
  });

  it('returns ok status wrapped in the API envelope', () => {
    const result = controller.check();

    expect(result.success).toBe(true);
    expect(result.error).toBeNull();
    expect(result.data?.status).toBe('ok');
    expect(result.data?.service).toBe('restaurant-hub-api');
  });
});
