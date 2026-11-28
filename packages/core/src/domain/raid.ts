// 스펙 §3 주간 보스 레이드 + §4 presets. 주 시작은 월요일(UTC 기준).

import type { Quest, RaidState } from './types'

export const BOSS_NAMES = [
  '무르익은 토마토 왕',
  '방울토마토 도적단 두목',
  '잘 익은 가지 마법사',
  '칼 꽂힌 양파 기사',
  '부패한 거품 해파리',
] as const

export const DAMAGE = { quest: 4, linkedTodo: 2, todo: 1, rush: 8 } as const
export type DamageKind = keyof typeof DAMAGE

/** dateKey(YYYY-MM-DD)가 속한 주의 월요일을 반환한다. */
export function weekKeyOf(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number)
  const date = new Date(Date.UTC(y, m - 1, d))
  const day = date.getUTCDay() // 0=일
  const offsetToMonday = (day + 6) % 7
  date.setUTCDate(date.getUTCDate() - offsetToMonday)
  return date.toISOString().slice(0, 10)
}

function hashWeekKey(weekKey: string): number {
  let hash = 0
  for (const ch of weekKey) {
    hash = (hash * 31 + ch.charCodeAt(0)) >>> 0
  }
  return hash
}

export function bossMaxHp(weeklyGoal: number): number {
  return weeklyGoal * 6
}

export function newRaid(weekKey: string, weeklyGoal: number): RaidState {
  return {
    weekKey,
    bossName: BOSS_NAMES[hashWeekKey(weekKey) % BOSS_NAMES.length],
    bossDamage: 0,
    weeklyGoal,
    history: [],
  }
}

/** 데미지를 적용한다. HP(bossMaxHp) 상한으로 클램프 — 넘친 데미지는 미반영. */
export function applyDamage(raid: RaidState, kind: DamageKind): RaidState {
  const max = bossMaxHp(raid.weeklyGoal)
  return {
    ...raid,
    bossDamage: Math.min(raid.bossDamage + DAMAGE[kind], max),
  }
}

/** 주가 바뀌었을 때: 이전 주 결과를 기록하고 새 보스를 준비한다. 보류된 목표 변경을 적용한다. */
export function rolloverWeek(raid: RaidState, newWeekKey: string): RaidState {
  const won = raid.bossDamage >= bossMaxHp(raid.weeklyGoal)
  const newRaidState = newRaid(newWeekKey, raid.pendingGoal ?? raid.weeklyGoal)
  return {
    ...newRaidState,
    history: [...raid.history, { weekKey: raid.weekKey, won }],
  }
}

// --- 프리셋 퀘스트 (스펙: 유형 정보 수집용 기본 카테고리) ---

export const PRESET_QUESTS: Omit<Quest, 'id' | 'createdAt' | 'kind'>[] = [
  { title: '공부하기', description: '맡은 과목을 뽀모도로로 몰입해서 공부한다.', minutes: 25, tags: ['학습'] },
  { title: '운동하기', description: '몸을 움직인다. 산책도 운동이다.', minutes: 30, tags: ['운동'] },
  { title: '독서하기', description: '책 한 챕터 이상 읽는다.', minutes: 20, tags: ['독서'] },
  { title: '공간 정리', description: '책상이나 방을 정돈한다.', minutes: 15, tags: ['생활'] },
  { title: '명상하기', description: '10분간 마음을 가다듬는다.', minutes: 10, tags: ['마음'] },
]
