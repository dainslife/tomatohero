# apps/mobile (예정)

토마토 용사님 모바일 앱. 지금은 스캐폴드하지 않는다(YAGNI) — 수요가 생기면 아래 순서로 연결한다.

## 코어 연결 방법 (ADR-0003)

1. `npm create @expo` 등으로 Expo(React Native) 앱을 이 디렉터리에 생성한다.
2. `package.json`에 `"@tomatohero/core": "*"` 의존을 추가한다 (워크스페이스 자동 링크).
3. 저장소 어댑터를 구현한다 — 코어의 `KeyValueStorage` 포트만 만족하면 된다:

```ts
import AsyncStorage from '@react-native-async-storage/async-storage'
import type { KeyValueStorage } from '@tomatohero/core'

export const asyncStorageAdapter: KeyValueStorage = {
  getItem: (key) => AsyncStorage.getItem(key),
  setItem: (key, value) => AsyncStorage.setItem(key, value),
}
```

4. 앱 시작 시 `boot(todayKey(), asyncStorageAdapter)`를 호출한다.
5. UI는 React Native 컴포넌트로 작성하고, 상태는 `useStore(gameStore, selector)`로 바인딩한다 (웹의 `adapters/game-hooks.ts`와 동일한 패턴).

## 제약

- 코어의 영속화·도메인 로직은 DOM을 사용하지 않으므로 그대로 동작한다.
- 웹 전용 코드(styles.css, React DOM 컴포넌트)는 `apps/web`에만 존재한다 — 코어에 화면 코드를 추가하지 않는다.
