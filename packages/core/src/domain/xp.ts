// 스펙 §3 보상 — XP 계산과 레벨. 수치는 스펙 고정값.

/** 뽀모도로 세션 1회 완료 보상 */
export const SESSION_XP = 2
/** 러쉬(3일 과제) 완료 보너스 */
export const RUSH_BONUS = 20

/** 태그 보너스 배율: 태그 1개 이상이면 +10% */
const TAG_BONUS_MULTIPLIER = 1.1

/**
 * 퀘스트 완료 XP = ceil(분/5). 태그 1개 이상이면 +10%(반올림).
 */
export function questXp(minutes: number, tagCount: number): number {
  if (minutes <= 0) return 0
  const base = Math.ceil(minutes / 5)
  if (tagCount >= 1) {
    return Math.round(base * TAG_BONUS_MULTIPLIER)
  }
  return base
}

/**
 * 레벨 n→n+1 필요 XP = 100×n. 따라서 레벨 L 도달 누적 필요 XP = 50×L×(L−1).
 * levelFor는 그 식을 만족하는 최대 레벨을 반환한다.
 */
export function levelFor(totalXp: number): number {
  let level = 1
  while (50 * (level + 1) * level <= totalXp) {
    level++
  }
  return level
}

/** 다음 레벨까지 남은 XP */
export function xpForNextLevel(totalXp: number): number {
  const level = levelFor(totalXp)
  const needed = 50 * (level + 1) * level
  return needed - totalXp
}
