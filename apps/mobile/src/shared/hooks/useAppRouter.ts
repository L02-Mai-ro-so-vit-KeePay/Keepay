import { useRouter } from 'expo-router';
import { useMemo } from 'react';

const DOUBLE_TAP_MS = 700;
let last = { href: '', at: 0 };

/** `useRouter` nhưng bấm đúp vào một mục chỉ mở một màn. */
export function useAppRouter(): ReturnType<typeof useRouter> {
  const router = useRouter();
  return useMemo(
    () => ({
      ...router,
      push: (href, options) => {
        const key = JSON.stringify(href);
        const now = Date.now();
        if (key === last.href && now - last.at < DOUBLE_TAP_MS) return;
        last = { href: key, at: now };
        router.push(href, options);
      },
    }),
    [router],
  );
}
