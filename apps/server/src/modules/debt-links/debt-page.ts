import { formatCurrency } from '@keepay/shared';
import { toDataURL } from 'qrcode';

export interface DebtPage {
  groupName: string;
  debtorName: string;
  creditorName: string;
  /** 0 = đã trả đủ hoặc đang chờ xác nhận. */
  amount: number;
  expiresAt: Date;
  bank: {
    name: string;
    accountNumber: string;
    accountHolder: string;
    qrPayload: string;
  } | null;
}

const ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};
/** Tên người và tên nhóm do người dùng nhập, nên phải escape trước khi ghép vào HTML. */
const esc = (text: string) => text.replace(/[&<>"']/g, (c) => ESCAPES[c]!);

const dateText = (d: Date) =>
  new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(d);

// CSP của helmet chặn script, nên trang chỉ có HTML và CSS. Màu lấy theo bảng màu của app.
const layout = (title: string, body: string) => `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<meta property="og:site_name" content="KeePay">
<meta property="og:title" content="${title}">
<title>${title}</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#f7f6ef;color:#16241f;font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
main{max-width:440px;margin:0 auto;padding:24px 20px 40px}
.logo{font-weight:800;color:#24624f;font-size:20px}
.card{background:#fff;border-radius:24px;padding:24px;margin-top:16px;overflow-wrap:anywhere}
h1{font-size:20px;line-height:1.35;margin:0}
p{margin:8px 0 0}
.amount{font-size:36px;font-weight:800;line-height:1.2;color:#b8481c;margin-top:12px}
.muted{color:#55655e;font-size:14px}
.qr{display:block;width:100%;max-width:280px;margin:0 auto}
dl{margin:16px 0 0}
dt{color:#55655e;font-size:14px;margin-top:12px}
dd{margin:0;font-weight:600}
.copy{font-size:20px;-webkit-user-select:all;user-select:all}
</style>
</head>
<body><main><div class="logo">KeePay</div>${body}</main></body>
</html>`;

export async function renderDebtPage(page: DebtPage): Promise<string> {
  const [debtor, creditor, group] = [page.debtorName, page.creditorName, page.groupName].map(esc);
  if (page.amount === 0)
    return layout(
      'KeePay: không còn khoản cần chuyển',
      `<section class="card"><h1>${debtor} không còn khoản nào cần chuyển cho ${creditor}</h1>
<p class="muted">Nhóm ${group}. Đã trả đủ hoặc đang chờ ${creditor} xác nhận.</p></section>`,
    );
  const { bank } = page;
  const pay = bank
    ? `<section class="card">
<img class="qr" alt="Mã VietQR để chuyển tiền" src="${await toDataURL(bank.qrPayload, { width: 560, margin: 2 })}">
<p class="muted">Quét bằng app ngân hàng. Đang xem trên điện thoại thì nhấn giữ để lưu ảnh, rồi chọn ảnh đó trong app ngân hàng.</p>
<dl>
<dt>Ngân hàng</dt><dd>${esc(bank.name)}</dd>
<dt>Số tài khoản</dt><dd class="copy">${esc(bank.accountNumber)}</dd>
<dt>Chủ tài khoản</dt><dd>${esc(bank.accountHolder)}</dd>
</dl></section>`
    : `<section class="card"><p>${creditor} chưa thêm tài khoản ngân hàng. Bạn hỏi ${creditor} cách chuyển nhé.</p></section>`;
  return layout(
    `KeePay: ${creditor} gửi bạn khoản cần chuyển`,
    `<section class="card"><h1>${debtor} cần chuyển cho ${creditor}</h1>
<p class="amount">${formatCurrency(page.amount)}</p>
<p class="muted">Nhóm ${group}, đã bù trừ các khoản chi chung.</p></section>
${pay}
<p class="muted">Chuyển xong, bạn báo trong app KeePay hoặc nhắn ${creditor} để xác nhận. Link dùng được tới ${dateText(page.expiresAt)}.</p>`,
  );
}

export const renderGonePage = () =>
  layout(
    'KeePay: link không dùng được',
    `<section class="card"><h1>Link này không dùng được nữa</h1>
<p class="muted">Link đã hết hạn hoặc đã bị tắt. Bạn hỏi người gửi để nhận link mới.</p></section>`,
  );
