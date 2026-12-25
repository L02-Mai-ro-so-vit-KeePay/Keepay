import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { MailImage, MailMessage } from './mail-sender';

export interface CodeMail {
  subject: string;
  title: string;
  /** Mã dùng để làm gì. */
  lead: string;
  /** Vì sao người nhận có thư này. */
  reason: string;
}

// Từ src/modules/mail hay dist/modules/mail thì ../../.. đều là apps/server.
const ASSETS = join(__dirname, '../../../assets/mail');
const image = (id: string, filename: string, contentType: string): MailImage => ({
  id,
  filename,
  contentType,
  base64: readFileSync(join(ASSETS, filename)).toString('base64'),
});
const images: MailImage[] = [
  image('hero', 'hero.gif', 'image/gif'),
  image('signature', 'signature.png', 'image/png'),
];

const FONT = "'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const INK = '#16241F';
const MUTED = '#55655E';
const BRAND = '#24624F';

/** Thư chứa mã 6 số, kèm bản chữ thường cho app mail không hiện HTML. */
export function codeMail(
  { subject, title, lead, reason }: CodeMail,
  code: string,
): Omit<MailMessage, 'to'> {
  const expiry = 'Mã có hiệu lực trong 10 phút. Không gửi mã này cho ai.';
  const ignore = 'Nếu không phải bạn, hãy bỏ qua thư. Đây là thư tự động, vui lòng không trả lời.';
  return {
    subject,
    text: `${title}\n\n${lead}\n\n${code}\n\n${expiry}\n\nTrân trọng,\nĐội ngũ KeePay\n\n${reason} ${ignore}`,
    // Dùng bảng và style trong từng thẻ vì nhiều app mail bỏ thẻ <style> và flexbox.
    html: `<!DOCTYPE html>
<html lang="vi">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${subject}</title></head>
<body style="margin:0;padding:0;background:#F7F6EF">
<div style="display:none;max-height:0;overflow:hidden">${lead}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#F7F6EF"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#FFFFFF" style="max-width:480px;background:#FFFFFF;border-radius:20px">
<tr><td align="center" style="padding:28px 24px 0;font:800 24px/30px ${FONT};color:${INK}">Kee<span style="color:${BRAND}">Pay</span></td></tr>
<tr><td align="center" style="padding:12px 24px 0"><img src="cid:hero" width="168" height="168" alt="" style="display:block;border:0"></td></tr>
<tr><td align="center" style="padding:12px 24px 6px;font:700 24px/32px ${FONT};color:${INK}">${title}</td></tr>
<tr><td align="center" style="padding:0 24px 22px;font:16px/25px ${FONT};color:${MUTED}">${lead}</td></tr>
<tr><td style="padding:0 24px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" bgcolor="#EEF4F0" style="background:#EEF4F0;border-radius:14px;padding:20px 8px"><div style="font:700 38px/46px Consolas,Menlo,monospace;letter-spacing:7px;padding-left:7px;color:${BRAND};-webkit-user-select:all;user-select:all">${code}</div></td></tr></table></td></tr>
<tr><td align="center" style="padding:18px 24px 30px;font:14px/22px ${FONT};color:${MUTED}">${expiry}</td></tr>
<tr><td style="padding:0 24px"><div style="border-top:1px solid #DAD9CF;font-size:0;line-height:0">&nbsp;</div></td></tr>
<tr><td style="padding:24px 24px 30px;font:15px/23px ${FONT};color:${INK}">Trân trọng,
<table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:14px"><tr>
<td style="padding-right:16px"><img src="cid:signature" width="60" height="60" alt="" style="display:block;border:0"></td>
<td style="border-left:1px solid #DAD9CF;padding-left:16px"><div style="font:700 17px/24px ${FONT};color:${INK}">Đội ngũ KeePay</div><div style="font:14px/21px ${FONT};color:${MUTED}">Ứng dụng chia tiền nhóm và<br>thanh toán bằng mã VietQR</div></td>
</tr></table></td></tr>
</table>
<div style="max-width:440px;padding-top:18px;font:12px/19px ${FONT};color:${MUTED}">${reason}<br>${ignore}</div>
</td></tr></table>
</body>
</html>`,
    images,
  };
}
