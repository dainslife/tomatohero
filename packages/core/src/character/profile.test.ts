import { describe, expect, it } from 'vitest'
import { SIDEKICK_PROFILES, defaultSidekick, sidekickById } from './profile'

describe('sidekick profile (사이)', () => {
  it('기본 사이드킥은 "사이"다', () => {
    expect(defaultSidekick().name).toBe('사이')
  })

  it('사이는 까만 픽시컷·태닝 피부에 갑옷을 입은 소녀다', () => {
    const sai = sidekickById('sai')
    expect(sai).toBeDefined()
    expect(sai!.appearance.hair).toBe('까만 픽시컷')
    expect(sai!.appearance.skin).toBe('태닝 피부')
    expect(sai!.appearance.outfit).toBe('갑옷')
    expect(sai!.appearance.gender).toBe('소녀')
  })

  it('모든 무드에 표정이 정의되어 있다', () => {
    const moods = ['positive', 'encouraging', 'displeased', 'despair'] as const
    for (const p of SIDEKICK_PROFILES) {
      for (const mood of moods) {
        expect(p.moodFace[mood]).toBeTruthy()
      }
    }
  })

  it('프로필 레지스트리: 알 수 없는 id는 기본 프로필로 폴백한다 (확장 가능성 보장)', () => {
    expect(sidekickById('unknown-id')).toEqual(defaultSidekick())
  })
})
