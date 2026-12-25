import { Logger } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { OpenAPIObject } from '@nestjs/swagger';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { loggedPath } from '../src/common/logging/request-logger';
import { loadEnv } from '../src/config/env';
import { PrismaService } from '../src/prisma/prisma.service';
import { UsersRepository } from '../src/modules/users/users.repository';
import { InMemoryUsersRepository } from './support/in-memory.repositories';

type Operation = {
  summary?: string;
  security?: unknown[];
  requestBody?: { content: Record<string, { schema: Record<string, unknown> }> };
  responses: Record<string, { content?: object }>;
};

describe('Tài liệu API và log (e2e)', () => {
  let app: NestExpressApplication;
  const users = new InMemoryUsersRepository();
  const lines: string[] = [];
  const http = () => request(app.getHttpServer());

  beforeAll(async () => {
    for (const level of ['log', 'warn', 'error'] as const)
      jest.spyOn(Logger.prototype, level).mockImplementation((...args: unknown[]) => {
        lines.push(String(args[0]));
      });
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue({})
      .overrideProvider(UsersRepository)
      .useValue(users)
      .compile();
    app = moduleRef.createNestApplication<NestExpressApplication>();
    configureApp(app, loadEnv());
    await app.init();
  });
  afterAll(async () => {
    await app.close();
    jest.restoreAllMocks();
  });
  beforeEach(() => {
    lines.length = 0;
  });

  /** Log được ghi sau khi client nhận xong phản hồi nên phải chờ. */
  async function logged(pattern: RegExp) {
    for (let i = 0; i < 50 && !lines.some((l) => pattern.test(l)); i++)
      await new Promise((r) => setTimeout(r, 10));
    return lines.join('\n');
  }

  it('link quay về từ app ngân hàng chỉ mở lại KeePay', async () => {
    await http()
      .get('/bank-return?url=https://xau.vn')
      .expect(302)
      .expect('Location', 'keepay://bank-return');
  });

  it('mọi route đều có mô tả, kết quả trả về và yêu cầu đăng nhập đúng', async () => {
    const doc = (await http().get('/docs/json').expect(200)).body as OpenAPIObject;
    const open: string[] = [];
    let count = 0;
    for (const [path, item] of Object.entries(doc.paths))
      for (const [method, op] of Object.entries(item as Record<string, Operation>)) {
        const name = `${method.toUpperCase()} ${path}`;
        count++;
        expect([name, op.summary]).toEqual([name, expect.any(String)]);
        const ok = Object.keys(op.responses).filter((c) => c.startsWith('2'));
        expect([name, ok.length]).toEqual([name, 1]);
        if (ok[0] !== '204')
          expect([name, op.responses[ok[0]!]!.content]).toEqual([name, expect.any(Object)]);
        if (['post', 'put', 'patch'].includes(method) && !/(confirm|reject|accept)$/.test(path))
          expect([name, op.requestBody]).toEqual([name, expect.any(Object)]);
        if (!op.security) open.push(name);
      }
    expect(count).toBeGreaterThan(0);
    expect(open.sort()).toEqual([
      'GET /api/v1/health',
      'POST /api/v1/auth/forgot-password',
      'POST /api/v1/auth/google',
      'POST /api/v1/auth/google/register',
      'POST /api/v1/auth/login',
      'POST /api/v1/auth/register',
      'POST /api/v1/auth/reset-password',
    ]);
  });

  it('body trong tài liệu lấy từ schema dùng chung', async () => {
    const doc = (await http().get('/docs/json')).body as OpenAPIObject;
    const post = doc.paths['/api/v1/auth/register']!.post as Operation;
    const schema = post.requestBody!.content['application/json']!.schema;
    expect(schema.required).toEqual(['phone', 'password', 'displayName']);
    expect(schema.properties).toMatchObject({ password: { minLength: 8, maxLength: 72 } });
  });

  it('trang /docs mở được', async () => {
    const res = await http().get('/docs').expect(200);
    expect(res.text).toContain('KeePay API');
  });

  it('ghi một dòng cho mỗi request, không có mật khẩu, số điện thoại hay token', async () => {
    const res = await http()
      .post('/api/v1/auth/register')
      .send({ phone: '0912345678', password: 'mat-khau-bi-mat', displayName: 'An' })
      .expect(201);
    const text = await logged(/register 201/);
    expect(text).toMatch(/^POST \/api\/v1\/auth\/register 201 \d+ms user=- id=[\w-]+$/m);
    expect(text).toContain(res.headers['x-request-id']);
    for (const secret of ['0912345678', 'mat-khau-bi-mat', res.body.accessToken])
      expect(text).not.toContain(secret);

    await http().get('/api/v1/users/me').set('Authorization', `Bearer ${res.body.accessToken}`);
    expect(await logged(/users\/me/)).toContain(`user=${res.body.user.id}`);
  });

  it('che tên ảnh và token link xem nợ', () => {
    expect(loggedPath('/no/bi-mat?x=1')).toBe('/no/***');
    expect(loggedPath('/NO/bi-mat')).toBe('/NO/***');
    expect(loggedPath('/uploads/bills/a.jpg')).toBe('/uploads/***');
    expect(loggedPath('/api/v1/groups')).toBe('/api/v1/groups');
  });

  it('không ghi log health', async () => {
    await http().get('/api/v1/health').expect(200);
    await http().get('/api/v1/khong-co').expect(404);
    expect(await logged(/khong-co 404/)).not.toContain('health');
  });

  it('lỗi ngoài dự kiến: client nhận 500 chung chung, log có cùng mã request', async () => {
    jest.spyOn(users, 'findByPhone').mockRejectedValueOnce(
      Object.assign(new Error('where phone = "0912345678"'), {
        name: 'PrismaClientUnknownRequestError',
      }),
    );
    const res = await http()
      .post('/api/v1/auth/login')
      .send({ phone: '0912345678', password: 'x' })
      .expect(500);
    expect(res.body).toEqual({ statusCode: 500, message: 'Internal server error' });
    const text = await logged(/login 500/);
    expect(text).toContain(`id=${res.headers['x-request-id']} PrismaClientUnknownRequestError`);
    expect(text).not.toContain('0912345678');
  });

  it('body quá lớn hoặc hỏng vẫn trả 4xx, không ghi thành lỗi server', async () => {
    const post = () => http().post('/api/v1/auth/login').set('Content-Type', 'application/json');
    await post()
      .send(`{"phone":"${'1'.repeat(200_000)}"}`)
      .expect(413);
    await post().send('{hỏng').expect(400);
    expect(await logged(/login 400/)).not.toMatch(/^id=/m);
  });
});
