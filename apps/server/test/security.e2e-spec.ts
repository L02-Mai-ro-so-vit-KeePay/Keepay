import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { loadEnv, parseEnv } from '../src/config/env';
import { PrismaService } from '../src/prisma/prisma.service';
import { UsersRepository } from '../src/modules/users/users.repository';
import { InMemoryUsersRepository } from './support/in-memory.repositories';

describe('Bảo mật HTTP (e2e, cấu hình production)', () => {
  let app: NestExpressApplication;
  const http = () => request(app.getHttpServer());
  const login = (phone: string, password: string, ip: string) =>
    http().post('/api/v1/auth/login').set('x-real-ip', ip).send({ phone, password });

  beforeAll(async () => {
    process.env.CLIENT_IP_HEADER = 'x-real-ip';
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue({})
      .overrideProvider(UsersRepository)
      .useClass(InMemoryUsersRepository)
      .compile();
    app = moduleRef.createNestApplication<NestExpressApplication>();
    configureApp(app, { ...loadEnv(), NODE_ENV: 'production' });
    await app.init();
  });
  afterAll(async () => {
    delete process.env.CLIENT_IP_HEADER;
    await app.close();
  });

  it('có security headers, không lộ Express và không mở CORS', async () => {
    const res = await http().get('/api/v1/health').set('Origin', 'https://la.example').expect(200);
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['strict-transport-security']).toBeDefined();
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('sai mật khẩu 5 lần thì 429, kể cả khi lần sau nhập đúng; IP khác không bị ảnh hưởng', async () => {
    const phone = '0911111111';
    await http()
      .post('/api/v1/auth/register')
      .send({ phone, password: 'password123', displayName: 'An' })
      .expect(201);
    // Gửi cùng lúc: không request nào được lách qua trước khi lần sai được đếm.
    const codes = await Promise.all(
      Array.from({ length: 8 }, () =>
        login(phone, 'sai-mat-khau', '1.1.1.1').then((r) => r.status),
      ),
    );
    expect(codes.filter((c) => c === 401)).toHaveLength(5);
    expect(codes.filter((c) => c === 429)).toHaveLength(3);
    const blocked = await login(phone, 'password123', '1.1.1.1').expect(429);
    expect(blocked.body.message).toMatch(/Đăng nhập sai quá nhiều lần/);
    await login(phone, 'password123', '2.2.2.2').expect(200);
  });

  it('một IP đăng ký quá nhiều thì 429 kèm thông báo tiếng Việt', async () => {
    const register = () =>
      http().post('/api/v1/auth/register').set('x-real-ip', '3.3.3.3').send({ phone: '1' });
    for (let i = 0; i < 30; i++) await register().expect(400);
    const res = await register().expect(429);
    expect(res.body.message).toBe('Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút.');
  });

  it('production từ chối JWT_SECRET mẫu', () => {
    const env = { DATABASE_URL: 'x', JWT_SECRET: 'change-me-to-a-long-random-string' };
    expect(() => parseEnv({ ...env, NODE_ENV: 'production' })).toThrow('JWT_SECRET mẫu');
    expect(parseEnv({ ...env, CORS_ORIGINS: 'https://a.vn, https://b.vn' }).CORS_ORIGINS).toEqual([
      'https://a.vn',
      'https://b.vn',
    ]);
  });
});
