import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // テンプレートはアプリと同じ書き方で import する。テストでは build を待たずに src を読む
  resolve: {
    alias: { '@kumiko-ds/react': fileURLToPath(new URL('src/index.ts', import.meta.url)) },
  },
  test: {
    include: ['{src,test}/**/*.test.{ts,tsx}'],
    environment: 'jsdom',
    setupFiles: ['test/setup.ts'],
  },
});
