import react from '@vitejs/plugin-react'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

const dirname = path.dirname(fileURLToPath(import.meta.url))

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      // 워크스페이스 심볼릭 링크 대신 소스를 직접 바인딩해 TS 변환을 보장한다.
      '@tomatohero/core': path.resolve(dirname, '../../packages/core/src/index.ts'),
    },
  },
})
