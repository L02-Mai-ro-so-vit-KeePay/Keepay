import { Logger } from '@nestjs/common';
import * as env from '../../config/env';
import { MailjetMailSender } from './mailjet-mail-sender';

const message = { to: 'an@example.com', subject: 'Mã', text: 'Mã: 123456' };

describe('MailjetMailSender', () => {
  const use = (vars: Partial<env.Env>) =>
    jest.spyOn(env, 'loadEnv').mockReturnValue({ NODE_ENV: 'production', ...vars } as env.Env);
  const configured = {
    MAILJET_API_KEY: 'khoa',
    MAILJET_SECRET_KEY: 'bi-mat',
    MAIL_FROM: 'keepay@example.com',
  };
  const respond = (status: number, body: unknown) =>
    jest
      .spyOn(global, 'fetch')
      .mockResolvedValue(
        new Response(typeof body === 'string' ? body : JSON.stringify(body), { status }),
      );
  afterEach(() => jest.restoreAllMocks());

  it('gửi đúng người nhận, người gửi và khoá API', async () => {
    use(configured);
    const post = respond(200, { Messages: [{ Status: 'success' }] });
    await new MailjetMailSender().send(message);
    const [url, init] = post.mock.calls[0]!;
    expect(url).toBe('https://api.mailjet.com/v3.1/send');
    expect(init!.headers).toMatchObject({
      authorization: `Basic ${Buffer.from('khoa:bi-mat').toString('base64')}`,
    });
    expect(JSON.parse(init!.body as string)).toEqual({
      Messages: [
        {
          From: { Email: 'keepay@example.com', Name: 'KeePay' },
          To: [{ Email: 'an@example.com' }],
          Subject: 'Mã',
          TextPart: 'Mã: 123456',
        },
      ],
    });
  });

  it('có bản HTML thì gửi kèm ảnh theo id mà HTML gọi', async () => {
    use(configured);
    const post = respond(200, { Messages: [{ Status: 'success' }] });
    await new MailjetMailSender().send({
      ...message,
      html: '<img src="cid:hero">',
      images: [{ id: 'hero', filename: 'a.gif', contentType: 'image/gif', base64: 'AAAA' }],
    });
    expect(JSON.parse(post.mock.calls[0]![1]!.body as string).Messages[0]).toMatchObject({
      TextPart: 'Mã: 123456',
      HTMLPart: '<img src="cid:hero">',
      InlinedAttachments: [
        { ContentID: 'hero', Filename: 'a.gif', ContentType: 'image/gif', Base64Content: 'AAAA' },
      ],
    });
  });

  it.each([
    ['sai khoá', 401, { StatusCode: 401 }, 'HTTP 401'],
    ['khoá bị tạm khoá', 401, { ErrorCode: 'mj-0001' }, 'mj-0001'],
    [
      'người gửi chưa xác nhận',
      400,
      { Messages: [{ Status: 'error', Errors: [{ ErrorCode: 'send-0008' }] }] },
      'send-0008',
    ],
    ['HTTP 200 nhưng thư bị từ chối', 200, { Messages: [{ Status: 'error' }] }, 'HTTP 200'],
    ['phản hồi không phải JSON', 502, '<html>', 'HTTP 502'],
  ])('%s thì báo 503 và chỉ log mã lỗi', async (_name, status, body, logged) => {
    use(configured);
    const warn = jest.spyOn(Logger.prototype, 'warn').mockImplementation();
    respond(status, body);
    await expect(new MailjetMailSender().send(message)).rejects.toThrow('Chưa gửi được email');
    expect(warn.mock.calls[0]![0]).toContain(logged);
    expect(warn.mock.calls[0]![0]).not.toMatch(/an@example.com|123456|bi-mat/);
  });

  it('mất mạng thì báo 503', async () => {
    use(configured);
    jest.spyOn(global, 'fetch').mockRejectedValue(new Error('mất mạng'));
    await expect(new MailjetMailSender().send(message)).rejects.toThrow('Chưa gửi được email');
  });

  it.each(['MAILJET_API_KEY', 'MAILJET_SECRET_KEY', 'MAIL_FROM'] as const)(
    'production thiếu %s thì từ chối thay vì in mã ra log',
    async (missing) => {
      use({ ...configured, [missing]: undefined });
      await expect(new MailjetMailSender().send(message)).rejects.toThrow('chưa bật gửi email');
    },
  );
});
