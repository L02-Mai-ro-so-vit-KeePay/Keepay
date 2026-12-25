import { codeMail } from './code-mail';

const template = { subject: 'Tiêu đề', title: 'Xác nhận', lead: 'Nhập mã.', reason: 'Lý do.' };

describe('codeMail', () => {
  const mail = codeMail(template, '012345');

  it('mã viết liền trong cả hai bản để copy được, giữ số 0 ở đầu', () => {
    expect(mail.text).toContain('012345');
    expect(mail.html).toContain('>012345<');
  });

  it('mọi ảnh trong thư đều được gửi kèm, không tải từ ngoài', () => {
    const used = [...mail.html!.matchAll(/<img src="([^"]+)"/g)].map((m) => m[1]);
    expect(used).toEqual(mail.images!.map((i) => `cid:${i.id}`));
    for (const { base64 } of mail.images!) expect(base64.length).toBeGreaterThan(1000);
    expect(mail.html).not.toMatch(/https?:/);
  });
});
