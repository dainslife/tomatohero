// 코어 vanilla 스토어 → React 훅 바인딩.
// UI는 이 훅만 사용한다. 스토어 로직은 전부 @tomatohero/core에 있다.

import { useStore } from 'zustand'
import { gameStore, metaStore, type AppState } from '@tomatohero/core'

export function useGame<T>(selector: (state: AppState) => T): T {
  return useStore(gameStore, selector)
}

export function useCorrupted(): boolean {
  return useStore(metaStore, (s) => s.corrupted)
}
