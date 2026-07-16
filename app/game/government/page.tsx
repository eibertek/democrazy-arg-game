'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useGameStore } from '@/store/game-store'
import { calculateApproval } from '@/lib/game/affinity'
import { applyEffects } from '@/lib/game/affinity'
import { pickDecision, maybePickEvent } from '@/lib/game/engine'
import { calculateGovernatbility, updateCongressAfterElection } from '@/lib/game/electoral'
import { calculateVoteShare } from '@/lib/game/affinity'

import GameHud from '@/components/shared/game-hud'
import IndicatorPanel from '@/components/government/indicator-panel'
import CongressBar from '@/components/government/congress-bar'
import DecisionCard from '@/components/government/decision-card'
import EventCard from '@/components/campaign/event-card'

import candidatesData from '@/data/candidates.json'
import partiesData from '@/data/parties.json'
import decisionsData from '@/data/decisions.json'
import eventsData from '@/data/events.json'

import type { Decision, DecisionOption, GameEvent, Party, PartyId, CongressState } from '@/lib/types'
import type { Candidate } from '@/lib/types'

const GOVERNMENT_TURNS = 48
const MIDTERM_TURN = 24
const GOV_GAME_OVER_THRESHOLD = 10

type TurnPhase = 'dashboard' | 'decision' | 'result' | 'event' | 'midterm' | 'end'

interface IndicatorDelta { economy: number; security: number; poverty: number; employment: number }

export default function GovernmentPage() {
  const router = useRouter()
  const {
    candidateId, turn, phase, segments, congress, indicators,
    approvalRating, governability,
  } = useGameStore()

  const applyDecision = useGameStore(s => s.applyDecision)
  const applyEvent    = useGameStore(s => s.applyEvent)
  const updateIndicators = useGameStore(s => s.updateIndicators)
  const advanceTurn   = useGameStore(s => s.advanceTurn)
  const transitionToGovernment = useGameStore(s => s.transitionToGovernment)
  const triggerGameOver = useGameStore(s => s.triggerGameOver)

  const [turnPhase, setTurnPhase]           = useState<TurnPhase>('dashboard')
  const [activeDecision, setActiveDecision] = useState<Decision | null>(null)
  const [pendingEvent, setPendingEvent]     = useState<GameEvent | null>(null)
  const [lastDelta, setLastDelta]           = useState<IndicatorDelta | null>(null)
  const [approvalDelta, setApprovalDelta]   = useState(0)
  const [midtermDone, setMidtermDone]       = useState(false)
  const resolvedDecisionsRef = useRef<string[]>([])

  // Redirect if no game
  useEffect(() => {
    if (phase === 'menu' || !candidateId) router.replace('/')
  }, [phase, candidateId, router])

  // Initialize government phase if coming from election
  useEffect(() => {
    if (phase === 'election' && congress) {
      transitionToGovernment(congress)
    }
  }, [])

  // Check governability game over
  useEffect(() => {
    if (phase === 'government' && governability <= GOV_GAME_OVER_THRESHOLD) {
      triggerGameOver('governability_collapsed')
      router.replace('/')
    }
  }, [governability])

  // Check victory
  useEffect(() => {
    if (phase === 'victory') setTurnPhase('end')
  }, [phase])

  if (!candidateId) return null

  const candidate = (candidatesData as Candidate[]).find(c => c.id === candidateId)
  const party     = (partiesData as Party[]).find(p => p.id === candidate?.partyId)
  const playerColor    = party?.color ?? '#888'
  const playerPartyId  = (candidate?.partyId ?? 'lla') as PartyId

  // ── Year / month labels ──────────────────────────────────────────────────
  const year  = Math.ceil(turn / 12)
  const month = ((turn - 1) % 12) + 1
  const MONTHS = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic']
  const monthLabel = `${MONTHS[month - 1]} Año ${year}`

  // ── Handlers ─────────────────────────────────────────────────────────────

  function handleStartDecision() {
    const decision = pickDecision(decisionsData as Decision[], resolvedDecisionsRef.current)
    resolvedDecisionsRef.current = [...resolvedDecisionsRef.current, decision.id]
    setActiveDecision(decision)
    setTurnPhase('decision')
  }

  function handleChooseOption(option: DecisionOption) {
    const beforeApproval = calculateApproval(segments, playerPartyId)

    // Apply segment effects
    applyDecision(option.segmentEffects, playerPartyId)

    // Apply indicator effects
    const delta = option.indicatorEffects as IndicatorDelta
    updateIndicators(delta)
    setLastDelta(delta)

    const updatedSegs = applyEffects(segments, option.segmentEffects, playerPartyId)
    setApprovalDelta(calculateApproval(updatedSegs, playerPartyId) - beforeApproval)

    setTurnPhase('result')
  }

  function handleAfterResult() {
    const event = maybePickEvent(eventsData as unknown as GameEvent[], 'government')
    if (event) {
      applyEvent(event, playerPartyId)
      setPendingEvent(event)
      setTurnPhase('event')
    } else {
      doAdvanceTurn()
    }
  }

  function handleDismissEvent() {
    setPendingEvent(null)
    doAdvanceTurn()
  }

  function doAdvanceTurn() {
    // Check midterm elections at month 24
    if (turn === MIDTERM_TURN && !midtermDone && congress) {
      const voteShare = calculateVoteShare(segments) as Parameters<typeof updateCongressAfterElection>[1]
      const updatedCongress = updateCongressAfterElection(congress, voteShare, true)
      transitionToGovernment(updatedCongress)
      setMidtermDone(true)
      setTurnPhase('midterm')
      return
    }

    advanceTurn()
    setLastDelta(null)
    setActiveDecision(null)
    setTurnPhase('dashboard')
  }

  // ── Victory screen ────────────────────────────────────────────────────────
  if (turnPhase === 'end') {
    return (
      <div style={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '2rem', gap: '1.5rem', textAlign: 'center' }}>
        <div style={{ fontSize: '4rem' }}>🏆</div>
        <h1 style={{ fontSize: '2.2rem', fontWeight: 900, color: playerColor, lineHeight: 1.1 }}>
          ¡Completaste el mandato!
        </h1>
        <p style={{ color: 'var(--text-muted)', maxWidth: '42ch', lineHeight: 1.65 }}>
          {candidate?.name} gobernó durante cuatro años. La historia juzgará tu gestión.
        </p>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', justifyContent: 'center' }}>
          {[
            { label: 'Aprobación final', value: `${approvalRating}%` },
            { label: 'Gobernabilidad', value: `${governability}%` },
          ].map(s => (
            <div key={s.label} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '8px', padding: '0.75rem 1.25rem', textAlign: 'center' }}>
              <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: 700 }}>{s.label}</div>
              <div style={{ fontSize: '1.4rem', fontWeight: 900, color: playerColor }}>{s.value}</div>
            </div>
          ))}
        </div>
        <button
          onClick={() => router.push('/')}
          style={{ padding: '0.85rem 2rem', background: playerColor, color: '#fff', border: 'none', borderRadius: '6px', fontSize: '0.9rem', fontWeight: 700, cursor: 'pointer', letterSpacing: '0.05em', textTransform: 'uppercase' }}
        >
          Jugar de nuevo
        </button>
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
        phase="government"
        approval={approvalRating}
      />

      {/* Governability bar below HUD */}
      <div style={{ background: '#060E1B', padding: '0.4rem 1.25rem', display: 'flex', alignItems: 'center', gap: '0.75rem', borderBottom: '1px solid var(--border)' }}>
        <span style={{ fontSize: '0.62rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
          Gobernabilidad
        </span>
        <div style={{ flex: 1, height: '5px', background: 'var(--border)', borderRadius: '999px', overflow: 'hidden' }}>
          <div style={{
            height: '100%',
            width: `${governability}%`,
            background: governability > 50 ? '#27AE60' : governability > 25 ? '#F39C12' : '#E74C3C',
            borderRadius: '999px',
            transition: 'width 0.4s ease',
          }} />
        </div>
        <span style={{ fontSize: '0.82rem', fontWeight: 800, color: governability > 50 ? '#27AE60' : governability > 25 ? '#F39C12' : '#E74C3C', minWidth: '2.5rem', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
          {governability}%
        </span>
      </div>

      <main style={{
        flex: 1,
        maxWidth: '680px',
        width: '100%',
        margin: '0 auto',
        padding: '1.25rem 1.25rem 3rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '1rem',
      }}>

        {/* Always visible panels */}
        {indicators && <IndicatorPanel indicators={indicators} />}
        {congress && (
          <CongressBar
            congress={congress as CongressState}
            parties={partiesData as Party[]}
            playerPartyId={playerPartyId}
          />
        )}

        {/* Turn content */}
        {turnPhase === 'dashboard' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div>
              <div style={{ fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>
                {monthLabel}
              </div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#E8EFF8' }}>
                ¿Qué decidís este mes?
              </h2>
            </div>
            <button
              onClick={handleStartDecision}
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
              <div style={{ fontSize: '1.3rem', marginBottom: '0.35rem' }}>📋</div>
              <div style={{ fontSize: '1rem', fontWeight: 700, color: '#E8EFF8', marginBottom: '0.2rem' }}>
                Ver la agenda de gobierno
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                Tomás una decisión de política pública que afecta los indicadores y la opinión ciudadana.
              </div>
            </button>
          </div>
        )}

        {turnPhase === 'decision' && activeDecision && (
          <DecisionCard
            decision={activeDecision}
            playerColor={playerColor}
            onChoose={handleChooseOption}
          />
        )}

        {turnPhase === 'result' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div>
              <div style={{ fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>
                Resultado de la decisión
              </div>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#E8EFF8' }}>
                Impacto en los indicadores
              </h2>
            </div>
            <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '10px', padding: '1rem 1.25rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {lastDelta && Object.entries(lastDelta).filter(([, v]) => v !== 0).map(([key, val]) => {
                const isPoverty = key === 'poverty'
                const isPositive = isPoverty ? (val as number) < 0 : (val as number) > 0
                const color = isPositive ? '#27AE60' : '#E74C3C'
                const labels: Record<string, string> = { economy: 'Economía', security: 'Seguridad', poverty: 'Pobreza', employment: 'Empleo' }
                return (
                  <div key={key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.85rem', color: '#E8EFF8' }}>{labels[key] ?? key}</span>
                    <span style={{ fontSize: '0.85rem', fontWeight: 800, color, fontVariantNumeric: 'tabular-nums' }}>
                      {(val as number) > 0 ? '+' : ''}{val as number}
                    </span>
                  </div>
                )
              })}
              <div style={{ borderTop: '1px solid var(--border)', paddingTop: '0.5rem', display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '0.85rem', color: '#E8EFF8' }}>Aprobación ciudadana</span>
                <span style={{ fontSize: '0.85rem', fontWeight: 800, color: approvalDelta >= 0 ? '#27AE60' : '#E74C3C', fontVariantNumeric: 'tabular-nums' }}>
                  {approvalDelta >= 0 ? '+' : ''}{approvalDelta.toFixed(1)}%
                </span>
              </div>
            </div>
            <button
              onClick={handleAfterResult}
              style={{ width: '100%', padding: '0.75rem', background: playerColor, color: '#fff', border: 'none', borderRadius: '6px', fontSize: '0.85rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', cursor: 'pointer', transition: 'opacity 0.15s' }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.opacity = '0.85' }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.opacity = '1' }}
            >
              Siguiente mes →
            </button>
          </div>
        )}

        {turnPhase === 'event' && pendingEvent && (
          <EventCard event={pendingEvent} onDismiss={handleDismissEvent} />
        )}

        {turnPhase === 'midterm' && (
          <div style={{ background: 'var(--surface)', border: '1px solid #D4A843', borderLeft: '4px solid #D4A843', borderRadius: '10px', padding: '1.25rem 1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#D4A843' }}>
              🗳️ Elecciones de medio término
            </div>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#E8EFF8', lineHeight: 1.3 }}>
              Se renovaron {congress?.diputados.seats_up_next_election} diputados y {congress?.senado.seats_up_next_election} senadores
            </h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
              La composición del Congreso cambió según la intención de voto actual. Tu gobernabilidad fue recalculada.
            </p>
            <button
              onClick={() => { advanceTurn(); setTurnPhase('dashboard') }}
              style={{ padding: '0.7rem', background: '#D4A843', color: '#07101E', border: 'none', borderRadius: '6px', fontSize: '0.85rem', fontWeight: 700, cursor: 'pointer', textTransform: 'uppercase', letterSpacing: '0.05em' }}
            >
              Continuar →
            </button>
          </div>
        )}
      </main>
    </div>
  )
}
