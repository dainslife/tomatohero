// 웹 플랫폼 저장소 어댑터 — 코어의 KeyValueStorage 포트 구현.
// 모바일 앱은 같은 포트를 AsyncStorage로 구현하면 된다 (ADR-0003).

import type { KeyValueStorage } from '@tomatohero/core'

export const localStorageAdapter: KeyValueStorage = {
  getItem: (key) => window.localStorage.getItem(key),
  setItem: (key, value) => window.localStorage.setItem(key, value),
}
