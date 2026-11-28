// 사이드킥 프로필 — 캐릭터를 데이터로 분리해 언제든 추가/수정할 수 있게 한다.
// 새 캐릭터는 SIDEKICK_PROFILES에 프로필 하나를 추가하는 것으로 확장된다.
// 비주얼(이미지/SVG)을 도입할 때는 appearance 필드를 유지한 채
// 웹/UI 레이어에서 profile.id로 아트를 선택하면 된다.

import type { Mood } from './dialogue'

export interface SidekickAppearance {
  hair: string
  skin: string
  outfit: string
  gender: string
}

export interface SidekickProfile {
  id: string
  name: string
  appearance: SidekickAppearance
  /** 무드별 표정 (이모지 기본값 — 아트로 대체 가능) */
  moodFace: Record<Mood, string>
  moodLabel: Record<Mood, string>
  /** 한 줄 소개 */
  intro: string
}

export const SIDEKICK_PROFILES: SidekickProfile[] = [
  {
    id: 'sai',
    name: '사이',
    appearance: {
      hair: '까만 픽시컷',
      skin: '태닝 피부',
      outfit: '갑옷',
      gender: '소녀',
    },
    moodFace: {
      positive: '🌟',
      encouraging: '🌱',
      displeased: '🥀',
      despair: '💧',
    },
    moodLabel: {
      positive: '호감 만점',
      encouraging: '든든함',
      displeased: '서운함',
      despair: '절망',
    },
    intro: '갑옷을 입은 태닝 피부의 픽시컷 소녀. 토마토 용사님의 모험을 곁에서 독려한다.',
  },
]

/** id로 프로필을 찾는다. 없으면 기본 프로필로 폴백한다(호출자가 절대 undefined를 받지 않도록). */
export function sidekickById(id: string): SidekickProfile {
  return SIDEKICK_PROFILES.find((p) => p.id === id) ?? defaultSidekick()
}

export function defaultSidekick(): SidekickProfile {
  return SIDEKICK_PROFILES[0]
}
