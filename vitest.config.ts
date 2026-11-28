import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'node:path'

// 모노레포 통합 테스트 설정:
// - packages/core: 순수 로직 — node 환경 (DOM 불필요)
// - apps/web: React UI — happy-dom 환경
export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'core',
          environment: 'node',
          include: ['packages/core/**/*.test.{ts,tsx}'],
        },
      },
      {
        plugins: [react()],
        resolve: {
          alias: {
            '@tomatohero/core': path.resolve(__dirname, 'packages/core/src/index.ts'),
          },
        },
        test: {
          name: 'web',
          environment: 'happy-dom',
          globals: true,
          include: ['apps/web/**/*.test.{ts,tsx}'],
        },
      },
    ],
  },
})
