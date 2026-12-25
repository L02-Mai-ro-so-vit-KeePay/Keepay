import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ThrottlerStorage } from '@nestjs/throttler';
import request from 'supertest';
import { parseTlv, verifyVietQrPayload } from '@keepay/shared';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { DebtLinksRepository } from '../src/modules/debt-links/debt-links.repository';
import { RemindersRepository } from '../src/modules/reminders/reminders.repository';
import { ExpensesRepository } from '../src/modules/expenses/expenses.repository';
import { FriendsRepository } from '../src/modules/friends/friends.repository';
import { GroupsRepository } from '../src/modules/groups/groups.repository';
import { SettlementsRepository } from '../src/modules/settlements/settlements.repository';
import { PushSender } from '../src/modules/notifications/push-sender';
import { NotificationsRepository } from '../src/modules/notifications/notifications.repository';
import { PushTokensRepository } from '../src/modules/notifications/push-tokens.repository';
import { FileStorage } from '../src/modules/uploads/file-storage';
import { MAX_IMAGE_BYTES } from '../src/modules/uploads/image-upload';
import { UsersRepository } from '../src/modules/users/users.repository';
import {
  FakePushSender,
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

describe('KeePay API (e2e, in-memory repositories)', () => {
  let app: INestApplication;
  let push: FakePushSender;
  /** Push về tiền; lời mời kết bạn lúc chuẩn bị dữ liệu thì bỏ qua. */
  const moneyPushes = () => push.sent.filter((m) => !m.data?.type?.startsWith('friend'));
  /** Thông báo gửi ngầm sau khi request trả về, nên chờ tới khi tin xuất hiện. */
  async function sentTo(token: string, count = 1) {
    for (let i = 0; i < 50; i++) {
      const msgs = moneyPushes().filter((m) => m.to === token);
      if (msgs.length >= count) return msgs;
      await new Promise((r) => setTimeout(r, 10));
    }
    return moneyPushes().filter((m) => m.to === token);
  }
  const tokenOf = (name: string) => `ExponentPushToken[${name}]`;
  const http = () => request(app.getHttpServer());

  let phoneSeq = 0;
  const phoneOf: Record<string, string> = {};
  const users: Record<string, { id: string; token: string }> = {};
  async function register(name: string) {
    const phone = `09${String(++phoneSeq).padStart(8, '0')}`;
    phoneOf[name] = phone;
    const res = await http()
      .post('/auth/register')
      .send({ phone, password: 'password123', displayName: name })
      .expect(201);
    return (users[name] = {
      id: res.body.user.id as string,
      token: res.body.accessToken as string,
    });
  }
  const auth = (t: string) => ({ Authorization: `Bearer ${t}` });

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue({})
      // Mọi test gọi từ một IP nên tắt giới hạn ở đây; security.e2e-spec.ts kiểm tra phần đó.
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
      .overrideProvider(NotificationsRepository)
      .useClass(InMemoryNotificationsRepository)
      .overrideProvider(PushTokensRepository)
      .useClass(InMemoryPushTokensRepository)
      .overrideProvider(PushSender)
      .useClass(FakePushSender)
      .overrideProvider(FileStorage)
      .useClass(InMemoryFileStorage)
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
    push = moduleRef.get(PushSender);
    app = moduleRef.createNestApplication();
    await app.init();
  });
  afterAll(() => app.close());

  it('GET /health', async () => {
    await http().get('/health').expect(200, { status: 'ok' });
  });

  describe('auth', () => {
    it('đăng ký, trùng số 409, đăng nhập đúng/sai, validate 400', async () => {
      await register('zed');
      const zed = phoneOf.zed!;
      await http()
        .post('/auth/register')
        .send({ phone: zed, password: 'password123', displayName: 'Z' })
        .expect(409);
      // Số dạng +84 có khoảng trắng vẫn khớp với số đã lưu dạng 0xxxxxxxxx.
      await http()
        .post('/auth/login')
        .send({ phone: `+84 ${zed.slice(1)}`, password: 'password123' })
        .expect(200);
      await http().post('/auth/login').send({ phone: zed, password: 'wrong-pass' }).expect(401);
      await http()
        .post('/auth/register')
        .send({ phone: '0123', password: '1', displayName: '' })
        .expect(400);
    });
    it('route được bảo vệ trả 401 khi thiếu/sai token', async () => {
      await http().get('/users/me').expect(401);
      await http().get('/users/me').set(auth('garbage')).expect(401);
    });
  });

  describe('tải ảnh hoá đơn', () => {
    const png = Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      Buffer.alloc(32),
    ]);
    let token: string;
    beforeAll(async () => {
      token = (await register('uploader')).token;
    });

    it('401 khi chưa đăng nhập', async () => {
      await http().post('/uploads/bills').attach('file', png, 'bill.png').expect(401);
    });
    it('nhận ảnh PNG và trả link tuyệt đối dưới /uploads/bills/', async () => {
      const res = await http()
        .post('/uploads/bills')
        .set(auth(token))
        .attach('file', png, 'bill.png')
        .expect(201);
      expect(res.body.url).toMatch(/^http:\/\/127\.0\.0\.1:\d+\/uploads\/bills\/[\w-]+\.png$/);
    });
    it('400 khi thiếu file hoặc file không phải ảnh (dù đặt đuôi .png)', async () => {
      await http().post('/uploads/bills').set(auth(token)).expect(400);
      await http()
        .post('/uploads/bills')
        .set(auth(token))
        .attach('file', Buffer.from('<svg/>'), { filename: 'x.png', contentType: 'image/png' })
        .expect(400);
    });
    it('413 khi ảnh vượt giới hạn', async () => {
      const big = Buffer.concat([png, Buffer.alloc(MAX_IMAGE_BYTES)]);
      await http()
        .post('/uploads/bills')
        .set(auth(token))
        .attach('file', big, 'big.png')
        .expect(413);
    });
  });

  describe('cài đặt + push token', () => {
    it('đăng ký token sai định dạng -> 400; tắt thông báo được lưu vào hồ sơ', async () => {
      const quan = await register('quan');
      await http()
        .post('/users/me/push-tokens')
        .set(auth(quan.token))
        .send({ token: 'abc' })
        .expect(400);
      await http()
        .post('/users/me/push-tokens')
        .set(auth(quan.token))
        .send({ token: tokenOf('quan') })
        .expect(204);
      const res = await http()
        .patch('/users/me/settings')
        .set(auth(quan.token))
        .send({ notificationsEnabled: false })
        .expect(200);
      expect(res.body.notificationsEnabled).toBe(false);
    });
  });

  const invite = (from: { token: string }, target: { phone?: string; code?: string }) =>
    http().post('/friends/requests').set(auth(from.token)).send(target);
  const acceptFrom = (me: { token: string }, from: { id: string }) =>
    http().post(`/friends/requests/${from.id}/accept`).set(auth(me.token));
  /** Mời rồi đồng ý thay cho người kia. */
  async function befriend(from: { id: string; token: string }, name: string) {
    await invite(from, { phone: phoneOf[name] }).expect(201);
    await acceptFrom(users[name]!, from).expect(200);
  }
  const friendIds = async (me: { token: string }) =>
    (await http().get('/friends').set(auth(me.token)).expect(200)).body.map(
      (f: { id: string }) => f.id,
    );
  const requestsOf = async (me: { token: string }) => {
    const { body } = await http().get('/friends/requests').set(auth(me.token)).expect(200);
    const ids = (list: { id: string }[]) => list.map((u) => u.id);
    return { incoming: ids(body.incoming), outgoing: ids(body.outgoing) };
  };

  describe('bạn bè', () => {
    it('tìm số điện thoại chỉ hiện người, gửi lời mời và được đồng ý mới thành bạn', async () => {
      const kim = await register('kim');
      const lan = await register('lan');
      const lookup = (phone?: string) =>
        http().post('/friends/lookup').set(auth(kim.token)).send({ phone });
      const person = { id: lan.id, displayName: 'lan', avatarUrl: null };

      expect((await lookup(phoneOf.lan).expect(200)).body).toEqual({ ...person, relation: 'none' });
      expect(await requestsOf(lan)).toEqual({ incoming: [], outgoing: [] });
      expect((await lookup(phoneOf.kim).expect(200)).body.relation).toBe('self');
      await lookup('0999999999').expect(404);
      await lookup('123').expect(400);

      const sent = await invite(kim, { phone: phoneOf.lan }).expect(201);
      expect(sent.body).toEqual({ ...person, relation: 'outgoing' });
      expect((await invite(kim, { phone: phoneOf.lan }).expect(201)).body.relation).toBe(
        'outgoing',
      );
      expect(await friendIds(kim)).toEqual([]);
      expect(await requestsOf(lan)).toEqual({ incoming: [kim.id], outgoing: [] });
      expect(await requestsOf(kim)).toEqual({ incoming: [], outgoing: [lan.id] });

      await acceptFrom(kim, lan).expect(404);
      const accepted = await acceptFrom(lan, kim).expect(200);
      expect(accepted.body.phone).toBe(phoneOf.kim);
      expect(await friendIds(kim)).toEqual([lan.id]);
      expect(await friendIds(lan)).toEqual([kim.id]);
      expect(await requestsOf(lan)).toEqual({ incoming: [], outgoing: [] });
      expect((await lookup(phoneOf.lan).expect(200)).body.relation).toBe('friend');
      await acceptFrom(lan, kim).expect(404);
      await invite(kim, { phone: phoneOf.kim }).expect(400);
    });

    it('mã mời cũng phải chờ đồng ý; mời lại người đã mời mình thì thành bạn luôn', async () => {
      const mai = await register('mai');
      const nam = await register('nam');
      const me = await http().get('/users/me').set(auth(mai.token)).expect(200);
      const code = (me.body.inviteCode as string).toLowerCase();
      await invite(nam, { code }).expect(201);
      expect(await friendIds(mai)).toEqual([]);
      const back = await invite(mai, { phone: phoneOf.nam }).expect(201);
      expect(back.body.relation).toBe('friend');
      expect(await friendIds(nam)).toEqual([mai.id]);
      await invite(nam, { code: 'ZZZZZZZZ' }).expect(404);
      await invite(nam, {}).expect(400);
    });

    it('từ chối, thu hồi lời mời và huỷ kết bạn', async () => {
      const a = await register('tuchoi-a');
      const b = await register('tuchoi-b');
      const drop = (me: { token: string }, path: string) =>
        http().delete(`/friends/${path}`).set(auth(me.token)).expect(204);

      await invite(a, { phone: phoneOf['tuchoi-b'] }).expect(201);
      await drop(b, `requests/${a.id}`);
      await acceptFrom(b, a).expect(404);
      await invite(a, { phone: phoneOf['tuchoi-b'] }).expect(201);
      await drop(a, `requests/${b.id}`);
      expect(await requestsOf(b)).toEqual({ incoming: [], outgoing: [] });

      await befriend(a, 'tuchoi-b');
      await drop(b, a.id);
      expect(await friendIds(a)).toEqual([]);
      expect(await friendIds(b)).toEqual([]);
      const create = { name: 'Nhóm', memberIds: [b.id] };
      await http().post('/groups').set(auth(a.token)).send(create).expect(400);
    });

    it('thông báo được lưu cho đúng người, phân trang và đánh dấu đã xem', async () => {
      const a = await register('tb-a');
      const b = await register('tb-b');
      const list = async (me: { token: string }, query = '') =>
        (await http().get(`/users/me/notifications${query}`).set(auth(me.token)).expect(200)).body;
      const unread = async (me: { token: string }) =>
        (await http().get('/users/me/summary').set(auth(me.token)).expect(200)).body
          .unreadNotifications;
      const waitFor = async (me: { token: string }, count: number) => {
        for (let i = 0; i < 50 && (await unread(me)) < count; i++)
          await new Promise((r) => setTimeout(r, 10));
      };

      // Người tắt push vẫn phải xem lại được trong app.
      const off = { notificationsEnabled: false };
      await http().patch('/users/me/settings').set(auth(b.token)).send(off).expect(200);
      await invite(a, { phone: phoneOf['tb-b'] }).expect(201);
      await waitFor(b, 1);
      const [notice] = (await list(b)).items;
      expect(notice).toMatchObject({
        body: 'tb-a muốn kết bạn với bạn',
        data: { type: 'friend_request' },
        readAt: null,
      });
      // Gửi lại lời mời đang chờ thì không báo thêm.
      await invite(a, { phone: phoneOf['tb-b'] }).expect(201);
      await acceptFrom(b, a).expect(200);
      await waitFor(a, 1);
      expect((await list(a)).items[0].data).toEqual({ type: 'friend_accepted' });

      const g = await http()
        .post('/groups')
        .set(auth(a.token))
        .send({ name: 'Nhóm TB', memberIds: [b.id] })
        .expect(201);
      await http()
        .post(`/groups/${g.body.id}/expenses`)
        .set(auth(a.token))
        .send({
          description: 'Cà phê',
          amount: 1000,
          paidById: a.id,
          splits: [{ userId: b.id, amount: 1000 }],
        })
        .expect(201);
      await waitFor(b, 2);
      const first = await list(b, '?limit=1');
      expect(first.items[0].data).toMatchObject({ type: 'expense', groupId: g.body.id });
      const second = await list(b, `?limit=1&cursor=${first.nextCursor}`);
      expect(second.items.map((n: { id: string }) => n.id)).toEqual([notice.id]);
      expect(second.nextCursor).toBeNull();

      const read = (until: string) =>
        http().post('/users/me/notifications/read').set(auth(b.token)).send({ until });
      await read('hôm nay').expect(400);
      await read(new Date(Date.parse(notice.createdAt) - 1).toISOString()).expect(204);
      expect(await unread(b)).toBe(2);
      await read(first.items[0].createdAt).expect(204);
      expect(await unread(b)).toBe(0);
      expect(await unread(a)).toBe(1);
    });

    it('không tạo được nhóm có người chưa là bạn (400)', async () => {
      const oanh = await register('oanh');
      const phong = await register('phong');
      await http()
        .post('/groups')
        .set(auth(oanh.token))
        .send({ name: 'X', memberIds: [phong.id] })
        .expect(400);
    });
  });

  describe('luồng chia tiền nhóm + VietQR', () => {
    let alice: { id: string; token: string };
    let bob: { id: string; token: string };
    let carol: { id: string; token: string };
    let dave: { id: string; token: string };
    let groupId: string;
    let hotelId: string;

    beforeAll(async () => {
      alice = await register('alice');
      bob = await register('bob');
      carol = await register('carol');
      dave = await register('dave');
      for (const [u, name] of [
        [alice, 'alice'],
        [bob, 'bob'],
        [carol, 'carol'],
      ] as const) {
        await http()
          .post('/users/me/push-tokens')
          .set(auth(u.token))
          .send({ token: tokenOf(name) })
          .expect(204);
      }
      await befriend(alice, 'bob');
      await befriend(alice, 'carol');
      const res = await http()
        .post('/groups')
        .set(auth(alice.token))
        .send({ name: 'Đà Lạt', memberIds: [bob.id, carol.id] })
        .expect(201);
      groupId = res.body.id;
    });

    it('nhóm có 3 thành viên (gồm người tạo)', async () => {
      const res = await http().get(`/groups/${groupId}`).set(auth(alice.token)).expect(200);
      expect(res.body.memberIds.sort()).toEqual([alice.id, bob.id, carol.id].sort());
    });

    it('chi tiết nhóm có tên thành viên; chỉ thêm được bạn bè vào nhóm', async () => {
      const detail = await http().get(`/groups/${groupId}`).set(auth(alice.token)).expect(200);
      expect(detail.body.members.map((m: { displayName: string }) => m.displayName).sort()).toEqual(
        ['alice', 'bob', 'carol'],
      );

      const erin = await register('erin');
      await befriend(alice, 'erin');
      const added = await http()
        .post(`/groups/${groupId}/members`)
        .set(auth(alice.token))
        .send({ userId: erin.id })
        .expect(201);
      expect(added.body.members).toHaveLength(4);

      await http()
        .post(`/groups/${groupId}/members`)
        .set(auth(alice.token))
        .send({ userId: dave.id })
        .expect(400);
      await http()
        .post(`/groups/${groupId}/members`)
        .set(auth(dave.token))
        .send({ userId: dave.id })
        .expect(403);
    });

    it('người ngoài nhóm bị chặn (403)', async () => {
      await http().get(`/groups/${groupId}`).set(auth(dave.token)).expect(403);
      await http().get(`/groups/${groupId}/balances`).set(auth(dave.token)).expect(403);
    });

    it('từ chối khoản chi sai tổng (400) hoặc có người ngoài nhóm (400)', async () => {
      await http()
        .post(`/groups/${groupId}/expenses`)
        .set(auth(alice.token))
        .send({
          description: 'x',
          amount: 100000,
          paidById: alice.id,
          splits: [{ userId: alice.id, amount: 1 }],
        })
        .expect(400);
      await http()
        .post(`/groups/${groupId}/expenses`)
        .set(auth(alice.token))
        .send({
          description: 'x',
          amount: 100000,
          paidById: alice.id,
          splits: [{ userId: dave.id, amount: 100000 }],
        })
        .expect(400);
    });

    it('tính đúng công nợ và rút gọn', async () => {
      const equal = (amount: number) => [alice, bob, carol].map((u) => ({ userId: u.id, amount }));
      const hotel = await http()
        .post(`/groups/${groupId}/expenses`)
        .set(auth(alice.token))
        .send({ description: 'Khách sạn', amount: 90000, paidById: alice.id, splits: equal(30000) })
        .expect(201);
      hotelId = hotel.body.id;
      expect(hotel.body.progress).toEqual({ paid: 0, total: 2 });
      // Người nợ nhận thông báo kèm phần của mình; người tự ghi khoản chi thì không.
      const [toBob] = await sentTo(tokenOf('bob'));
      expect(toBob).toMatchObject({
        title: 'Đà Lạt',
        body: 'alice đã trả "Khách sạn". Phần của bạn: 30.000đ',
        data: { type: 'expense', groupId, expenseId: hotelId },
      });
      expect(moneyPushes().some((m) => m.to === tokenOf('alice'))).toBe(false);
      await http()
        .post(`/groups/${groupId}/expenses`)
        .set(auth(bob.token))
        .send({ description: 'Cà phê', amount: 30000, paidById: bob.id, splits: equal(10000) })
        .expect(201);

      const res = await http()
        .get(`/groups/${groupId}/balances`)
        .set(auth(carol.token))
        .expect(200);
      const detail = await http().get(`/groups/${groupId}`).set(auth(alice.token)).expect(200);
      const expectedNet: Record<string, number> = {
        [alice.id]: 50000,
        [bob.id]: -10000,
        [carol.id]: -40000,
      };
      for (const member of detail.body.members as { id: string }[]) expectedNet[member.id] ??= 0;
      expect(res.body.net).toEqual(expectedNet);
      expect(res.body.debts).toEqual(
        expect.arrayContaining([
          { fromUserId: carol.id, toUserId: alice.id, amount: 40000 },
          { fromUserId: bob.id, toUserId: alice.id, amount: 10000 },
        ]),
      );
      expect(res.body.debts).toHaveLength(2);
    });

    it('QR: 422 khi người nhận chưa có tài khoản ngân hàng', async () => {
      await http()
        .post(`/groups/${groupId}/payment-qr`)
        .set(auth(carol.token))
        .send({ toUserId: alice.id, amount: 40000 })
        .expect(422);
    });

    it('QR: sinh payload VietQR hợp lệ (CRC đúng, đúng BIN/số TK/số tiền)', async () => {
      await http()
        .put('/users/me/bank-account')
        .set(auth(alice.token))
        .send({ bankBin: '970436', accountNumber: '0123456789', accountHolder: 'NGUYEN VAN A' })
        .expect(200);
      const res = await http()
        .post(`/groups/${groupId}/payment-qr`)
        .set(auth(carol.token))
        .send({ toUserId: alice.id, amount: 40000 })
        .expect(201);

      const { payload } = res.body;
      expect(verifyVietQrPayload(payload)).toBe(true);
      const tags = parseTlv(payload);
      expect(tags['54']).toBe('40000');
      const beneficiary = parseTlv(parseTlv(tags['38']!)['01']!);
      expect(beneficiary).toEqual({ '00': '970436', '01': '0123456789' });
      expect(res.body.recipient.accountNumber).toBe('0123456789');
      expect(parseTlv(tags['62']!)['08']).toBe('KeePay Da Lat');
    });

    it('không cho tạo QR thay người khác', async () => {
      await http()
        .post(`/groups/${groupId}/payment-qr`)
        .set(auth(carol.token))
        .send({ toUserId: alice.id, amount: 1000, fromUserId: bob.id })
        .expect(403);
    });

    const balances = () =>
      http().get(`/groups/${groupId}/balances`).set(auth(alice.token)).expect(200);

    it('settlement: người thứ ba bị 403; người trả báo -> chờ, chưa trừ nợ', async () => {
      await http()
        .post(`/groups/${groupId}/settlements`)
        .set(auth(bob.token))
        .send({ fromUserId: carol.id, toUserId: alice.id, amount: 30000, expenseId: hotelId })
        .expect(403);
      const created = await http()
        .post(`/groups/${groupId}/settlements`)
        .set(auth(carol.token))
        .send({ fromUserId: carol.id, toUserId: alice.id, amount: 30000, expenseId: hotelId })
        .expect(201);
      expect(created.body.status).toBe('PENDING');
      const toAlice = await sentTo(tokenOf('alice'), 2);
      expect(toAlice.at(-1)).toMatchObject({
        title: 'Xác nhận đã nhận tiền?',
        data: { type: 'settlement', settlementId: created.body.id, expenseId: hotelId },
      });

      const res = await balances();
      expect(res.body.net[carol.id]).toBe(-40000);
      expect(res.body.pending).toEqual([
        expect.objectContaining({ id: created.body.id, fromUserId: carol.id, amount: 30000 }),
      ]);
      const hotel = await http()
        .get(`/groups/${groupId}/expenses/${hotelId}`)
        .set(auth(alice.token))
        .expect(200);
      expect(hotel.body.splits.find((s: { userId: string }) => s.userId === carol.id).status).toBe(
        'pending',
      );
    });

    it('settlement: chỉ người nhận xác nhận được, xác nhận 2 lần -> 409, sau đó mới trừ nợ', async () => {
      const { body } = await balances();
      const pendingId = body.pending[0].id as string;
      await http()
        .post(`/groups/${groupId}/settlements/${pendingId}/confirm`)
        .set(auth(carol.token))
        .expect(403);
      const ok = await http()
        .post(`/groups/${groupId}/settlements/${pendingId}/confirm`)
        .set(auth(alice.token))
        .expect(200);
      expect(ok.body.status).toBe('CONFIRMED');
      const toCarol = await sentTo(tokenOf('carol'), 3);
      expect(toCarol.at(-1)).toMatchObject({ body: 'alice đã xác nhận nhận 30.000đ từ bạn' });
      await http()
        .post(`/groups/${groupId}/settlements/${pendingId}/reject`)
        .set(auth(alice.token))
        .expect(409);

      const after = await balances();
      expect(after.body.net[carol.id]).toBe(-10000);
      expect(after.body.pending).toEqual([]);
      const hotel = await http()
        .get(`/groups/${groupId}/expenses/${hotelId}`)
        .set(auth(carol.token))
        .expect(200);
      expect(hotel.body.progress).toEqual({ paid: 1, total: 2 });
    });

    it('settlement: bị từ chối thì nợ giữ nguyên; người nhận tự ghi thì xác nhận ngay', async () => {
      const sent = await http()
        .post(`/groups/${groupId}/settlements`)
        .set(auth(bob.token))
        .send({ fromUserId: bob.id, toUserId: alice.id, amount: 10000 })
        .expect(201);
      await http()
        .post(`/groups/${groupId}/settlements/${sent.body.id}/reject`)
        .set(auth(alice.token))
        .expect(200);
      expect((await balances()).body.net[bob.id]).toBe(-10000);

      const recorded = await http()
        .post(`/groups/${groupId}/settlements`)
        .set(auth(alice.token))
        .send({ fromUserId: carol.id, toUserId: alice.id, amount: 10000 })
        .expect(201);
      expect(recorded.body.status).toBe('CONFIRMED');
      const res = await balances();
      expect(res.body.net[carol.id]).toBe(0);
      expect(res.body.debts).toEqual([{ fromUserId: bob.id, toUserId: alice.id, amount: 10000 }]);
    });

    it('lịch sử: gộp khoản chi + lần trả, mới nhất trước, phân trang không trùng/sót', async () => {
      const all = await http()
        .get(`/groups/${groupId}/activity?limit=50`)
        .set(auth(bob.token))
        .expect(200);
      expect(all.body.nextCursor).toBeNull();
      const kinds = all.body.items.map((i: { kind: string }) => i.kind);
      expect(kinds.filter((k: string) => k === 'expense')).toHaveLength(2);
      expect(kinds.filter((k: string) => k === 'settlement')).toHaveLength(3);

      const seen: string[] = [];
      let cursor: string | null = null;
      do {
        const page: request.Response = await http()
          .get(`/groups/${groupId}/activity`)
          .query(cursor ? { limit: 2, cursor } : { limit: 2 })
          .set(auth(bob.token))
          .expect(200);
        expect(page.body.items.length).toBeLessThanOrEqual(2);
        seen.push(...page.body.items.map((i: { id: string }) => i.id));
        cursor = page.body.nextCursor;
      } while (cursor);
      expect(seen).toEqual(all.body.items.map((i: { id: string }) => i.id));

      await http().get(`/groups/${groupId}/activity`).set(auth(dave.token)).expect(403);
      await http().get(`/groups/${groupId}/activity?cursor=rac`).set(auth(bob.token)).expect(400);
      await http().get(`/groups/${groupId}/activity?limit=500`).set(auth(bob.token)).expect(400);
    });

    it('trang chủ: tổng nhận/trả, việc cần xác nhận và cần trả', async () => {
      const pendingFromBob = await http()
        .post(`/groups/${groupId}/settlements`)
        .set(auth(bob.token))
        .send({ fromUserId: bob.id, toUserId: alice.id, amount: 5000 })
        .expect(201);

      const a = await http().get('/users/me/summary').set(auth(alice.token)).expect(200);
      expect(a.body).toMatchObject({ toReceive: 5000, toPay: 0, pendingIn: 5000, pendingOut: 0 });
      expect(a.body.groups).toEqual([
        expect.objectContaining({
          id: groupId,
          name: 'Đà Lạt',
          net: 10000,
          open: 5000,
          expenseCount: 2,
        }),
      ]);
      expect(a.body.actions.toConfirm).toEqual([
        expect.objectContaining({
          settlementId: pendingFromBob.body.id,
          fromName: 'bob',
          groupName: 'Đà Lạt',
          amount: 5000,
        }),
      ]);

      const b = await http().get('/users/me/summary').set(auth(bob.token)).expect(200);
      expect(b.body).toMatchObject({ toReceive: 0, toPay: 5000, pendingOut: 5000, pendingIn: 0 });
      expect(b.body.actions.toPay).toEqual([
        {
          groupId,
          toUserId: alice.id,
          amount: 5000,
          toName: 'alice',
          groupName: 'Đà Lạt',
          remindedAt: null,
        },
      ]);

      const d = await http().get('/users/me/summary').set(auth(dave.token)).expect(200);
      expect(d.body).toEqual({
        toReceive: 0,
        toPay: 0,
        pendingOut: 0,
        pendingIn: 0,
        unreadNotifications: 0,
        people: [],
        groups: [],
        actions: { toConfirm: [], toPay: [] },
      });
    });

    it('chặn trả trùng: lần chuyển đang chờ được trừ khỏi số còn phải trả', async () => {
      const pay = (amount: number, extra = {}) =>
        http()
          .post(`/groups/${groupId}/settlements`)
          .set(auth(bob.token))
          .send({ fromUserId: bob.id, toUserId: alice.id, amount, ...extra });
      const qr = (amount: number) =>
        http()
          .post(`/groups/${groupId}/payment-qr`)
          .set(auth(bob.token))
          .send({ toUserId: alice.id, amount });

      // Bob nợ 10.000, đã báo chuyển 5.000 ở test trước.
      const before = await balances();
      expect(before.body.net[bob.id]).toBe(-10000);
      expect(before.body.payable).toEqual([
        { fromUserId: bob.id, toUserId: alice.id, amount: 5000 },
      ]);
      await qr(10000).expect(409);
      await pay(10000, { expenseId: hotelId }).expect(409);

      // Bấm hai lần cùng lúc: chỉ một lần được ghi.
      const results = await Promise.all([pay(5000), pay(5000)]);
      expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
      expect((await balances()).body.payable).toEqual([]);
      await qr(1000).expect(409);
      await http()
        .post(`/groups/${groupId}/settlements`)
        .set(auth(alice.token))
        .send({ fromUserId: bob.id, toUserId: alice.id, amount: 5000 })
        .expect(409);
      const home = await http().get('/users/me/summary').set(auth(bob.token)).expect(200);
      expect(home.body).toMatchObject({ toPay: 0, pendingOut: 10000 });
      expect(home.body.actions.toPay).toEqual([]);

      // Bị từ chối thì được trả lại.
      const created = results.find((r) => r.status === 201)!;
      await http()
        .post(`/groups/${groupId}/settlements/${created.body.id}/reject`)
        .set(auth(alice.token))
        .expect(200);
      await qr(5000).expect(201);
    });

    it('settlement: khoản chi không thuộc người nhận -> 400', async () => {
      await http()
        .post(`/groups/${groupId}/settlements`)
        .set(auth(alice.token))
        .send({ fromUserId: alice.id, toUserId: bob.id, amount: 1000, expenseId: hotelId })
        .expect(400);
    });
  });
  describe('sửa và xoá khoản chi', () => {
    let an: { id: string; token: string };
    let ben: { id: string; token: string };
    let cam: { id: string; token: string };
    let groupId: string;

    beforeAll(async () => {
      an = await register('an');
      ben = await register('ben');
      cam = await register('cam');
      await befriend(an, 'ben');
      await befriend(an, 'cam');
      for (const [u, name] of [
        [ben, 'ben'],
        [cam, 'cam'],
      ] as const) {
        await http()
          .post('/users/me/push-tokens')
          .set(auth(u.token))
          .send({ token: tokenOf(name) })
          .expect(204);
      }
      const res = await http()
        .post('/groups')
        .set(auth(an.token))
        .send({ name: 'Ăn trưa', memberIds: [ben.id, cam.id] })
        .expect(201);
      groupId = res.body.id;
    });

    const body = (amounts: Record<string, number>, extra = {}) => ({
      description: 'Phở',
      amount: Object.values(amounts).reduce((a, b) => a + b, 0),
      paidById: an.id,
      splits: Object.entries(amounts).map(([userId, amount]) => ({ userId, amount })),
      ...extra,
    });
    const url = (id = '') => `/groups/${groupId}/expenses${id && `/${id}`}`;
    async function newExpense() {
      const res = await http()
        .post(url())
        .set(auth(an.token))
        .send(body({ [an.id]: 100, [ben.id]: 100, [cam.id]: 100 }))
        .expect(201);
      return res.body.id as string;
    }
    const put = (id: string, token: string, data: object) =>
      http().put(url(id)).set(auth(token)).send(data);
    const del = (id: string, token: string) => http().delete(url(id)).set(auth(token));
    const pay = (expenseId: string) =>
      http()
        .post(`/groups/${groupId}/settlements`)
        .set(auth(ben.token))
        .send({ fromUserId: ben.id, toUserId: an.id, amount: 100, expenseId });
    const net = async () =>
      (await http().get(`/groups/${groupId}/balances`).set(auth(an.token)).expect(200)).body.net;

    it('người trả hộ sửa được: số dư tính lại, chỉ báo cho người có phần thay đổi', async () => {
      const id = await newExpense();
      push.sent = [];
      const res = await put(
        id,
        an.token,
        body({ [an.id]: 50, [ben.id]: 200, [cam.id]: 100 }, { description: 'Bún bò' }),
      ).expect(200);
      expect(res.body).toMatchObject({ id, description: 'Bún bò', amount: 350 });
      expect(await net()).toEqual({ [an.id]: 300, [ben.id]: -200, [cam.id]: -100 });
      const [msg] = await sentTo(tokenOf('ben'));
      expect(msg).toMatchObject({
        body: `an đã sửa "Bún bò". Phần của bạn: 200đ`,
        data: { groupId, expenseId: id },
      });
      expect(moneyPushes().filter((m) => m.to === tokenOf('cam'))).toEqual([]);
      await del(id, an.token).expect(204);
    });

    it('xoá xong thì hết nợ, khoản chi trả 404 và người nợ được báo', async () => {
      const id = await newExpense();
      push.sent = [];
      await del(id, an.token).expect(204);
      await http().get(url(id)).set(auth(an.token)).expect(404);
      await del(id, an.token).expect(404);
      expect(Object.values(await net()).every((v) => v === 0)).toBe(true);
      const [msg] = await sentTo(tokenOf('cam'));
      expect(msg!.body).toBe('an đã xoá "Phở". Bạn không cần trả khoản này nữa');
      expect(msg!.data).toEqual({ type: 'expense', groupId });
    });

    it('người khác 403; sai tổng hoặc người ngoài nhóm 400; id lạ 404', async () => {
      const id = await newExpense();
      const ok = body({ [ben.id]: 300 });
      await put(id, ben.token, ok).expect(403);
      await del(id, ben.token).expect(403);
      await put(id, an.token, { ...ok, amount: 999 }).expect(400);
      await put(id, an.token, body({ 'user-la': 300 })).expect(400);
      await put('khong-co', an.token, ok).expect(404);
      await del(id, an.token).expect(204);
    });

    it('đang chờ hoặc đã trả thì khoá (409); bị từ chối thì mở lại', async () => {
      const id = await newExpense();
      const data = body({ [an.id]: 100, [ben.id]: 100 });
      const paid = await pay(id).expect(201);
      await put(id, an.token, data).expect(409);
      await del(id, an.token).expect(409);
      await http()
        .post(`/groups/${groupId}/settlements/${paid.body.id}/reject`)
        .set(auth(an.token))
        .expect(200);
      await put(id, an.token, data).expect(200);

      const again = await pay(id).expect(201);
      await http()
        .post(`/groups/${groupId}/settlements/${again.body.id}/confirm`)
        .set(auth(an.token))
        .expect(200);
      await del(id, an.token).expect(409);
    });

    it('khoản chi đã xoá thì không báo chuyển được nữa (400)', async () => {
      const id = await newExpense();
      await del(id, an.token).expect(204);
      await pay(id).expect(400);
    });

    it('huỷ báo chuyển: chỉ người báo, khi còn chờ; huỷ xong nợ và quyền sửa trở lại', async () => {
      const id = await newExpense();
      const drop = (sid: string, token: string) =>
        http().delete(`/groups/${groupId}/settlements/${sid}`).set(auth(token));
      const payable = async () =>
        (
          await http().get(`/groups/${groupId}/balances`).set(auth(an.token)).expect(200)
        ).body.payable.find((d: { fromUserId: string }) => d.fromUserId === ben.id)?.amount ?? 0;
      await http()
        .post('/users/me/push-tokens')
        .set(auth(an.token))
        .send({ token: tokenOf('an') })
        .expect(204);

      const owed = await payable();
      const paid = await pay(id).expect(201);
      expect(await payable()).toBe(owed - 100);
      await drop(paid.body.id, an.token).expect(403);
      push.sent = [];
      await drop(paid.body.id, ben.token).expect(204);
      const [msg] = await sentTo(tokenOf('an'));
      expect(msg).toMatchObject({
        body: 'ben báo nhầm, chưa chuyển 100đ cho bạn',
        data: { type: 'settlement', groupId, expenseId: id },
      });
      expect(await payable()).toBe(owed);
      await drop(paid.body.id, ben.token).expect(404);
      await put(id, an.token, body({ [an.id]: 200, [ben.id]: 100 })).expect(200);

      // Người nhận đã xác nhận thì không rút lại được.
      const again = await pay(id).expect(201);
      await http()
        .post(`/groups/${groupId}/settlements/${again.body.id}/confirm`)
        .set(auth(an.token))
        .expect(200);
      await drop(again.body.id, ben.token).expect(409);
    });
  });

  describe('đổi tên và rời nhóm', () => {
    type User = { id: string; token: string };
    let owner: User;
    let guest: User;
    let groupId: string;

    beforeAll(async () => {
      owner = await register('owner');
      guest = await register('guest');
      await befriend(owner, 'guest');
      const res = await http()
        .post('/groups')
        .set(auth(owner.token))
        .send({ name: 'Cắm trại', memberIds: [guest.id] })
        .expect(201);
      groupId = res.body.id;
    });

    const rename = (u: User, name: string) =>
      http().patch(`/groups/${groupId}`).set(auth(u.token)).send({ name });
    const leave = (u: User) => http().delete(`/groups/${groupId}/members/me`).set(auth(u.token));
    const addExpense = () =>
      http()
        .post(`/groups/${groupId}/expenses`)
        .set(auth(owner.token))
        .send({
          description: 'Lều',
          amount: 200,
          paidById: owner.id,
          splits: [
            { userId: owner.id, amount: 100 },
            { userId: guest.id, amount: 100 },
          ],
        });

    it('thành viên đổi được tên (bỏ khoảng trắng thừa); tên trống 400, người ngoài 403', async () => {
      const res = await rename(guest, '  Cắm trại Vũng Tàu ').expect(200);
      expect(res.body.name).toBe('Cắm trại Vũng Tàu');
      await rename(guest, '   ').expect(400);
      await rename(await register('stranger'), 'X').expect(403);
    });

    it('còn nợ hoặc còn lần chuyển đang chờ thì cả hai bên chưa rời được (409)', async () => {
      const expense = await addExpense().expect(201);
      expect((await leave(guest).expect(409)).body.message).toContain('cần trả 100đ');
      expect((await leave(owner).expect(409)).body.message).toContain('được nhận 100đ');

      // Trả chung công nợ nhóm, không gắn với khoản chi nên khoản chi không bị khoá vì đã trả.
      const paid = await http()
        .post(`/groups/${groupId}/settlements`)
        .set(auth(guest.token))
        .send({ fromUserId: guest.id, toUserId: owner.id, amount: 100 })
        .expect(201);
      expect((await leave(guest).expect(409)).body.message).toContain('đang chờ xác nhận');
      await http()
        .post(`/groups/${groupId}/settlements/${paid.body.id}/confirm`)
        .set(auth(owner.token))
        .expect(200);

      await leave(guest).expect(204);
      await http().get(`/groups/${groupId}`).set(auth(guest.token)).expect(403);
      await leave(guest).expect(403);
      const mine = await http().get('/groups').set(auth(guest.token)).expect(200);
      expect(mine.body).toEqual([]);

      const detail = await http().get(`/groups/${groupId}`).set(auth(owner.token)).expect(200);
      expect(detail.body.members.map((m: User) => m.id)).toEqual([owner.id]);
      expect(detail.body.formerMembers).toEqual([
        { id: guest.id, displayName: 'guest', avatarUrl: null },
      ]);

      // Người đã rời không bị ghi nợ thêm, và khoản cũ có họ không sửa hay xoá được.
      await addExpense().expect(400);
      await http()
        .delete(`/groups/${groupId}/expenses/${expense.body.id}`)
        .set(auth(owner.token))
        .expect(409);
    });

    it('thêm lại người đã rời thì họ là thành viên như cũ', async () => {
      const res = await http()
        .post(`/groups/${groupId}/members`)
        .set(auth(owner.token))
        .send({ userId: guest.id })
        .expect(201);
      expect(res.body.members).toHaveLength(2);
      expect(res.body.formerMembers).toEqual([]);
      await addExpense().expect(201);
    });
  });

  describe('lưu trữ nhóm và link xem nợ', () => {
    type User = { id: string; token: string };
    let an: User;
    let binh: User;
    let chi: User;
    let groupId: string;
    const spend = (payer: User, debtor: User, amount: number) =>
      http()
        .post(`/groups/${groupId}/expenses`)
        .set(auth(payer.token))
        .send({
          description: 'Lẩu',
          amount,
          paidById: payer.id,
          splits: [{ userId: debtor.id, amount }],
        });
    const archive = (u: User, archived: boolean) =>
      http().put(`/groups/${groupId}/archived`).set(auth(u.token)).send({ archived });
    const pay = (actor: User, from: User, to: User, amount: number) =>
      http()
        .post(`/groups/${groupId}/settlements`)
        .set(auth(actor.token))
        .send({ fromUserId: from.id, toUserId: to.id, amount });
    const makeLink = (u: User, debtorId: string) =>
      http().post(`/groups/${groupId}/debt-links`).set(auth(u.token)).send({ debtorId });
    const listLinks = (u: User) =>
      http().get(`/groups/${groupId}/debt-links`).set(auth(u.token)).expect(200);
    const pathOf = (url: string) => new URL(url).pathname;

    beforeEach(async () => {
      const n = `${Object.keys(phoneOf).length}`;
      an = await register(`an<${n}>`);
      binh = await register(`binh-${n}`);
      chi = await register(`chi-${n}`);
      await befriend(an, `binh-${n}`);
      await befriend(an, `chi-${n}`);
      const g = await http()
        .post('/groups')
        .set(auth(an.token))
        .send({ name: '<b>Lẩu</b>', memberIds: [binh.id, chi.id] })
        .expect(201);
      groupId = g.body.id;
    });

    describe('nhắc khéo', () => {
      const remind = (u: User, body: object) =>
        http().post(`/groups/${groupId}/reminders`).set(auth(u.token)).send(body);
      const notices = async (u: User) =>
        (await http().get('/users/me/notifications').set(auth(u.token)).expect(200)).body.items as {
          title: string;
          body: string;
          data: Record<string, string>;
        }[];
      const toPay = async (u: User) =>
        (await http().get('/users/me/summary').set(auth(u.token)).expect(200)).body.actions.toPay;

      it('người nợ nhận lời của KeePay, không thấy tên hay id người nhắc', async () => {
        const token = `ExponentPushToken[${groupId}]`;
        await http()
          .post('/users/me/push-tokens')
          .set(auth(binh.token))
          .send({ token })
          .expect(204);
        const { body: expense } = await spend(an, binh, 50_000).expect(201);
        expect((await toPay(binh))[0].remindedAt).toBeNull();
        await remind(an, { debtorId: binh.id, expenseId: expense.id }).expect(204);
        expect((await notices(binh))[0]!.data).toEqual({
          type: 'reminder',
          groupId,
          expenseId: expense.id,
        });
        const [notice] = await notices(binh);
        expect(notice!.body).toContain('50.000đ tiền Lẩu');
        expect(JSON.stringify(notice)).not.toContain('an<');
        expect(JSON.stringify(notice)).not.toContain(an.id);
        expect(push.sent.filter((m) => m.to === token).at(-1)).toMatchObject({
          title: notice!.title,
          channelId: 'reminders',
          priority: 'high',
        });
        expect((await toPay(binh))[0].remindedAt).toEqual(expect.any(String));
      });

      it('nợ gồm nhiều khoản: nhắc từ một khoản vẫn báo đúng tổng ở Công nợ', async () => {
        const { body: first } = await spend(an, binh, 50_000).expect(201);
        await spend(an, binh, 30_000).expect(201);
        await remind(an, { debtorId: binh.id, expenseId: first.id }).expect(204);
        const [notice] = await notices(binh);
        expect(notice!.body).toContain('80.000đ trong');
        expect(notice!.data).toEqual({ type: 'reminder', groupId });
        expect(await toPay(binh)).toEqual([
          expect.objectContaining({ amount: 80_000, remindedAt: expect.any(String) }),
        ]);
      });

      it('không nhắc dồn dập, và báo chuyển rồi thì thẻ hết nổi', async () => {
        await spend(an, binh, 50_000).expect(201);
        await remind(an, { debtorId: binh.id }).expect(204);
        expect((await remind(an, { debtorId: binh.id }).expect(409)).body.message).toContain(
          '6 giờ',
        );
        await pay(binh, binh, an, 20_000).expect(201);
        expect(await toPay(binh)).toEqual([
          expect.objectContaining({ amount: 30_000, remindedAt: null }),
        ]);
      });

      it('chỉ người đang được nợ mới nhắc được', async () => {
        const { body: expense } = await spend(an, binh, 50_000).expect(201);
        await remind(binh, { debtorId: an.id }).expect(409);
        await remind(an, { debtorId: chi.id }).expect(409);
        await remind(an, { debtorId: an.id }).expect(400);
        await remind(chi, { debtorId: binh.id, expenseId: expense.id }).expect(404);
        const outsider = await register(`ngoai-nhac-${groupId}`);
        await remind(outsider, { debtorId: binh.id }).expect(403);
        await pay(binh, binh, an, 50_000).expect(201);
        await remind(an, { debtorId: binh.id, expenseId: expense.id }).expect(409);
      });
    });

    it('chỉ lưu trữ khi cả nhóm đã huề; lưu trữ rồi thì chỉ xem tới khi mở lại', async () => {
      await spend(binh, chi, 5000).expect(201);
      expect((await archive(an, true).expect(409)).body.message).toContain('khoản nợ');
      await pay(chi, chi, binh, 5000).expect(201);
      expect((await archive(an, true).expect(409)).body.message).toContain('chờ xác nhận');
      const { body } = await http()
        .get(`/groups/${groupId}/balances`)
        .set(auth(binh.token))
        .expect(200);
      await http()
        .post(`/groups/${groupId}/settlements/${body.pending[0].id}/confirm`)
        .set(auth(binh.token))
        .expect(200);

      const outsider = await register(`ngoai-${groupId}`);
      await archive(outsider, true).expect(403);
      expect((await archive(an, true).expect(200)).body.archivedAt).not.toBeNull();
      const summary = await http().get('/users/me/summary').set(auth(chi.token)).expect(200);
      expect(summary.body.groups).toEqual([
        expect.objectContaining({ id: groupId, archived: true }),
      ]);

      expect((await spend(an, chi, 1000).expect(409)).body.message).toContain('đã lưu trữ');
      const { body: expenses } = await http()
        .get(`/groups/${groupId}/expenses`)
        .set(auth(an.token))
        .expect(200);
      await http()
        .delete(`/groups/${groupId}/expenses/${expenses[0].id}`)
        .set(auth(binh.token))
        .expect(409);
      await befriend(an, `ngoai-${groupId}`);
      const add = () =>
        http().post(`/groups/${groupId}/members`).set(auth(an.token)).send({ userId: outsider.id });
      await add().expect(409);

      expect((await archive(chi, false).expect(200)).body.archivedAt).toBeNull();
      await add().expect(201);
      await spend(an, chi, 1000).expect(201);
    });

    it('link xem nợ: chỉ người nhận tiền tạo được, trang hiện số tiền và tài khoản của họ', async () => {
      await spend(an, binh, 50000).expect(201);
      await makeLink(binh, an.id).expect(409);
      await makeLink(chi, binh.id).expect(409);
      await makeLink(an, chi.id).expect(409);

      const { body: link } = await makeLink(an, binh.id).expect(201);
      expect(pathOf(link.url)).toMatch(/^\/no\/[\w-]{32}$/);
      const days = (Date.parse(link.expiresAt) - Date.now()) / 86_400_000;
      expect(days).toBeGreaterThan(6.9);
      expect(days).toBeLessThanOrEqual(7);

      const open = () => http().get(pathOf(link.url));
      const noBank = await open().expect(200);
      expect(noBank.text).toContain('chưa thêm tài khoản ngân hàng');
      await http()
        .put('/users/me/bank-account')
        .set(auth(an.token))
        .send({ bankBin: '970436', accountNumber: '0123456789', accountHolder: 'AN DEMO' })
        .expect(200);
      const page = await open().expect(200).expect('Content-Type', /html/);
      expect(page.headers['cache-control']).toBe('no-store');
      for (const text of ['50.000đ', '0123456789', 'AN DEMO', 'Vietcombank', 'data:image/png'])
        expect(page.text).toContain(text);
      expect(page.text).toContain('&lt;b&gt;Lẩu');
      expect(page.text).not.toContain('<b>');

      // Gửi lại thì vẫn là link cũ, chỉ gia hạn; chỉ người tạo thấy link.
      expect(pathOf((await makeLink(an, binh.id).expect(201)).body.url)).toBe(pathOf(link.url));
      expect((await listLinks(an)).body).toHaveLength(1);
      expect((await listLinks(binh)).body).toEqual([]);

      // Báo đã chuyển là trang thôi hiện số tiền và số tài khoản.
      await pay(binh, binh, an, 50000).expect(201);
      const settled = await open().expect(200);
      expect(settled.text).toContain('không còn khoản nào');
      expect(settled.text).not.toContain('0123456789');
    });

    it('link xem nợ: tắt, hết hạn hoặc sai mã đều ra trang 404', async () => {
      await spend(an, binh, 50000).expect(201);
      const path = pathOf((await makeLink(an, binh.id).expect(201)).body.url);
      const remove = (u: User) =>
        http().delete(`/groups/${groupId}/debt-links/${binh.id}`).set(auth(u.token)).expect(204);
      await remove(chi);
      await http().get(path).expect(200);
      await remove(an);
      const gone = await http().get(path).expect(404);
      expect(gone.text).toContain('không dùng được nữa');
      expect((await listLinks(an)).body).toEqual([]);
      await http().get('/no/sai-ma').expect(404).expect('Content-Type', /html/);

      const renewed = pathOf((await makeLink(an, binh.id).expect(201)).body.url);
      expect(renewed).not.toBe(path);
      const stored = app.get(DebtLinksRepository) as InMemoryDebtLinksRepository;
      stored.items.forEach((l) => (l.expiresAt = new Date(Date.now() - 1)));
      await http().get(renewed).expect(404);
      expect((await listLinks(an)).body).toEqual([]);
      expect(pathOf((await makeLink(an, binh.id).expect(201)).body.url)).not.toBe(renewed);
    });
  });
});
