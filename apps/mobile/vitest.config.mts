import path from 'node:path';
import { defineConfig } from 'vitest/config';

// Chỉ test tầng domain (thuần TypeScript, không cần môi trường React Native).
export default defineConfig({
  resolve: { alias: { '@': path.resolve(process.cwd(), 'src') } },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    // Tính cả màn hình chưa có test, để con số không đẹp hơn thực tế.
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['**/*.d.ts', '**/*.test.ts'],
      reporter: ['text', 'html', 'json-summary'],
    },
  },
});
