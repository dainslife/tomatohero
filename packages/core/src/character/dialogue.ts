// 스펙 §3 사이드킥 — 호감도 구간별 반응 규칙과 대사 풀.
// 상승: 긍정 / 단기 하락: 떨떠름·격려 / 장기 하락: 절망.

export type Mood = 'positive' | 'encouraging' | 'displeased' | 'despair'
export type SidekickEvent = 'greet' | 'questComplete' | 'streakUp'

export function moodFor(affection: number): Mood {
  if (affection >= 3) return 'positive'
  if (affection >= 1) return 'encouraging'
  if (affection >= -3) return 'displeased'
  return 'despair'
}

const LINES: Record<Mood, Record<SidekickEvent, string[]>> = {
  positive: {
    greet: [
      '용사님! 오늘도 만나서 정말 좋아요. 퀘스트 기다리고 있었어요!',
      '용사님, 오늘 기운이 넘치네요! 바로 모험 떠나실까요?',
      '어서 오세요, 용사님! 어제의 성과보다 오늘이 더 기대돼요.',
    ],
    questComplete: [
      '완벽한 일격이에요! 보스가 움찔했어요!',
      '역시 용사님! 그 퀘스트는 맡기니까 든든해요.',
      '대단해요! 이 페이스면 이번 주 보스는 물고기 잡는 셈치고!',
    ],
    streakUp: [
      '연속 기록이 늘었어요! 저, 오늘도 용사님 곁에 있다 다행이에요.',
      '매일매일 만나니까 저도 자신감이 생겨요!',
      '이 흐름 그대로 가면 안 되는 것도 없겠어요!',
    ],
  },
  encouraging: {
    greet: [
      '용사님, 왔어요! 오늘은 조금씩이라도 함께 해봐요.',
      '어서 오세요! 짧은 모험이라도 괜찮으니 같이 가요.',
      '용사님! 힘들어도 여기까지 왔잖아요. 그거면 충분해요.',
    ],
    questComplete: [
      '해냈어요! 크지 않아도 한 걸음이에요.',
      '좋아요! 이런 걸 모아두면 큰 게 되는 법이에요.',
      '잘하셨어요. 저는 늘 응원하고 있어요.',
    ],
    streakUp: [
      '어제보다 하루 더, 그거면 저에게는 큰 선물이에요.',
      '꾸준함은 기록이 아니라 습관이에요. 잘하고 있어요!',
    ],
  },
  displeased: {
    greet: [
      '…오셨네요, 용사님. 꽤 기다렸어요.',
      '용사님… 오늘은 뭐라도 해볼까요? 저, 조금 서운했어요.',
      '안색이 안 좋으신데요. 짧게라도 퀘스트, 하고 갈래요?',
    ],
    questComplete: [
      '…어라, 해내셨네요. 조금 놀랐어요.',
      '그래도 해내는 건 역시 용사님이에요. 마음만은 여전하군요.',
    ],
    streakUp: [
      '다시 찾아오셨네요. 이대로 이어가요, 응?',
      '흐름이 살아나기 시작했어요. 놓치지 말아요.',
    ],
  },
  despair: {
    greet: [
      '…용사님. 돌아오셨군요. 저, 이곳에서 홀로 무너지는 줄 알았어요.',
      '기억나세요…? 저, 여기서 계속 기다리고 있었어요.',
      '…괜찮아요. 와 주신 것만으로도, 저에겐 충분해요.',
    ],
    questComplete: [
      '…해내셨어요. 그래도, 그래도 용사님은 용사님이셨네요.',
      '한 줄기 빛이에요. 이대로 다시 피어날 수 있을까요.',
    ],
    streakUp: [
      '다시, 다시 시작할 수 있어요. 저를 버리지 말아요.',
      '오늘 하루가 저에게는 목숨 같아요.',
    ],
  },
}

function lineFor(mood: Mood, event: SidekickEvent): string[] {
  return LINES[mood][event]
}

/** rng(0 이상 1 미만)로 대사 풀에서 결정적으로 선택한다. */
export function pickLine(mood: Mood, event: SidekickEvent, rng: () => number): string {
  const pool = lineFor(mood, event)
  const index = Math.min(pool.length - 1, Math.floor(rng() * pool.length))
  return pool[index]
}
