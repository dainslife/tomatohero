import { describe, expect, it } from 'vitest'

// 스캐폴드 검증: vitest 환경(happy-dom)이 동작하는지 확인하는 자리표시자 테스트.
// Task 8에서 App이 실제 UI로 교체될 때 이 파일은 도메인 스모크 테스트로 대체된다.
describe('scaffold', () => {
  it('vitest + happy-dom environment runs', () => {
    expect(typeof document).toBe('object')
    expect(1 + 1).toBe(2)
  })
})
