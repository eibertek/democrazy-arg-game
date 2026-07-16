import type { Question, DebateQuestion, GameEvent, Decision, PartyId } from '@/lib/types'

export function pickQuestion(
  questions: Question[],
  candidateId: string,
  askedIds: string[]
): Question {
  const available = questions.filter(
    q => !askedIds.includes(q.id) &&
         (q.compatible_candidates.includes(candidateId) || q.compatible_candidates.includes('all'))
  )
  const pool = available.length > 0 ? available : questions
  return pool[Math.floor(Math.random() * pool.length)]
}

export function pickDecision(decisions: Decision[], resolvedIds: string[]): Decision {
  const available = decisions.filter(d => !resolvedIds.includes(d.id))
  const pool = available.length > 0 ? available : decisions
  return pool[Math.floor(Math.random() * pool.length)]
}

export function pickDebateQuestions(
  questions: DebateQuestion[],
  candidateId: string,
  playerPartyId: PartyId,
  askedIds: string[],
  count: number
): DebateQuestion[] {
  const eligible = questions.filter(q =>
    q.asker_party !== playerPartyId &&
    !askedIds.includes(q.id) &&
    (q.compatible_candidates.includes(candidateId) || q.compatible_candidates.includes('all'))
  )
  const pool = eligible.length >= count ? eligible : questions.filter(q => q.asker_party !== playerPartyId)
  const shuffled = [...pool].sort(() => Math.random() - 0.5)

  // First pass: one question per asker party to ensure variety
  const result: DebateQuestion[] = []
  const usedParties = new Set<PartyId>()
  for (const q of shuffled) {
    if (result.length >= count) break
    if (!usedParties.has(q.asker_party)) {
      result.push(q)
      usedParties.add(q.asker_party)
    }
  }
  // Second pass: fill remaining slots
  for (const q of shuffled) {
    if (result.length >= count) break
    if (!result.includes(q)) result.push(q)
  }
  return result.slice(0, count)
}

export function maybePickEvent(events: GameEvent[], phase: string): GameEvent | null {
  if (Math.random() > 0.30) return null
  const pool = events.filter((e: GameEvent & { phase?: string }) => !e.phase || e.phase === phase)
  if (pool.length === 0) return null
  return pool[Math.floor(Math.random() * pool.length)]
}
