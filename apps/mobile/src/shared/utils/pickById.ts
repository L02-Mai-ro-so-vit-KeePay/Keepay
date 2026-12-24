/** Cùng một id luôn ra cùng một phần tử, để mỗi người dễ nhận ra trong mọi màn hình. */
export function pickById<T>(id: string, options: readonly T[]): T {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return options[h % options.length]!;
}
