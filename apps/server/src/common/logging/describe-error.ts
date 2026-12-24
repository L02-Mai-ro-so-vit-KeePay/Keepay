/**
 * Mô tả lỗi để ghi log mà không lộ dữ liệu người dùng: message của Prisma chứa tham số truy vấn (số điện
 * thoại, số tài khoản) nên bị bỏ, message khác thì che các dãy số dài.
 */
export function describeError(e: unknown): string {
  if (!(e instanceof Error)) return 'Lỗi không rõ loại';
  const code = 'code' in e && typeof e.code === 'string' ? ` ${e.code}` : '';
  const message = e.name.startsWith('Prisma') ? '' : `: ${e.message.replace(/\d{6,}/g, '***')}`;
  const frames = (e.stack ?? '').split('\n').filter((line) => /^\s+at /.test(line));
  return [`${e.name}${code}${message}`, ...frames].join('\n');
}
