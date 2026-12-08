const groupThousands = (n: number) =>
  Math.round(Math.abs(n))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/** 1500000 -> "1.500.000đ" (không phụ thuộc Intl để chạy ổn định trên Hermes). */
export function formatCurrency(amount: number): string {
  return `${amount < 0 ? '-' : ''}${groupThousands(amount)}đ`;
}

/** Số tiền luôn có dấu để không phụ thuộc màu: +700.000đ / -350.000đ / 0đ. */
export function formatSignedCurrency(amount: number): string {
  if (amount === 0) return '0đ';
  return `${amount > 0 ? '+' : '-'}${groupThousands(amount)}đ`;
}
