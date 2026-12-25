import { useEffect, useState } from 'react';

export const SLOW_MESSAGE = 'Mạng đang chậm, đợi thêm chút nhé…';
const SLOW_AFTER_MS = 5000;

/** true khi đã chờ lâu, để nói rõ là mạng chậm chứ không phải app treo. */
export function useSlow(): boolean {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), SLOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);
  return slow;
}
