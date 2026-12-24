import * as env from '../../config/env';
import { BrevoMailSender } from './brevo-mail-sender';

const message = { to: 'an@example.com', subject: 'Mã', text: 'Mã: 123456' };

describe('BrevoMailSender', () => {
  const use = (vars: Partial<env.Env>) =>
    jest.spyOn(env, 'loadEnv').mockReturnValue({ NODE_ENV: 'production', ...vars } as env.Env);
  const configured = { BREVO_API_KEY: 'khoa', MAIL_FROM: 'keepay@example.com' };
  afterEach(() => jest.restoreAllMocks());

  it('gửi đúng người nhận, người gửi và khoá API', async () => {
    use(configured);
    const post = jest.spyOn(global, 'fetch').mockResolvedValue(new Response('{}', { status: 201 }));
    await new BrevoMailSender().send(message);
    const [url, init] = post.mock.calls[0]!;
    expect(url).toBe('https://api.brevo.com/v3/smtp/email');
    expect(init!.headers).toMatchObject({ 'api-key': 'khoa' });
    expect(JSON.parse(init!.body as string)).toEqual({
      sender: { name: 'KeePay', email: 'keepay@example.com' },
      to: [{ email: 'an@example.com' }],
      subject: 'Mã',
      textContent: 'Mã: 123456',
    });
  });

  it('dịch vụ từ chối hoặc mất mạng thì báo 503', async () => {
    use(configured);
    const post = jest
      .spyOn(global, 'fetch')
      .mockResolvedValueOnce(new Response('', { status: 401 }));
    await expect(new BrevoMailSender().send(message)).rejects.toThrow('Chưa gửi được email');
    post.mockRejectedValueOnce(new Error('mất mạng'));
    await expect(new BrevoMailSender().send(message)).rejects.toThrow('Chưa gửi được email');
  });

  it('production thiếu cấu hình thì từ chối thay vì in mã ra log', async () => {
    use({});
    await expect(new BrevoMailSender().send(message)).rejects.toThrow('chưa bật gửi email');
  });
});
