'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useGameStore } from '@/store/game-store'
import { calculateVoteShare, calculateApproval } from '@/lib/game/affinity'
import { applyEffects } from '@/lib/game/affinity'
import { pickQuestion, pickDebateQuestions, maybePickEvent } from '@/lib/game/engine'
import { determinePresidentialWinner } from '@/lib/game/electoral'

import GameHud from '@/components/shared/game-hud'
import PollChart from '@/components/campaign/poll-chart'
import EventCard from '@/components/campaign/event-card'
import {
  MediaSelector,
  QuestionCard,
  DebateCard,
  ResultCard,
} from '@/components/campaign/interview-card'

import candidatesData from '@/data/candidates.json'
import partiesData from '@/data/parties.json'
import mediaData from '@/data/media.json'
import questionsData from '@/data/questions.json'
import eventsData from '@/data/events.json'
import debatesData from '@/data/debates.json'

import type { Media, Question, QuestionOption, DebateQuestion, GameEvent, VoterSegment, Party, PartyId } from '@/lib/types'
import type { Candidate } from '@/lib/types'

// ─── Election calendar ────────────────────────────────────────────────────────
const CAMPAIGN_START   = new Date('2025-07-07') // lunes 7 de julio
const PASO_TURN        = 7   // semana del 18 ago
const ELECTION_TURN    = 17  // semana del 27 oct
const BALLOTAGE_TURN   = 22  // semana del 1 dic (si aplica)
const CAMPAIGN_TURNS   = 22

function getTurnDate(turn: number): Date {
  const d = new Date(CAMPAIGN_START)
  d.setDate(d.getDate() + (turn - 1) * 7)
  return d
}

function formatTurnDate(turn: number): string {
  const d = getTurnDate(turn)
  return d.toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' })
}

// ─── Rest animation component ─────────────────────────────────────────────────
function RestCard({ onComplete }: { onComplete: () => void }) {
  useEffect(() => {
    const t = setTimeout(onComplete, 2200)
    return () => clearTimeout(t)
  }, [onComplete])

  return (
    <div style={{
      background: 'var(--surface)',
      border: '1px solid var(--border)',
      borderRadius: '10px',
      padding: '2rem 1.5rem',
      textAlign: 'center',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: '1rem',
      animation: 'fadeIn 0.3s ease',
    }}>
      <style>{`
        @keyframes fadeIn { from { opacity:0; transform:translateY(8px) } to { opacity:1; transform:translateY(0) } }
        @keyframes fillBar { from { width:0% } to { width:100% } }
        @keyframes pulse { 0%,100% { opacity:1 } 50% { opacity:0.4 } }
      `}</style>
      <div style={{ fontSize: '2.5rem', animation: 'pulse 1.5s ease infinite' }}>💤</div>
      <div>
        <div style={{ fontSize: '1.05rem', fontWeight: 700, color: '#E8EFF8', marginBottom: '0.3rem' }}>
          Descansando esta semana
        </div>
        <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
          Sin exposición mediática. La semana pasa…
        </div>
      </div>
      <div style={{ width: '100%', height: '4px', background: 'var(--border)', borderRadius: '999px', overflow: 'hidden' }}>
        <div style={{
          height: '100%',
          background: '#74ACDF',
          borderRadius: '999px',
          animation: 'fillBar 2s linear forwards',
        }} />
      </div>
    </div>
  )
}

// ─── Election calendar strip ───────────────────────────────────────────────────
function ElectionCalendar({ turn }: { turn: number }) {
  const events = [
    { turn: PASO_TURN,      label: 'PASO',       month: 'Agosto',    color: '#F39C12' },
    { turn: ELECTION_TURN,  label: 'Elecciones', month: 'Octubre',   color: '#27AE60' },
    { turn: BALLOTAGE_TURN, label: 'Ballotage',  month: 'Diciembre', color: '#E74C3C' },
  ]

  const currentDate = formatTurnDate(turn)
  // Fill goes from 0 (turn 1) to 100% (turn CAMPAIGN_TURNS)
  const fillPct = Math.min(((turn - 1) / (CAMPAIGN_TURNS - 1)) * 100, 100)

  return (
    <div style={{
      background: 'var(--surface)',
      border: '1px solid var(--border)',
      borderRadius: '10px',
      padding: '0.9rem 1.25rem',
    }}>
      <div style={{ marginBottom: '0.9rem' }}>
        <div style={{ fontSize: '0.62rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>
          Semana {turn} · {currentDate}
        </div>
        <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#E8EFF8' }}>
          Calendario electoral
        </div>
      </div>

      {/* Timeline — dots positioned proportionally at their real turn positions */}
      <div style={{ position: 'relative', height: '64px', overflow: 'visible' }}>
        {/* Track */}
        <div style={{
          position: 'absolute',
          top: '6px',
          left: 0,
          right: 0,
          height: '3px',
          background: 'var(--border)',
          borderRadius: '999px',
          zIndex: 0,
        }}>
          <div style={{
            height: '100%',
            width: `${fillPct}%`,
            background: '#74ACDF',
            borderRadius: '999px',
            transition: 'width 0.4s ease',
          }} />
        </div>

        {/* Dots & labels — absolutely placed at proportional positions */}
        {events.map(ev => {
          const isPast = turn > ev.turn
          const isCurrent = turn === ev.turn
          const weeksLeft = ev.turn - turn
          // Proportional position: turn 1 → 0%, turn CAMPAIGN_TURNS → 100%
          const leftPct = ((ev.turn - 1) / (CAMPAIGN_TURNS - 1)) * 100

          return (
            <div
              key={ev.label}
              style={{
                position: 'absolute',
                left: `${leftPct}%`,
                top: 0,
                transform: 'translateX(-50%)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '3px',
                zIndex: 1,
              }}
            >
              <div style={{
                width: '14px',
                height: '14px',
                borderRadius: '50%',
                background: isPast || isCurrent ? ev.color : 'var(--border)',
                border: `2px solid ${isPast || isCurrent ? ev.color : 'var(--border)'}`,
                boxShadow: isCurrent ? `0 0 0 4px color-mix(in srgb, ${ev.color} 25%, transparent)` : 'none',
                transition: 'all 0.3s ease',
                flexShrink: 0,
              }} />
              <div style={{
                fontSize: '0.62rem',
                fontWeight: 700,
                color: isPast || isCurrent ? ev.color : 'var(--text-muted)',
                textAlign: 'center',
                lineHeight: 1.2,
                whiteSpace: 'nowrap',
              }}>
                {ev.label}
              </div>
              <div style={{ fontSize: '0.58rem', color: 'var(--text-muted)', textAlign: 'center', whiteSpace: 'nowrap' }}>
                {isPast ? '✓' : isCurrent ? '← hoy' : weeksLeft > 0 ? `${weeksLeft} sem.` : ev.month}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ─── PASO event card ──────────────────────────────────────────────────────────
function PasoCard({ onContinue, voteShare, parties }: {
  onContinue: () => void
  voteShare: Record<string, number>
  parties: Party[]
}) {
  const sorted = Object.entries(voteShare)
    .filter(([id]) => id !== 'ninguno')
    .sort(([, a], [, b]) => b - a)
    .slice(0, 4)

  return (
    <div style={{
      background: 'var(--surface)',
      border: '1px solid #F39C12',
      borderLeft: '4px solid #F39C12',
      borderRadius: '10px',
      padding: '1.25rem 1.5rem',
      display: 'flex',
      flexDirection: 'column',
      gap: '1rem',
    }}>
      <div style={{ fontSize: '0.62rem', fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#F39C12' }}>
        🗳️ PASO · Primarias abiertas
      </div>
      <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#E8EFF8', lineHeight: 1.3 }}>
        Se realizaron las elecciones primarias
      </h3>
      <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
        Los resultados de las PASO definen quién compite en octubre. Estas son las intenciones de voto al día de hoy:
      </p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
        {sorted.map(([id, pct]) => {
          const party = parties.find(p => p.id === id)
          return (
            <div key={id} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <span style={{ fontSize: '0.72rem', fontWeight: 700, color: party?.color ?? '#888', minWidth: '3rem' }}>{party?.shortLabel}</span>
              <div style={{ flex: 1, height: '6px', background: 'var(--border)', borderRadius: '999px', overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${pct}%`, background: party?.color ?? '#888', borderRadius: '999px' }} />
              </div>
              <span style={{ fontSize: '0.78rem', fontWeight: 700, color: party?.color ?? '#888', minWidth: '3rem', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                {pct.toFixed(1)}%
              </span>
            </div>
          )
        })}
      </div>
      <button
        onClick={onContinue}
        style={{ padding: '0.7rem', background: '#F39C12', color: '#07101E', border: 'none', borderRadius: '6px', fontSize: '0.85rem', fontWeight: 700, cursor: 'pointer', textTransform: 'uppercase', letterSpacing: '0.05em' }}
      >
        Continuar campaña →
      </button>
    </div>
  )
}

type TurnPhase =
  | 'idle'
  | 'resting'
  | 'select-media'
  | 'answer-question'
  | 'debate-question'
  | 'result'
  | 'debate-result'
  | 'event'
  | 'paso'
  | 'election-result'
  | 'game-over'

interface SegmentImpact {
  label: string
  delta: number       // raw affinity change in that segment
  populationPct: number
  partyColor: string
}

export default function CampaignPage() {
  const router = useRouter()
  const { candidateId, turn, phase, segments, mediaOnCooldown, approvalRating, ballotageOpponent, gameOverReason } = useGameStore()
  const applyDecision = useGameStore(s => s.applyDecision)
  const applyEvent = useGameStore(s => s.applyEvent)
  const advanceTurn = useGameStore(s => s.advanceTurn)
  const enterBallotage = useGameStore(s => s.enterBallotage)
  const setCooldown = useGameStore(s => s.setCooldown)
  const transitionToGovernment = useGameStore(s => s.transitionToGovernment)
  const congress = useGameStore(s => s.congress)

  const [turnPhase, setTurnPhase] = useState<TurnPhase>('idle')
  const [selectedMedia, setSelectedMedia] = useState<Media | null>(null)
  const [activeQuestion, setActiveQuestion] = useState<Question | null>(null)
  const [questionQueue, setQuestionQueue] = useState<Question[]>([])
  const [questionIndex, setQuestionIndex] = useState(0)
  const [accumulatedImpacts, setAccumulatedImpacts] = useState<SegmentImpact[]>([])
  const [interviewStartApproval, setInterviewStartApproval] = useState(0)
  const [pendingEvent, setPendingEvent] = useState<GameEvent | null>(null)
  const [impacts, setImpacts] = useState<SegmentImpact[]>([])
  const [approvalDelta, setApprovalDelta] = useState(0)
  const [electionResult, setElectionResult] = useState<{
    playerWins: boolean
    needsBallotage: boolean
    playerInRunoff: boolean
    voteShare: Record<string, number>
    first: string
    second: string
  } | null>(null)
  const askedQuestionsRef = useRef<string[]>([])
  const askedDebatesRef = useRef<string[]>([])
  const [debateQueue, setDebateQueue] = useState<DebateQuestion[]>([])
  const [debateIndex, setDebateIndex] = useState(0)
  const [activeDebateQuestion, setActiveDebateQuestion] = useState<DebateQuestion | null>(null)

  // Redirect if no game started
  useEffect(() => {
    if (phase === 'menu' || !candidateId) router.replace('/')
  }, [phase, candidateId, router])

  // Handle game-over state (approval/governability collapsed)
  useEffect(() => {
    if (phase === 'game_over') setTurnPhase('game-over')
  }, [phase])

  // Check for election transition (fires for both first round and ballotage second round)
  useEffect(() => {
    if (phase === 'election' && candidateId) {
      const voteShare = calculateVoteShare(segments) as Record<string, number>
      const playerParty = (candidatesData as Candidate[]).find(c => c.id === candidateId)?.partyId ?? 'lla'
      const { ballotageOpponent: opp } = useGameStore.getState()

      if (opp !== null) {
        // SECOND ROUND: whoever has more votes wins (simple majority)
        const playerPct = voteShare[playerParty] ?? 0
        const oppPct = voteShare[opp] ?? 0
        const playerWins = playerPct > oppPct
        setElectionResult({
          playerWins,
          needsBallotage: false,
          playerInRunoff: true,
          voteShare,
          first: playerWins ? playerParty : opp,
          second: playerWins ? opp : playerParty,
        })
      } else {
        // FIRST ROUND
        const { winner, needsBallotage, first, second } = determinePresidentialWinner(
          voteShare as Parameters<typeof determinePresidentialWinner>[0]
        )
        setElectionResult({
          playerWins: winner === playerParty,
          needsBallotage,
          playerInRunoff: needsBallotage && (first === playerParty || second === playerParty),
          voteShare,
          first,
          second,
        })
      }
      setTurnPhase('election-result')
    }
  }, [phase])

  if (!candidateId) return null

  const candidate = (candidatesData as Candidate[]).find(c => c.id === candidateId)
  const party = (partiesData as Party[]).find(p => p.id === candidate?.partyId)
  const playerColor = party?.color ?? '#888'
  const playerPartyId = candidate?.partyId ?? 'lla'

  const voteShare = calculateVoteShare(segments) as Record<string, number>

  // ── Handlers ───────────────────────────────────────────────────────────────

  const QUESTIONS_PER_INTERVIEW = 2

  function mergeImpacts(existing: SegmentImpact[], incoming: SegmentImpact[]): SegmentImpact[] {
    const map = new Map<string, SegmentImpact>()
    for (const imp of existing) map.set(imp.label, imp)
    for (const imp of incoming) {
      const prev = map.get(imp.label)
      map.set(imp.label, prev ? { ...prev, delta: prev.delta + imp.delta } : imp)
    }
    return Array.from(map.values())
  }

  // Unrounded approval helper — avoids integer rounding artifacts in delta display
  function calcApprovalRaw(segs: typeof segments): number {
    const weighted = segs.reduce((s, seg) => s + (seg.affinity[playerPartyId as PartyId] / 100) * seg.population_pct, 0)
    const total = segs.reduce((s, seg) => s + seg.population_pct, 0)
    return total > 0 ? weighted / total * 100 : 0
  }

  function handleSelectMedia(media: Media) {
    const asked = [...askedQuestionsRef.current]
    const queue: Question[] = []
    for (let i = 0; i < QUESTIONS_PER_INTERVIEW; i++) {
      const q = pickQuestion(questionsData as Question[], candidateId!, asked)
      asked.push(q.id)
      queue.push(q)
    }
    askedQuestionsRef.current = asked
    setQuestionQueue(queue)
    setQuestionIndex(0)
    setActiveQuestion(queue[0])
    setAccumulatedImpacts([])
    setInterviewStartApproval(calcApprovalRaw(segments))
    setSelectedMedia(media)
    setCooldown(media.id, media.turns_cooldown)
    setTurnPhase('answer-question')
  }

  function handleSkipInterview() {
    setTurnPhase('resting')
  }

  const DEBATE_QUESTIONS = 5
  const DEBATE_COOLDOWN  = 3

  function handleStartDebate() {
    const asked = [...askedDebatesRef.current]
    const queue = pickDebateQuestions(
      debatesData as DebateQuestion[],
      candidateId!,
      playerPartyId,
      asked,
      DEBATE_QUESTIONS,
    )
    askedDebatesRef.current = [...asked, ...queue.map(q => q.id)]
    setDebateQueue(queue)
    setDebateIndex(0)
    setActiveDebateQuestion(queue[0])
    setAccumulatedImpacts([])
    setInterviewStartApproval(calcApprovalRaw(segments))
    setCooldown('debate', DEBATE_COOLDOWN)
    setTurnPhase('debate-question')
  }

  function handleDebateAnswer(option: QuestionOption) {
    if (!activeDebateQuestion) return

    // Hot-topic multiplier (same as interviews) but no media reach scaling
    const hotScaled = option.effects.map(effect => {
      const seg = segments.find(s => s.id === effect.segmentId)
      const isHot = seg?.hot_topics.includes(activeDebateQuestion.topic) ?? false
      return {
        ...effect,
        delta: Object.fromEntries(
          Object.entries(effect.delta).map(([p, d]) => [p, (d as number) * (isHot ? 1.5 : 1.0)])
        ),
      }
    })

    applyDecision(hotScaled as typeof option.effects, playerPartyId)

    const updatedSegments = applyEffects(segments, hotScaled as typeof option.effects, playerPartyId)
    const thisImpacts: SegmentImpact[] = segments
      .map(seg => {
        const after = updatedSegments.find(s => s.id === seg.id)
        if (!after) return null
        const delta = (after.affinity[playerPartyId as PartyId] ?? 0) - (seg.affinity[playerPartyId as PartyId] ?? 0)
        return Math.abs(delta) >= 0.15
          ? { label: seg.label, delta, populationPct: seg.population_pct, partyColor: playerColor }
          : null
      })
      .filter(Boolean) as SegmentImpact[]

    const merged = mergeImpacts(accumulatedImpacts, thisImpacts)
    setAccumulatedImpacts(merged)

    const nextIndex = debateIndex + 1
    if (nextIndex < debateQueue.length) {
      setDebateIndex(nextIndex)
      setActiveDebateQuestion(debateQueue[nextIndex])
    } else {
      const afterApprovalRaw = calcApprovalRaw(updatedSegments)
      setImpacts(merged)
      setApprovalDelta(afterApprovalRaw - interviewStartApproval)
      setTurnPhase('debate-result')
    }
  }

  function handleAfterDebate() {
    const event = maybePickEvent(eventsData as unknown as GameEvent[], 'campaign')
    if (event) {
      applyEvent(event, playerPartyId)
      setPendingEvent(event)
      setTurnPhase('event')
    } else {
      advanceTurn()
      setDebateQueue([])
      setActiveDebateQuestion(null)
      checkNextPhase()
    }
  }

  function handleRestComplete() {
    const event = maybePickEvent(eventsData as unknown as GameEvent[], 'campaign')
    if (event) {
      applyEvent(event, playerPartyId)
      setPendingEvent(event)
      setTurnPhase('event')
    } else {
      advanceTurn()
      checkNextPhase()
    }
  }

  function checkNextPhase() {
    // Read directly from the store — the React closure has stale turn/phase values
    // because advanceTurn() already called set() before this runs.
    const { phase: latestPhase, turn: latestTurn } = useGameStore.getState()

    if (latestPhase !== 'campaign' && latestPhase !== 'ballotage') {
      // election, game_over, etc. — useEffect watchers handle those transitions
      return
    }

    if (latestTurn === PASO_TURN) {
      setTurnPhase('paso')
    } else {
      setTurnPhase('idle')
    }
  }

  function handleAnswer(option: QuestionOption) {
    if (!selectedMedia || !activeQuestion) return

    // 1. Hot-topic multiplier: if the question topic matches a segment's hot_topics, ×2
    const hotScaled = option.effects.map(effect => {
      const seg = segments.find(s => s.id === effect.segmentId)
      const isHot = seg?.hot_topics.includes(activeQuestion.topic) ?? false
      const multiplier = isHot ? 2.0 : 1.0
      return {
        ...effect,
        delta: Object.fromEntries(
          Object.entries(effect.delta).map(([p, d]) => [p, (d as number) * multiplier])
        ),
      }
    })

    // 2. Reach scaling: how much does each segment watch this media
    const scaledEffects = hotScaled.map(effect => {
      const reach = (selectedMedia.reach_by_segment as Record<string, number>)[effect.segmentId] ?? 0.3
      return {
        ...effect,
        delta: Object.fromEntries(
          Object.entries(effect.delta).map(([p, d]) => [p, (d as number) * reach])
        ),
      }
    })

    applyDecision(scaledEffects as typeof option.effects, playerPartyId)

    // 3. Compute actual before/after affinity per segment for the impact display
    const updatedSegments = applyEffects(segments, scaledEffects as typeof option.effects, playerPartyId)
    const thisImpacts: SegmentImpact[] = segments
      .map(seg => {
        const after = updatedSegments.find(s => s.id === seg.id)
        if (!after) return null
        const delta = (after.affinity[playerPartyId as PartyId] ?? 0) - (seg.affinity[playerPartyId as PartyId] ?? 0)
        return Math.abs(delta) >= 0.15
          ? { label: seg.label, delta, populationPct: seg.population_pct, partyColor: playerColor }
          : null
      })
      .filter(Boolean) as SegmentImpact[]

    const merged = mergeImpacts(accumulatedImpacts, thisImpacts)
    setAccumulatedImpacts(merged)

    const nextIndex = questionIndex + 1
    if (nextIndex < questionQueue.length) {
      // More questions remain — advance to next
      setQuestionIndex(nextIndex)
      setActiveQuestion(questionQueue[nextIndex])
    } else {
      // Last question answered — show combined result using exact weighted delta (no rounding)
      const afterApprovalRaw = calcApprovalRaw(updatedSegments)
      setImpacts(merged)
      setApprovalDelta(afterApprovalRaw - interviewStartApproval)
      setTurnPhase('result')
    }
  }

  function resetInterviewState() {
    setSelectedMedia(null)
    setActiveQuestion(null)
    setQuestionQueue([])
    setQuestionIndex(0)
    setAccumulatedImpacts([])
  }

  function handleAfterResult() {
    const event = maybePickEvent(eventsData as unknown as GameEvent[], 'campaign')
    if (event) {
      applyEvent(event, playerPartyId)
      setPendingEvent(event)
      setTurnPhase('event')
    } else {
      advanceTurn()
      resetInterviewState()
      checkNextPhase()
    }
  }

  function handleDismissEvent() {
    setPendingEvent(null)
    advanceTurn()
    resetInterviewState()
    checkNextPhase()
  }

  // ── Election result ────────────────────────────────────────────────────────

  if (turnPhase === 'election-result' && electionResult) {
    const { playerWins, needsBallotage, playerInRunoff, voteShare, first, second } = electionResult
    const opponentId = playerInRunoff ? (first === playerPartyId ? second : first) : first
    const opponentLabel = (partiesData as Party[]).find(p => p.id === opponentId)?.shortLabel ?? opponentId
    const playerPct = (voteShare[playerPartyId] ?? 0).toFixed(1)
    const opponentPct = (voteShare[opponentId] ?? 0).toFixed(1)

    const isSecondRound = ballotageOpponent !== null

    let screen: 'outright-win' | 'ballotage-pending' | 'ballotage-won' | 'ballotage-lost' | 'eliminated'
    if (isSecondRound) {
      screen = playerWins ? 'ballotage-won' : 'ballotage-lost'
    } else if (playerWins) {
      screen = 'outright-win'
    } else if (needsBallotage && playerInRunoff) {
      screen = 'ballotage-pending'
    } else {
      screen = 'eliminated'
    }

    return (
      <div style={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column' }}>
        <GameHud
          candidateName={candidate?.name ?? ''}
          partyShort={party?.shortLabel ?? ''}
          partyColor={playerColor}
          turn={turn}
          phase="campaign"
          approval={approvalRating}
        />
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '2rem', gap: '1.5rem', textAlign: 'center', maxWidth: '520px', margin: '0 auto' }}>

          {/* Resultado primera vuelta */}
          <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '10px', padding: '1.25rem', width: '100%' }}>
            <div style={{ fontSize: '0.62rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
              🗳️ Resultado — Primera vuelta
            </div>
            {[playerPartyId, opponentId, ...Object.keys(voteShare).filter(p => p !== playerPartyId && p !== opponentId)].slice(0, 5).map(p => {
              const pParty = (partiesData as Party[]).find(pp => pp.id === p)
              const pct = voteShare[p] ?? 0
              return (
                <div key={p} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.4rem' }}>
                  <span style={{ fontSize: '0.7rem', fontWeight: 700, color: pParty?.color ?? '#888', minWidth: '3rem' }}>{pParty?.shortLabel}</span>
                  <div style={{ flex: 1, height: '6px', background: 'var(--border)', borderRadius: '999px', overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${pct}%`, background: pParty?.color ?? '#888', borderRadius: '999px' }} />
                  </div>
                  <span style={{ fontSize: '0.78rem', fontWeight: 700, color: p === playerPartyId ? playerColor : 'var(--text-muted)', minWidth: '3rem', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                    {pct.toFixed(1)}%
                  </span>
                </div>
              )
            })}
          </div>

          {screen === 'outright-win' && (
            <>
              <div style={{ fontSize: '3rem' }}>🏛️</div>
              <h1 style={{ fontSize: '2rem', fontWeight: 900, color: playerColor, lineHeight: 1.1 }}>¡Ganaste en primera vuelta!</h1>
              <p style={{ color: 'var(--text-muted)', lineHeight: 1.6 }}>
                {candidate?.name} obtuvo el <strong style={{ color: '#E8EFF8' }}>{playerPct}%</strong>. Mandato presidencial: ahora viene lo difícil.
              </p>
              <button onClick={() => { if (congress) transitionToGovernment(congress); router.push('/game/government') }}
                style={{ padding: '0.85rem 2rem', background: playerColor, color: '#fff', border: 'none', borderRadius: '6px', fontSize: '0.9rem', fontWeight: 700, cursor: 'pointer', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                Comenzar gobierno →
              </button>
            </>
          )}

          {screen === 'ballotage-pending' && (
            <>
              <div style={{ fontSize: '3rem' }}>⚔️</div>
              <h1 style={{ fontSize: '1.8rem', fontWeight: 900, color: '#F39C12', lineHeight: 1.1 }}>¡Ballotage!</h1>
              <p style={{ color: 'var(--text-muted)', lineHeight: 1.6 }}>
                Nadie superó el umbral. Vas a la segunda vuelta con <strong style={{ color: '#E8EFF8' }}>{playerPct}%</strong> contra <strong style={{ color: '#E8EFF8' }}>{opponentLabel}</strong> ({opponentPct}%). Tenés 5 semanas para convencer a los indecisos.
              </p>
              <button
                onClick={() => { enterBallotage(opponentId as PartyId); setTurnPhase('idle') }}
                style={{ padding: '0.85rem 2rem', background: '#F39C12', color: '#000', border: 'none', borderRadius: '6px', fontSize: '0.9rem', fontWeight: 700, cursor: 'pointer', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                Comenzar segunda vuelta →
              </button>
            </>
          )}

          {screen === 'ballotage-won' && (
            <>
              <div style={{ fontSize: '3rem' }}>🏆</div>
              <h1 style={{ fontSize: '1.8rem', fontWeight: 900, color: '#F39C12', lineHeight: 1.1 }}>¡Ganaste el ballotage!</h1>
              <p style={{ color: 'var(--text-muted)', lineHeight: 1.6 }}>
                En la segunda vuelta obtuviste <strong style={{ color: '#E8EFF8' }}>{playerPct}%</strong> contra <strong style={{ color: '#E8EFF8' }}>{opponentLabel}</strong> ({opponentPct}%). La Presidencia es tuya.
              </p>
              <button onClick={() => { if (congress) transitionToGovernment(congress); router.push('/game/government') }}
                style={{ padding: '0.85rem 2rem', background: playerColor, color: '#fff', border: 'none', borderRadius: '6px', fontSize: '0.9rem', fontWeight: 700, cursor: 'pointer', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                Comenzar gobierno →
              </button>
            </>
          )}

          {screen === 'ballotage-lost' && (
            <>
              <div style={{ fontSize: '3rem' }}>😔</div>
              <h1 style={{ fontSize: '1.8rem', fontWeight: 900, color: '#E74C3C', lineHeight: 1.1 }}>Ballotage perdido</h1>
              <p style={{ color: 'var(--text-muted)', lineHeight: 1.6 }}>
                Llegaste a la segunda vuelta pero <strong style={{ color: '#E8EFF8' }}>{opponentLabel}</strong> se impuso con {opponentPct}% contra tu {playerPct}%. Así es la democracia.
              </p>
              <button onClick={() => router.push('/')}
                style={{ padding: '0.85rem 2rem', background: '#E74C3C', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '0.9rem', fontWeight: 700, cursor: 'pointer', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                Intentar de nuevo
              </button>
            </>
          )}

          {screen === 'eliminated' && (
            <>
              <div style={{ fontSize: '3rem' }}>🗳️</div>
              <h1 style={{ fontSize: '2rem', fontWeight: 900, color: '#E74C3C', lineHeight: 1.1 }}>Eliminado en primera vuelta</h1>
              <p style={{ color: 'var(--text-muted)', lineHeight: 1.6 }}>
                No alcanzaste el ballotage. <strong style={{ color: '#E8EFF8' }}>{opponentLabel}</strong> pasó con <strong style={{ color: '#E8EFF8' }}>{opponentPct}%</strong>. Así es la democracia.
              </p>
              <button onClick={() => router.push('/')}
                style={{ padding: '0.85rem 2rem', background: '#E74C3C', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '0.9rem', fontWeight: 700, cursor: 'pointer', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                Intentar de nuevo
              </button>
            </>
          )}
        </div>
      </div>
    )
  }

  // ── Game-over screen ───────────────────────────────────────────────────────

  if (turnPhase === 'game-over') {
    const reasonLabel =
      gameOverReason === 'approval_collapsed' ? 'Apoyo popular derrumbado' :
      gameOverReason === 'governability_collapsed' ? 'Colapso de gobernabilidad' :
      gameOverReason === 'impeachment' ? 'Juicio político' : 'Fin del juego'
    const reasonDesc =
      gameOverReason === 'approval_collapsed'
        ? 'Perdiste demasiado apoyo ciudadano. La candidatura no tiene futuro.'
        : gameOverReason === 'governability_collapsed'
        ? 'El Congreso bloqueó todo. Sin quórum ni alianzas, el gobierno es inviable.'
        : 'La carrera política llegó a su fin.'

    return (
      <div style={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column' }}>
        <GameHud
          candidateName={candidate?.name ?? ''}
          partyShort={party?.shortLabel ?? ''}
          partyColor={playerColor}
          turn={turn}
          phase="campaign"
          approval={approvalRating}
        />
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '2rem', gap: '1.5rem', textAlign: 'center', maxWidth: '520px', margin: '0 auto' }}>
          <div style={{ fontSize: '3rem' }}>💀</div>
          <h1 style={{ fontSize: '1.8rem', fontWeight: 900, color: '#E74C3C', lineHeight: 1.1 }}>{reasonLabel}</h1>
          <p style={{ color: 'var(--text-muted)', lineHeight: 1.6 }}>{reasonDesc}</p>
          <button
            onClick={() => router.push('/')}
            style={{ padding: '0.85rem 2rem', background: '#E74C3C', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '0.9rem', fontWeight: 700, cursor: 'pointer', letterSpacing: '0.05em', textTransform: 'uppercase' }}
          >
            Intentar de nuevo
          </button>
        </div>
      </div>
    )
  }

  // ── Main layout ────────────────────────────────────────────────────────────

  return (
    <div style={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column' }}>
      <GameHud
        candidateName={candidate?.name ?? ''}
        partyShort={party?.shortLabel ?? ''}
        partyColor={playerColor}
        turn={turn}
        phase="campaign"
        approval={approvalRating}
      />

      <main style={{
        flex: 1,
        maxWidth: '680px',
        width: '100%',
        margin: '0 auto',
        padding: '1.5rem 1.25rem 3rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '1.25rem',
      }}>
        {/* Election calendar — always visible during campaign */}
        <ElectionCalendar turn={turn} />

        {/* Ballotage banner — shown during second round */}
        {phase === 'ballotage' && ballotageOpponent && (() => {
          const oppParty = (partiesData as Party[]).find(p => p.id === ballotageOpponent)
          return (
            <div style={{
              background: 'color-mix(in srgb, #F39C12 12%, var(--surface))',
              border: '1px solid color-mix(in srgb, #F39C12 40%, transparent)',
              borderRadius: '10px',
              padding: '0.9rem 1.25rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
            }}>
              <span style={{ fontSize: '1.4rem' }}>⚔️</span>
              <div>
                <div style={{ fontSize: '0.62rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#F39C12', marginBottom: '0.15rem' }}>Segunda vuelta · Ballotage</div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  Mano a mano contra <strong style={{ color: oppParty?.color ?? '#888' }}>{oppParty?.label ?? ballotageOpponent}</strong>. Quien saque más votos el 1° de diciembre gana la Presidencia.
                </div>
              </div>
            </div>
          )
        })()}

        {/* Poll chart — always visible */}
        <PollChart
          voteShare={voteShare}
          parties={partiesData as Party[]}
          playerPartyId={playerPartyId}
        />

        {/* Turn content */}
        {turnPhase === 'idle' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <div style={{ fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>
                Semana {turn} · {formatTurnDate(turn)}
              </div>
              <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: '#E8EFF8' }}>
                ¿Qué hacés esta semana?
              </h2>
            </div>

            <button
              onClick={() => setTurnPhase('select-media')}
              style={{
                background: `color-mix(in srgb, ${playerColor} 12%, var(--surface))`,
                border: `1px solid color-mix(in srgb, ${playerColor} 40%, transparent)`,
                borderRadius: '10px',
                padding: '1.25rem 1.5rem',
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'background 0.15s',
              }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = `color-mix(in srgb, ${playerColor} 20%, var(--surface))` }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = `color-mix(in srgb, ${playerColor} 12%, var(--surface))` }}
            >
              <div style={{ fontSize: '1.3rem', marginBottom: '0.4rem' }}>📺</div>
              <div style={{ fontSize: '1rem', fontWeight: 700, color: '#E8EFF8', marginBottom: '0.2rem' }}>
                Dar una entrevista
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                Elegís el medio, respondés preguntas y movés la intención de voto.
              </div>
            </button>

            {(() => {
              const debateCooldown = mediaOnCooldown['debate'] ?? 0
              return debateCooldown === 0 ? (
                <button
                  onClick={handleStartDebate}
                  style={{
                    background: 'color-mix(in srgb, #E74C3C 10%, var(--surface))',
                    border: '1px solid color-mix(in srgb, #E74C3C 35%, transparent)',
                    borderRadius: '10px',
                    padding: '1.25rem 1.5rem',
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'background 0.15s',
                  }}
                  onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'color-mix(in srgb, #E74C3C 18%, var(--surface))' }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'color-mix(in srgb, #E74C3C 10%, var(--surface))' }}
                >
                  <div style={{ fontSize: '1.3rem', marginBottom: '0.4rem' }}>🎙️</div>
                  <div style={{ fontSize: '1rem', fontWeight: 700, color: '#E8EFF8', marginBottom: '0.2rem' }}>
                    Participar en debate
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                    Cadena nacional. 5 preguntas de los partidos rivales. Mayor impacto, mayor riesgo.
                  </div>
                </button>
              ) : (
                <div style={{
                  background: 'var(--surface)',
                  border: '1px solid var(--border)',
                  borderRadius: '10px',
                  padding: '1.25rem 1.5rem',
                  opacity: 0.5,
                }}>
                  <div style={{ fontSize: '1.3rem', marginBottom: '0.4rem' }}>🎙️</div>
                  <div style={{ fontSize: '1rem', fontWeight: 700, color: '#E8EFF8', marginBottom: '0.2rem' }}>
                    Debate presidencial
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    Disponible en {debateCooldown} semana{debateCooldown !== 1 ? 's' : ''}
                  </div>
                </div>
              )
            })()}

            <button
              onClick={handleSkipInterview}
              style={{
                background: 'var(--surface)',
                border: '1px solid var(--border)',
                borderRadius: '10px',
                padding: '1.25rem 1.5rem',
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'background 0.15s',
              }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'var(--surface-hover)' }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'var(--surface)' }}
            >
              <div style={{ fontSize: '1.3rem', marginBottom: '0.4rem' }}>💤</div>
              <div style={{ fontSize: '1rem', fontWeight: 700, color: '#E8EFF8', marginBottom: '0.2rem' }}>
                Descansar
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                Sin exposición pública esta semana. Igual pueden pasar cosas.
              </div>
            </button>
          </div>
        )}

        {turnPhase === 'resting' && (
          <RestCard onComplete={handleRestComplete} />
        )}

        {turnPhase === 'paso' && (
          <PasoCard
            onContinue={() => setTurnPhase('idle')}
            voteShare={voteShare}
            parties={partiesData as Party[]}
          />
        )}

        {turnPhase === 'select-media' && (
          <MediaSelector
            mediaList={mediaData as Media[]}
            cooldowns={mediaOnCooldown}
            onSelect={handleSelectMedia}
            onSkip={handleSkipInterview}
          />
        )}

        {turnPhase === 'answer-question' && selectedMedia && activeQuestion && (
          <QuestionCard
            media={selectedMedia}
            question={activeQuestion}
            questionNumber={questionIndex + 1}
            totalQuestions={questionQueue.length}
            segments={segments as VoterSegment[]}
            onAnswer={handleAnswer}
          />
        )}

        {turnPhase === 'debate-question' && activeDebateQuestion && (
          <DebateCard
            question={activeDebateQuestion}
            questionNumber={debateIndex + 1}
            totalQuestions={debateQueue.length}
            parties={partiesData as Party[]}
            onAnswer={handleDebateAnswer}
          />
        )}

        {turnPhase === 'result' && (
          <ResultCard
            impacts={impacts}
            approvalDelta={approvalDelta}
            playerColor={playerColor}
            onNext={handleAfterResult}
          />
        )}

        {turnPhase === 'debate-result' && (
          <ResultCard
            impacts={impacts}
            approvalDelta={approvalDelta}
            playerColor={playerColor}
            title="Resultado del debate"
            onNext={handleAfterDebate}
          />
        )}

        {turnPhase === 'event' && pendingEvent && (
          <EventCard event={pendingEvent} onDismiss={handleDismissEvent} />
        )}
      </main>
    </div>
  )
}
