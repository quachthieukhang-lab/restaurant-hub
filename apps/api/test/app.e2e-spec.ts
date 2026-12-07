import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { API_PREFIX } from './../src/config/app.config.js';
import { configureApp } from './../src/configure-app.js';

describe('Restaurant Hub API (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('GET /api/health returns ok', async () => {
    const response = await request(app.getHttpServer())
      .get(`/${API_PREFIX}/health`)
      .expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.data.status).toBe('ok');
  });

  it('POST /api/auth/login rejects an invalid body with the error envelope', async () => {
    const response = await request(app.getHttpServer())
      .post(`/${API_PREFIX}/auth/login`)
      .send({ email: 'not-an-email', password: '' })
      .expect(400);

    expect(response.body).toMatchObject({ success: false, data: null });
    expect(typeof response.body.error).toBe('string');
  });

  it('POST /api/menu/categories requires sign-in', async () => {
    const response = await request(app.getHttpServer())
      .post(`/${API_PREFIX}/menu/categories`)
      .send({ name: 'Món mới' })
      .expect(401);

    expect(response.body).toMatchObject({ success: false, data: null });
  });

  it('GET /api/auth/me requires sign-in', async () => {
    await request(app.getHttpServer())
      .get(`/${API_PREFIX}/auth/me`)
      .expect(401);
  });

  it('GET /api/menu/categories rejects a forged session cookie', async () => {
    await request(app.getHttpServer())
      .get(`/${API_PREFIX}/menu/categories`)
      .set('Cookie', 'rh_session=eyJzdWIiOjEsImV4cCI6OTk5OTk5OTk5OX0.forged')
      .expect(401);
  });
});
