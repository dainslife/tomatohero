# 토마토 용사님 v1 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 뽀모도로 + 퀘스트/투두/러쉬/사이드킥/주간 보스 레이드를 갖춘 로컬 퍼시스턴스 웹 프로토타입.

**Architecture:** 순수 도메인 로직(`src/domain/*`, 프레임워크 비의존, `now`는 인자 주입)과 UI(`src/features/*`)를 분리. 상태는 Zustand 스토어 하나가 localStorage와 동기화.

**Tech Stack:** Vite + React 19 + TypeScript, Zustand, Vitest + happy-dom. 백엔드 없음.

**Spec:** `.scratch/tomatohero-v1/spec.md` (A1–A5 결정 포함. 본 계획은 스펙과 함께 읽는다.)

**실행 방법:** 사용자 부재 중 "퍼미션 네가 다 가져도 좋아" 위임에 따라 **native(본 세션 직접 구현)** 로 선택. 스펙/계획/선택 이유는 최종 보고에 포함.

## Global Constraints

- 도메인 함수는 Date.now() 등을 직접 부르지 않는다 — 날짜/시각은 문자열(`YYYY-MM-DD`, `dateKey`) 또는 인자로 받는다.
- 보상 수치 고정값: 세션 XP +2, 러쉬 보너스 +20, 태그 보너스 +10%(반올림 Math.round), 기본 XP = Math.ceil(분/5).
- 레벨: n→n+1 필요 XP = 100×n. 레벨 L 누적 필요 = 50×L×(L−1).
- 호감도 공식(개방일 기준): 같은 날 재방문 무변화 / 어제 방문 → streak+1, affection+1 / 공백 g일(g≥1) → affection = affection − g + 1, streak=1.
- 레이드: 주 시작 = 월요일, weekKey = 해당 월요일 `YYYY-MM-DD`. HP = 주간목표×6(기본 15 → 90). 데미지: 퀘스트 4 / 연결 투두 2 / 미연결 투두 1 / 러쉬 8. HP 하한 0, 넘친 데미지 미반영. 주가 바뀌면 이전 주 결과 승리(HP 0)/패배 기록 후 초기화.
- storage 키: `tomatohero:v1`. 파싱 실패/스키마 불일치 → 기본 상태로 안전 초기화.
- UI 언어는 한국어. 스타일은 CSS 파일(프레임워크 없이).

## Review Focus

1. **자정 걸침 타이머**: 집중 세션 중 날짜가 바뀌면 스트릭/투두/레이드 기준일이 어디에 귀속되는가 — 세션 완료 시점 기준. 테스트: Task 7의 완료 콜백이 완료 시각의 dateKey를 쓰는지 확인(Task 7 Step 1).
2. **localStorage 파손**: 저장값이 JSON이 아니거나 필수 필드가 없으면 앱이 빈 화면이 되지 않고 기본 상태로 시작. 테스트: Task 5.
3. **연속 미사용 후 복귀**: 공백 g일 복귀 시 호감도가 음수로 내려갈 수 있고(streak 10 → 공백 15 → −4), 대사가 despair 티어로 나옴. 테스트: Task 2, 6.
4. **주 경계 롤오버**: 이전 주에 HP 미달이면 패배 기록, 데미지 이월 안 됨(HP 0 클램프, 남은 데미지 유실 허용). 테스트: Task 4.
5. **투두 일일 리셋**: lastTodoReset ≠ 오늘이면 렌더 시점에 미완료 투두를 전날 아카이브로. 테스트: Task 5(순수 함수) + Task 10.

---

### Task 1: 프로젝트 스캐폴드

**Files:**
- Create: Vite 템플릿 생성물, `src/styles.css`, `vitest.config.ts`, `src/domain/types.ts`

**Interfaces:**
- Produces: `npm run dev` / `npm run build` / `npm test` 모두 동작. `types.ts`에 전 도메인 타입 정의(아래 Task들이 소비).

`types.ts` 최소 정의(이후 Task에서 확장 금지 — 여기서 한 번에 정의):

```ts
export type QuestKind = 'preset' | 'custom'
export interface Quest { id: string; title: string; description: string; minutes: number; tags: string[]; kind: QuestKind; createdAt: string }
export interface Todo { id: string; text: string; done: boolean; linkedQuestId: string | null; dateKey: string }
export interface Rush { id: string; title: string; startDate: string; progress: Record<string, boolean> }
export interface RaidState { weekKey: string; bossName: string; bossDamage: number; weeklyGoal: number; history: { weekKey: string; won: boolean }[] }
export interface AppState {
  quests: Quest[]; todos: Todo[]; archivedTodos: Todo[]; rush: Rush | null
  totalXp: number; streak: number; affection: number; lastUsedDate: string
  raid: RaidState; lastTodoReset: string
}
```

- [ ] **Step 1:** `npm create vite@latest . -- --template react-ts`로 스캐폴드(기존 문서 파일 보존), zustand 설치, vitest+happy-dom 설치, `vitest.config.ts`에 `environment: 'happy-dom'`.
- [ ] **Step 2:** `npm run build && npm test` — build PASS, test "no tests" 통과 확인.
- [ ] **Step 3:** Commit `chore: scaffold vite react-ts app`.

### Task 2: 스트릭·호감도 도메인

**Files:**
- Create: `src/domain/streak.ts`, `src/domain/streak.test.ts`

**Interfaces:**
- Consumes: `AppState`의 streak/affection/lastUsedDate 필드.
- Produces: `applyDailyVisit(state: VisitState, today: string): VisitState` — `VisitState = { streak: number; affection: number; lastUsedDate: string }`. 날짜는 `YYYY-MM-DD` 문자열, 일수 차이는 `Date` UTC 파싱으로 계산.

- [ ] **Step 1: 실패 테스트** — 케이스 3개:
  1. 같은 날 재방문: `{streak: 5, affection: 5, lastUsedDate: '2026-11-28'}` → 동일 반환.
  2. 어제 방문: streak 5, affection 5, lastUsed '2026-11-27', today '2026-11-28' → `{6, 6, '2026-11-28'}`.
  3. 공백 15일(streak 10, affection 10, lastUsed '2026-11-12', today '2026-11-28') → `{streak: 1, affection: -4, lastUsedDate: '2026-11-28'}` (g=15: 10−15+1).
- [ ] **Step 2:** `npm test -- streak` FAIL 확인.
- [ ] **Step 3:** `applyDailyVisit` 구현. 개월 경계 포함해 UTC 기준 일수 차이로 계산.
- [ ] **Step 4:** PASS 확인.
- [ ] **Step 5:** Commit `feat: streak and affection domain logic`.

### Task 3: XP·레벨 도메인

**Files:**
- Create: `src/domain/xp.ts`, `src/domain/xp.test.ts`

**Interfaces:**
- Produces: `questXp(minutes: number, tagCount: number): number`, `levelFor(totalXp: number): number`, `xpForNextLevel(totalXp: number): number`(다음 레벨까지 남은 XP), 상수 `SESSION_XP = 2`, `RUSH_BONUS = 20`.

- [ ] **Step 1: 실패 테스트** — `questXp(25, 0) === 5`, `questXp(7, 0) === 2`(올림), `questXp(25, 2) === 6`(5×1.1 round), `questXp(0, 0) === 0`, `levelFor(0) === 1`, `levelFor(100) === 2`, `levelFor(300) === 3`, `levelFor(99) === 1`, `xpForNextLevel(100) === 200`, `xpForNextLevel(0) === 100`.
- [ ] **Step 2:** FAIL 확인.
- [ ] **Step 3:** 구현 — 레벨 L 누적필요 = 50×L×(L−1)을 만족하는 최대 L이 `levelFor`.
- [ ] **Step 4:** PASS 확인.
- [ ] **Step 5:** Commit `feat: xp and level domain logic`.

### Task 4: 주간 보스 레이드 도메인

**Files:**
- Create: `src/domain/raid.ts`, `src/domain/raid.test.ts`, `src/domain/presets.ts`(보스 이름 목록 포함, 프리셋 퀘스트도 여기 정의)

**Interfaces:**
- Consumes: `RaidState`, `Quest`.
- Produces:
  - `weekKeyOf(dateKey: string): string` — 해당 주 월요일 반환.
  - `newRaid(weekKey: string, weeklyGoal: number): RaidState` — bossName = 보스 목록에서 `(해시(weekKey) % 목록길이)` 결정적 선택.
  - `applyDamage(raid: RaidState, kind: 'quest' | 'linkedTodo' | 'todo' | 'rush'): RaidState` — 데미지 4/2/1/8, bossDamage 가산(HP 상한 미만으로 클램프), weekKey 불변.
  - `bossMaxHp(weeklyGoal: number): number` — `weeklyGoal * 6`.
  - `rolloverWeek(raid: RaidState, newWeekKey: string): RaidState` — history에 `{weekKey, won: bossDamage >= bossMaxHp}` push 후 `newRaid(newWeekKey, weeklyGoal)`.
  - `PRESET_QUESTS: Omit<Quest, 'id' | 'createdAt' | 'kind'>[]` — 공부/운동/독서/정리/명상 5개(분: 25/30/20/15/10, 태그 예: ['학습'] 등).

- [ ] **Step 1: 실패 테스트** — `weekKeyOf('2026-11-28')(토) === '2026-11-23'`(월), `weekKeyOf('2026-11-23') === '2026-11-23'`, `bossMaxHp(15) === 90`, quest 데미지 4 반영, 연속 데미지로 90 초과 시 클램프(90 고정), `rolloverWeek` 승리/패배 기록 + 초기화, 보스 이름이 같은 weekKey에 결정적.
- [ ] **Step 2:** FAIL 확인.
- [ ] **Step 3:** 구현 — 월요일 계산은 UTC 기준 `getUTCDay()` 사용.
- [ ] **Step 4:** PASS 확인.
- [ ] **Step 5:** Commit `feat: weekly boss raid domain`.

### Task 5: 영속화·스토어

**Files:**
- Create: `src/data/storage.ts`, `src/data/storage.test.ts`, `src/data/store.ts`
- Modify: `src/domain/types.ts` — 없으면 그대로.

**Interfaces:**
- Consumes: `AppState`, Task 2–4의 순수 함수들.
- Produces:
  - `loadState(): { state: AppState; corrupted: boolean }` — 키 `tomatohero:v1`, 기본 상태는 `defaultState(today: string)` 생성.
  - `saveState(state: AppState): void`, `exportJson(state: AppState): string`.
  - `defaultState(today: string): AppState`.
  - Zustand 스토어 `useGame` — 상태에 `AppState` 슬라이스 + 액션: `boot(today)`(applyDailyVisit + 레이드 rollover + 투두 리셋 일괄), `completeQuest(id)`, `addQuest(input)`, `toggleTodo(id, today)`, `addTodo(text, linkedQuestId, today)`, `recordSession(minutes, dateKey)`, `checkRush(dateKey)`, `startRush(title, today)`, `exportBackup()`. 모든 액션은 순수 도메인 함수를 호출하고 끝나면 `saveState`.
  - 투두 리셋 순수 함수: `resetTodos(todos, lastTodoReset, today): { todos, archivedTodos, lastTodoReset }` — 미완료를 archivedTodos로 이동. storage.ts에 둔다.

- [ ] **Step 1: 실패 테스트(storage)** — round-trip(save→load 동일), 깨진 JSON → `{state: default, corrupted: true}`, `resetTodos`가 미완료만 이동.
- [ ] **Step 2:** FAIL 확인.
- [ ] **Step 3:** 구현.
- [ ] **Step 4:** PASS 확인. (`npm test` 전체도 함께)
- [ ] **Step 5:** Commit `feat: persistence and game store`.

### Task 6: 사이드킥 대사

**Files:**
- Create: `src/features/sidekick/dialogue.ts`, `src/features/sidekick/dialogue.test.ts`

**Interfaces:**
- Produces:
  - `moodFor(affection: number): 'positive' | 'encouraging' | 'displeased' | 'despair'` — ≥3 positive, 1–2 encouraging, −3–0 displeased, <−3 despair.
  - `pickLine(mood: Mood, event: 'greet' | 'questComplete' | 'streakUp', rng: () => number): string` — 한국어 대사 풀 3개 이상/조합, rng로 결정적 선택.

- [ ] **Step 1: 실패 테스트** — mood 경계값(3, 2, 1, 0, −3, −4), `pickLine`이 rng 고정 시 같은 대사 반환.
- [ ] **Step 2:** FAIL 확인.
- [ ] **Step 3:** 구현(대사 작성 포함 — 스펙의 반응 규칙: 상승 긍정, 단기 하락 떨떠름/격려, 장기 하락 절망).
- [ ] **Step 4:** PASS 확인.
- [ ] **Step 5:** Commit `feat: sidekick dialogue tiers`.

### Task 7: 타이머 도메인

**Files:**
- Create: `src/domain/timer.ts`, `src/domain/timer.test.ts`

**Interfaces:**
- Produces: `type Phase = 'work' | 'shortBreak' | 'longBreak'`; `PHASE_MINUTES: Record<Phase, number>` = { work: 25, shortBreak: 5, longBreak: 15 }; `nextPhase(phase: Phase, workSessionsBefore: number): Phase` — work 후 4번째 세션이면 longBreak, 아니면 shortBreak; 휴식 후 항상 work.

- [ ] **Step 1: 실패 테스트** — `nextPhase('work', 3) === 'shortBreak'`, `nextPhase('work', 4) === 'longBreak'`, `nextPhase('shortBreak', 4) === 'work'`, `nextPhase('longBreak', 4) === 'work'`.
- [ ] **Step 2:** FAIL 확인. **Step 3:** 구현. **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat: pomodoro phase machine`.

### Task 8: 앱 셸 + 사이드킥 UI

**Files:**
- Create: `src/app/App.tsx`(교체), `src/features/sidekick/Sidekick.tsx`, `src/ui/styles.css`
- Modify: `src/main.tsx` — App 마운트, styles.css 임포트.

**Interfaces:**
- Consumes: `useGame`, `moodFor`, `pickLine`.
- Produces: App 레이아웃 — 상단 사이드킥 패널(인사말 + 호감도·스트릭 표시), 하단 탭(퀘스트/투두/러쉬/레이드/타이머). 탭 상태는 App 로컬 state.

- [ ] **Step 1:** Sidekick 컴포넌트 — boot 시 `applyDailyVisit` 결과 반영된 mood로 greet 대사, 호감도 수치와 스트릭 표시.
- [ ] **Step 2:** `npm run build` PASS + `npm run dev` 수동 확인 불가하므로 `npm test` 전체 PASS로 대체 검증.
- [ ] **Step 3:** Commit `feat: app shell and sidekick greeting`.

### Task 9: 퀘스트 UI

**Files:**
- Create: `src/features/quests/QuestList.tsx`, `src/features/quests/QuestForm.tsx`
- Modify: `src/app/App.tsx` — 탭 연결.

**Interfaces:**
- Consumes: `PRESET_QUESTS`, `questXp`, store 액션 `completeQuest`, `addQuest`.
- Produces: 퀘스트 탭 — 프리셋 목록(최초 1회 시드, id는 `preset-<slug>`), 사용자 정의 폼(제목/내용/시간/태그 콤마 구분), 완료 버튼 → XP 획득 + 레이드 데미지.

- [ ] **Step 1:** 구현 — 완료 시 questXp로 totalXp 가산, 레이드에 quest 데미지.
- [ ] **Step 2:** `npm run build && npm test` PASS.
- [ ] **Step 3:** Commit `feat: quest list and custom quest form`.

### Task 10: 투두 UI

**Files:**
- Create: `src/features/todos/TodoList.tsx`
- Modify: `src/app/App.tsx`

**Interfaces:**
- Consumes: `toggleTodo`, `addTodo`, `resetTodos`(boot에서 이미 호출됨).
- Produces: 오늘 투두 목록 + 퀘스트 연결 셀렉트(선택 가능/미선택) + 추가/체크/삭제. 체크 시 레이드 데미지(연결 2 / 미연결 1).

- [ ] **Step 1:** 구현. **Step 2:** build+test PASS. **Step 3:** Commit `feat: daily todo list`.

### Task 11: 러쉬 UI

**Files:**
- Create: `src/features/rush/RushPanel.tsx`
- Modify: `src/app/App.tsx`

**Interfaces:**
- Consumes: `startRush`, `checkRush`.
- Produces: 러쉬 없으면 시작 폼(제목), 있으면 제목 + 시작일 + 3일(시작일, +1, +2일) 진행 체크박스 + D-day 표시. 3일 모두 체크 시 완료 → RUSH_BONUS XP + 레이드 rush 데미지 + 러쉬 해제.

- [ ] **Step 1:** 구현. **Step 2:** build+test PASS. **Step 3:** Commit `feat: 3-day rush panel`.

### Task 12: 타이머 UI

**Files:**
- Create: `src/features/timer/TimerView.tsx`
- Modify: `src/app/App.tsx`

**Interfaces:**
- Consumes: `PHASE_MINUTES`, `nextPhase`, `recordSession`, 퀘스트 목록.
- Produces: 퀘스트 선택(또는 무연결) + 시작/일시정지/스킵 + 남은 시간 표시. setInterval 1초, 0 도달 시 `nextPhase` 전환 + work 완료 시 `recordSession(minutes, dateKey)` → 세션 XP +2. dateKey는 세션 완료 시점 기준(Review Focus 1).

- [ ] **Step 1:** 구현. **Step 2:** build+test PASS. **Step 3:** Commit `feat: pomodoro timer view`.

### Task 13: 레이드 UI

**Files:**
- Create: `src/features/raid/BossRaid.tsx`
- Modify: `src/app/App.tsx`

**Interfaces:**
- Consumes: `bossMaxHp`, store의 raid 상태, `weeklyGoal` 조정(폼에서 ±).
- Produces: 보스 이름 + HP 바 + 주간 목표/달성 현황 + 전주 전적(history). 목표 조정은 다음 주부터 적용(현재 주 HP는 유지).

- [ ] **Step 1:** 구현. **Step 2:** build+test PASS. **Step 3:** Commit `feat: weekly boss raid panel`.

### Task 14: 마무리 — 백업·레벨 표시·전체 검증

**Files:**
- Create: `src/ui/BackupBar.tsx`, `GLOSSARY.md`, `docs/adr/0001-v1-기술-선택.md`, `docs/adr/0002-호감도-계산-규칙.md`
- Modify: `src/app/App.tsx` — 레벨/XP 표시(`levelFor`, `xpForNextLevel`), BackupBar(exportJson → 다운로드), 상단에 파손 복구 안내(corrupted 시 표시).

- [ ] **Step 1:** 구현. GLOSSARY.md에는 퀘스트/투두/러쉬/사이드킥/호감도/레이드/주간목표 용어 정의, ADR-0001에는 스펙 결정 A1–A5 기록, ADR-0002에는 호감도 공식과 개방 질문(감산 스트릭 규칙) 기록.
- [ ] **Step 2:** `npm run build && npm test` 전체 PASS. **Step 3:** 최종 커밋 `feat: level display, backup export, domain docs`.
