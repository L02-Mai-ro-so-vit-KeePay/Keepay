import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ThrottlerStorage } from '@nestjs/throttler';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { GoogleVerifier } from '../src/modules/auth/google-verifier';
import { EmailCodesRepository } from '../src/modules/auth/email-codes.repository';
import { CODE_TTL_MS, MAX_CODE_ATTEMPTS } from '../src/modules/auth/email-codes.service';
import { FIRST_EMAIL_MS } from '../src/modules/account/account.service';
import { DebtLinksRepository } from '../src/modules/debt-links/debt-links.repository';
import { RemindersRepository } from '../src/modules/reminders/reminders.repository';
import { ExpensesRepository } from '../src/modules/expenses/expenses.repository';
import { FriendsRepository } from '../src/modules/friends/friends.repository';
import { GroupsRepository } from '../src/modules/groups/groups.repository';
import { MailSender } from '../src/modules/mail/mail-sender';
import { NotificationsRepository } from '../src/modules/notifications/notifications.repository';
import { PushTokensRepository } from '../src/modules/notifications/push-tokens.repository';
import { SettlementsRepository } from '../src/modules/settlements/settlements.repository';
import { FileStorage } from '../src/modules/uploads/file-storage';
import { UsersRepository } from '../src/modules/users/users.repository';
import { PrismaService } from '../src/prisma/prisma.service';
import {
  FakeGoogleVerifier,
  FakeMailSender,
  InMemoryEmailCodesRepository,
  InMemoryDebtLinksRepository,
  InMemoryRemindersRepository,
  InMemoryExpensesRepository,
  InMemoryFileStorage,
  InMemoryFriendsRepository,
  InMemoryGroupsRepository,
  InMemoryNotificationsRepository,
  InMemoryPushTokensRepository,
  InMemorySettlementsRepository,
  InMemoryUsersRepository,
} from './support/in-memory.repositories';

const PASSWORD = 'password123';
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.alloc(32),
]);

describe('Tài khoản (e2e, in-memory repositories)', () => {
  let app: INestApplication;
  let mail: FakeMailSender;
  let files: InMemoryFileStorage;
  let codes: InMemoryEmailCodesRepository;
  const http = () => request(app.getHttpServer());
  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

  const google = new FakeGoogleVerifier();
  let seq = 0;
  async function register(displayName: string) {
    const phone = `09${String(++seq).padStart(8, '0')}`;
    const { body } = await http()
      .post('/auth/register')
      .send({ phone, password: PASSWORD, displayName })
      .expect(201);
    return { id: body.user.id as string, token: body.accessToken as string, phone };
  }
  type Account = Awaited<ReturnType<typeof register>>;
  async function befriend(a: Account, b: Account) {
    await http().post('/friends/requests').set(auth(a.token)).send({ phone: b.phone }).expect(201);
    await http().post(`/friends/requests/${a.id}/accept`).set(auth(b.token)).expect(200);
  }
  const login = (phone: string, password: string) =>
    http().post('/auth/login').send({ phone, password });
  /** Mã được gửi ngầm nên phải chờ thư xuất hiện. */
  async function codeSentTo(email: string) {
    for (let i = 0; i < 50; i++) {
      const found = mail.sent.filter((m) => m.to === email).at(-1);
      if (found) return found.text.match(/\d{6}/)![0];
      await new Promise((r) => setTimeout(r, 10));
    }
    throw new Error(`Không có thư gửi ${email}`);
  }
  const wrong = (code: string) => (code === '000000' ? '111111' : '000000');
  async function withEmail(name: string, email: string) {
    const user = await register(name);
    await http()
      .post('/users/me/email')
      .set(auth(user.token))
      .send({ email, password: PASSWORD })
      .expect(204);
    await http()
      .post('/users/me/email/confirm')
      .set(auth(user.token))
      .send({ code: await codeSentTo(email) })
      .expect(200);
    mail.sent = [];
    return user;
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue({})
      .overrideProvider(ThrottlerStorage)
      .useValue({
        increment: () =>
          Promise.resolve({
            totalHits: 0,
            timeToExpire: 0,
            isBlocked: false,
            timeToBlockExpire: 0,
          }),
      })
      .overrideProvider(UsersRepository)
      .useClass(InMemoryUsersRepository)
      .overrideProvider(GoogleVerifier)
      .useValue(google)
      .overrideProvider(EmailCodesRepository)
      .useClass(InMemoryEmailCodesRepository)
      .overrideProvider(MailSender)
      .useClass(FakeMailSender)
      .overrideProvider(FileStorage)
      .useClass(InMemoryFileStorage)
      .overrideProvider(NotificationsRepository)
      .useClass(InMemoryNotificationsRepository)
      .overrideProvider(PushTokensRepository)
      .useClass(InMemoryPushTokensRepository)
      .overrideProvider(FriendsRepository)
      .useClass(InMemoryFriendsRepository)
      .overrideProvider(DebtLinksRepository)
      .useClass(InMemoryDebtLinksRepository)
      .overrideProvider(RemindersRepository)
      .useClass(InMemoryRemindersRepository)
      .overrideProvider(GroupsRepository)
      .useClass(InMemoryGroupsRepository)
      .overrideProvider(ExpensesRepository)
      .useClass(InMemoryExpensesRepository)
      .overrideProvider(SettlementsRepository)
      .useClass(InMemorySettlementsRepository)
      .compile();
    mail = moduleRef.get(MailSender);
    files = moduleRef.get(FileStorage);
    codes = moduleRef.get(EmailCodesRepository);
    app = moduleRef.createNestApplication();
    await app.init();
  });
  afterAll(() => app.close());
  beforeEach(() => {
    mail.sent = [];
  });

  it('đổi tên: cắt khoảng trắng, không nhận tên trống', async () => {
    const a = await register('An');
    const patch = (displayName: string) =>
      http().patch('/users/me').set(auth(a.token)).send({ displayName });
    expect((await patch('  An Mới ').expect(200)).body.displayName).toBe('An Mới');
    await patch('   ').expect(400);
  });

  it('ảnh đại diện: đổi thì xoá file cũ, bạn bè thấy ảnh, gỡ thì về trống', async () => {
    const a = await register('An');
    const b = await register('Bình');
    const upload = () => http().post('/users/me/avatar').set(auth(a.token));
    const first = await upload().attach('file', png, 'a.png').expect(200);
    const second = await upload().attach('file', png, 'b.png').expect(200);
    expect(second.body.avatarUrl).toMatch(/\/uploads\/avatars\/.+\.png$/);
    expect(second.body.avatarUrl).not.toBe(first.body.avatarUrl);
    expect(files.files.size).toBe(1);
    await upload().attach('file', Buffer.from('<svg/>'), 'a.png').expect(400);

    await befriend(b, a);
    const friends = await http().get('/friends').set(auth(b.token)).expect(200);
    expect(friends.body[0].avatarUrl).toBe(second.body.avatarUrl);

    const removed = await http().delete('/users/me/avatar').set(auth(a.token)).expect(200);
    expect(removed.body.avatarUrl).toBeNull();
    expect(files.files.size).toBe(0);
  });

  it('avatar có sẵn: chọn thì xoá ảnh cũ, mã lạ thì 400', async () => {
    const a = await register('An');
    const choose = (preset: string) =>
      http().put('/users/me/avatar/preset').set(auth(a.token)).send({ preset });
    await http()
      .post('/users/me/avatar')
      .set(auth(a.token))
      .attach('file', png, 'a.png')
      .expect(200);
    expect((await choose('tam-03').expect(200)).body.avatarUrl).toBe('preset:tam-03');
    expect(files.files.size).toBe(0);
    await choose('tam-99').expect(400);
    await choose('https://x.vn/a.png').expect(400);
    expect((await choose('hero-10').expect(200)).body.avatarUrl).toBe('preset:hero-10');
  });

  it('đổi mật khẩu: sai mật khẩu cũ 400, đổi xong thì phiên cũ hết hiệu lực', async () => {
    const a = await register('An');
    const change = (currentPassword: string) =>
      http()
        .post('/users/me/password')
        .set(auth(a.token))
        .send({ currentPassword, newPassword: 'matkhaumoi1' });
    await change('sai-mat-khau').expect(400);
    const { body } = await change(PASSWORD).expect(200);
    await http().get('/users/me').set(auth(a.token)).expect(401);
    await http().get('/users/me').set(auth(body.accessToken)).expect(200);
    await login(a.phone, PASSWORD).expect(401);
    await login(a.phone, 'matkhaumoi1').expect(200);
  });

  describe('email khôi phục', () => {
    it('cần đúng mật khẩu, chỉ lưu khi nhập đúng mã và mã dùng một lần', async () => {
      const a = await register('An');
      const start = (password: string) =>
        http()
          .post('/users/me/email')
          .set(auth(a.token))
          .send({ email: ' An@Example.com ', password });
      const confirm = (code: string) =>
        http().post('/users/me/email/confirm').set(auth(a.token)).send({ code });
      const me = async () => (await http().get('/users/me').set(auth(a.token))).body;

      await start('sai-mat-khau').expect(400);
      expect(mail.sent).toHaveLength(0);
      await start(PASSWORD).expect(204);
      const code = await codeSentTo('an@example.com');
      expect((await me()).email).toBeNull();
      await confirm(wrong(code)).expect(400);
      expect((await confirm(code).expect(200)).body.email).toBe('an@example.com');
      await confirm(code).expect(400);
    });

    it('vừa đăng ký thì thêm email đầu tiên không cần mật khẩu, các lần sau thì cần', async () => {
      const a = await register('An');
      const start = (email: string) =>
        http().post('/users/me/email').set(auth(a.token)).send({ email });
      await start('moi@example.com').expect(204);
      await http()
        .post('/users/me/email/confirm')
        .set(auth(a.token))
        .send({ code: await codeSentTo('moi@example.com') })
        .expect(200);
      await start('doi@example.com').expect(400);
    });

    it('tài khoản tạo đã lâu thì phải có mật khẩu dù chưa có email', async () => {
      const a = await register('An');
      const now = Date.now();
      jest.spyOn(Date, 'now').mockReturnValue(now + FIRST_EMAIL_MS + 1000);
      try {
        await http()
          .post('/users/me/email')
          .set(auth(a.token))
          .send({ email: 'lau@example.com' })
          .expect(400);
      } finally {
        jest.restoreAllMocks();
      }
      expect(mail.sent).toHaveLength(0);
    });

    it('một email chỉ thuộc một tài khoản, kể cả khi hai người cùng xin mã', async () => {
      const [a, b] = [await register('An'), await register('Bình')];
      const start = (token: string) =>
        http().post('/users/me/email').set(auth(token)).send({ email: 'chung@example.com' });
      const confirm = (token: string, code: string) =>
        http().post('/users/me/email/confirm').set(auth(token)).send({ code });
      await start(a.token).expect(204);
      const codeA = await codeSentTo('chung@example.com');
      mail.sent = [];
      await start(b.token).expect(204);
      const codeB = await codeSentTo('chung@example.com');
      await confirm(a.token, codeA).expect(200);
      await confirm(b.token, codeB).expect(409);
      const c = await register('Chi');
      await start(c.token).expect(409);
    });

    it('tìm và mời bạn bằng email đã xác nhận, không lộ email', async () => {
      const a = await register('An');
      const b = await withEmail('Bình', 'binh@example.com');
      const lookup = (email: string) =>
        http().post('/friends/lookup').set(auth(a.token)).send({ email });
      expect((await lookup(' Binh@Example.com ').expect(200)).body).toEqual({
        id: b.id,
        displayName: 'Bình',
        avatarUrl: null,
        relation: 'none',
      });
      await lookup('chuaxacnhan@example.com').expect(404);
      await lookup('khong-phai-email').expect(400);
      const sent = await http()
        .post('/friends/requests')
        .set(auth(a.token))
        .send({ email: 'binh@example.com' })
        .expect(201);
      expect(sent.body.relation).toBe('outgoing');
    });

    it('xin mã liên tục thì 429', async () => {
      const a = await register('An');
      const start = () =>
        http()
          .post('/users/me/email')
          .set(auth(a.token))
          .send({ email: 'lientuc@example.com', password: PASSWORD });
      await start().expect(204);
      await start().expect(429);
    });
  });

  describe('đăng nhập bằng Google', () => {
    const person = (token: string, email: string, ownsMailbox = true) =>
      google.people.set(token, { googleId: `g-${token}`, email, displayName: 'Gờ', ownsMailbox });
    const enter = (idToken: string) => http().post('/auth/google').send({ idToken });
    const create = (idToken: string, phone: string) =>
      http().post('/auth/google/register').send({ idToken, phone, displayName: 'Gờ' });

    it('người mới phải thêm số điện thoại, lần sau vào thẳng', async () => {
      person('moi', 'goo1@gmail.com');
      expect((await enter('moi').expect(200)).body).toEqual({
        needsPhone: true,
        displayName: 'Gờ',
      });
      const { body } = await create('moi', '0910000001').expect(201);
      const me = await http().get('/users/me').set(auth(body.accessToken)).expect(200);
      expect(me.body.email).toBe('goo1@gmail.com');
      expect((await enter('moi').expect(200)).body.user.id).toBe(body.user.id);
      await create('moi', '0910000002').expect(409);
    });

    it('chưa có mật khẩu: không đăng nhập được bằng số, tạo mật khẩu qua mã email', async () => {
      person('chuamk', 'goo2@gmail.com');
      const { body } = await create('chuamk', '0910000003').expect(201);
      await login('0910000003', 'batky123').expect(401);
      const remove = await http()
        .post('/users/me/delete')
        .set(auth(body.accessToken))
        .send({ password: 'batky123' })
        .expect(400);
      expect(remove.body.message).toContain('chưa có mật khẩu');
      await http().post('/auth/forgot-password').send({ phone: '0910000003' }).expect(204);
      await http()
        .post('/auth/reset-password')
        .send({
          phone: '0910000003',
          code: await codeSentTo('goo2@gmail.com'),
          newPassword: 'matkhaumoi1',
        })
        .expect(200);
      await login('0910000003', 'matkhaumoi1').expect(200);
    });

    it('trùng email đã xác nhận thì vào đúng tài khoản cũ, trừ khi Google không quản lý email đó', async () => {
      const a = await withEmail('An', 'goo3@gmail.com');
      person('cu', 'goo3@gmail.com');
      expect((await enter('cu').expect(200)).body.user.id).toBe(a.id);
      await withEmail('Bình', 'goo4@yahoo.com');
      person('yahoo', 'goo4@yahoo.com', false);
      await enter('yahoo').expect(409);
    });

    it('token sai, số đã có người dùng: từ chối', async () => {
      await enter('gia-mao').expect(401);
      const a = await register('An');
      person('trungso', 'goo5@gmail.com');
      await create('trungso', a.phone).expect(409);
    });
  });

  describe('quên mật khẩu', () => {
    const forgot = (phone: string) => http().post('/auth/forgot-password').send({ phone });
    const reset = (phone: string, code: string) =>
      http().post('/auth/reset-password').send({ phone, code, newPassword: 'matkhaumoi1' });

    it('đúng mã thì đổi mật khẩu, đăng nhập luôn và đăng xuất máy khác', async () => {
      const a = await withEmail('An', 'quen1@example.com');
      await forgot(a.phone).expect(204);
      const code = await codeSentTo('quen1@example.com');
      const { body } = await reset(a.phone, code).expect(200);
      await http().get('/users/me').set(auth(body.accessToken)).expect(200);
      await http().get('/users/me').set(auth(a.token)).expect(401);
      await login(a.phone, 'matkhaumoi1').expect(200);
      await reset(a.phone, code).expect(400);
    });

    it('số lạ hoặc chưa có email: trả lời như nhau và không gửi thư', async () => {
      const a = await register('Không email');
      await forgot(a.phone).expect(204);
      await forgot('0999999999').expect(204);
      await new Promise((r) => setTimeout(r, 30));
      expect(mail.sent).toHaveLength(0);
      const unknown = await reset('0999999999', '123456').expect(400);
      const noCode = await reset(a.phone, '123456').expect(400);
      expect(unknown.body).toEqual(noCode.body);
    });

    it('sai quá số lần thì mã đúng cũng bị từ chối, kể cả khi gửi cùng lúc', async () => {
      const a = await withEmail('An', 'quen2@example.com');
      await forgot(a.phone).expect(204);
      const code = await codeSentTo('quen2@example.com');
      await Promise.all(
        Array.from({ length: MAX_CODE_ATTEMPTS }, () => reset(a.phone, wrong(code)).expect(400)),
      );
      await reset(a.phone, code).expect(400);
    });

    it('mã hết hạn thì bị từ chối', async () => {
      const a = await withEmail('An', 'quen3@example.com');
      await forgot(a.phone).expect(204);
      const code = await codeSentTo('quen3@example.com');
      const saved = codes.codes.get(`${a.id}|RESET_PASSWORD`)!;
      expect(saved.expiresAt.getTime()).toBeLessThanOrEqual(Date.now() + CODE_TTL_MS);
      saved.expiresAt = new Date(Date.now() - 1);
      await reset(a.phone, code).expect(400);
    });

    it('mã xác nhận email không dùng được để đặt lại mật khẩu', async () => {
      const a = await register('An');
      await http()
        .post('/users/me/email')
        .set(auth(a.token))
        .send({ email: 'khac@example.com', password: PASSWORD })
        .expect(204);
      await reset(a.phone, await codeSentTo('khac@example.com')).expect(400);
    });
  });

  it('xoá tài khoản: còn nợ thì từ chối; huề thì ẩn danh, mất phiên và số dùng lại được', async () => {
    const a = await register('An');
    const b = await register('Bình');
    await befriend(a, b);
    const group = await http()
      .post('/groups')
      .set(auth(a.token))
      .send({ name: 'Đà Lạt', memberIds: [b.id] })
      .expect(201);
    const g = group.body.id as string;
    await http()
      .post(`/groups/${g}/expenses`)
      .set(auth(a.token))
      .send({
        description: 'Ăn tối',
        amount: 100_000,
        paidById: a.id,
        splits: [
          { userId: a.id, amount: 50_000 },
          { userId: b.id, amount: 50_000 },
        ],
      })
      .expect(201);
    const remove = (password: string) =>
      http().post('/users/me/delete').set(auth(b.token)).send({ password });

    await remove('sai-mat-khau').expect(400);
    const blocked = await remove(PASSWORD).expect(409);
    expect(blocked.body.message).toMatch(
      /cần trả 50.000.*trong nhóm Đà Lạt nên chưa xoá tài khoản/,
    );

    // Người nhận tự ghi thì được xác nhận luôn, nên hai bên huề.
    await http()
      .post(`/groups/${g}/settlements`)
      .set(auth(a.token))
      .send({ fromUserId: b.id, toUserId: a.id, amount: 50_000 })
      .expect(201);
    await remove(PASSWORD).expect(204);

    await http().get('/users/me').set(auth(b.token)).expect(401);
    await login(b.phone, PASSWORD).expect(401);
    const detail = await http().get(`/groups/${g}`).set(auth(a.token)).expect(200);
    expect(detail.body.memberIds).toEqual([a.id]);
    expect(detail.body.formerMembers).toEqual([
      { id: b.id, displayName: 'Người dùng đã xoá', avatarUrl: null },
    ]);
    await http()
      .post('/auth/register')
      .send({ phone: b.phone, password: PASSWORD, displayName: 'Bình mới' })
      .expect(201);
  });
});
