'use client'

import type { Media, Question, QuestionOption, DebateQuestion, Party, VoterSegment } from '@/lib/types'

// ─── Media Selector ───────────────────────────────────────────────────────────

interface MediaSelectorProps {
  mediaList: Media[]
  cooldowns: Record<string, number>
  onSelect: (media: Media) => void
  onSkip: () => void
}

const TONE_LABELS: Record<string, string> = {
  adversarial_for_right: 'Hostil para derecha',
  adversarial_for_left: 'Hostil para izquierda',
  neutral: 'Neutral',
  neutral_left: 'Levemente progresista',
  neutral_right: 'Levemente conservador',
  variable: 'Variable / informal',
}

export function MediaSelector({ mediaList, cooldowns, onSelect, onSkip }: MediaSelectorProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div>
        <div style={{ fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.4rem' }}>
          Paso 1 de 2
        </div>
        <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: '#E8EFF8', letterSpacing: '-0.01em' }}>
          ¿Qué medio elegís esta semana?
        </h2>
        <p style={{ fontSize: '0.83rem', color: 'var(--text-muted)', marginTop: '0.3rem', lineHeight: 1.55 }}>
          El medio define quién te escucha. Las preguntas dependen del contexto.
        </p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
        {mediaList.map(media => {
          const cooldown = cooldowns[media.id] ?? 0
          const isAvailable = cooldown === 0

          return (
            <button
              key={media.id}
              onClick={() => isAvailable && onSelect(media)}
              disabled={!isAvailable}
              style={{
                background: isAvailable ? 'var(--surface)' : 'color-mix(in srgb, var(--surface) 60%, transparent)',
                border: '1px solid var(--border)',
                borderRadius: '8px',
                padding: '0.9rem 1.1rem',
                cursor: isAvailable ? 'pointer' : 'not-allowed',
                textAlign: 'left',
                opacity: isAvailable ? 1 : 0.5,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '0.75rem',
                transition: 'background 0.15s, border-color 0.15s',
              }}
              onMouseEnter={e => { if (isAvailable) (e.currentTarget as HTMLElement).style.background = 'var(--surface-hover)' }}
              onMouseLeave={e => { if (isAvailable) (e.currentTarget as HTMLElement).style.background = 'var(--surface)' }}
            >
              <div>
                <div style={{ fontSize: '0.92rem', fontWeight: 700, color: '#E8EFF8', marginBottom: '0.2rem' }}>
                  {media.label}
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  {media.description}
                </div>
                <div style={{ fontSize: '0.65rem', color: '#6B8CAE', marginTop: '0.25rem', fontStyle: 'italic' }}>
                  Tono: {TONE_LABELS[media.tone] ?? media.tone}
                </div>
              </div>
              <div style={{ flexShrink: 0, textAlign: 'right' }}>
                {isAvailable ? (
                  <span style={{ fontSize: '1rem', color: 'var(--text-muted)' }}>→</span>
                ) : (
                  <span style={{ fontSize: '0.7rem', color: '#E74C3C', fontWeight: 700 }}>
                    -{cooldown} semanas
                  </span>
                )}
              </div>
            </button>
          )
        })}
      </div>

      <button
        onClick={onSkip}
        style={{
          background: 'transparent',
          border: '1px solid var(--border)',
          borderRadius: '8px',
          padding: '0.7rem',
          color: 'var(--text-muted)',
          fontSize: '0.82rem',
          fontWeight: 600,
          cursor: 'pointer',
          textAlign: 'center',
          letterSpacing: '0.04em',
          transition: 'border-color 0.15s, color 0.15s',
        }}
        onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.borderColor = '#6B8CAE'; el.style.color = '#E8EFF8' }}
        onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.borderColor = 'var(--border)'; el.style.color = 'var(--text-muted)' }}
      >
        💤 Descansar esta semana (sin entrevista)
      </button>
    </div>
  )
}

// ─── Question Card ────────────────────────────────────────────────────────────

interface QuestionCardProps {
  media: Media
  question: Question
  questionNumber: number
  totalQuestions: number
  segments: VoterSegment[]
  onAnswer: (option: QuestionOption) => void
}

const DIFF_COLOR: Record<string, string> = { easy: '#27AE60', medium: '#F39C12', hard: '#E74C3C' }
const DIFF_LABEL: Record<string, string> = { easy: 'Fácil', medium: 'Media', hard: 'Difícil' }

export function QuestionCard({ media, question, questionNumber, totalQuestions, onAnswer }: QuestionCardProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div>
        <div style={{ fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
          {media.label} · Pregunta {questionNumber} de {totalQuestions}
        </div>
        {/* Question progress dots */}
        <div style={{ display: 'flex', gap: '5px', marginBottom: '0.75rem' }}>
          {Array.from({ length: totalQuestions }).map((_, i) => (
            <div key={i} style={{
              height: '3px',
              flex: 1,
              borderRadius: '999px',
              background: i < questionNumber ? '#74ACDF' : 'var(--border)',
              transition: 'background 0.3s ease',
            }} />
          ))}
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: '0.75rem' }}>
          <span style={{
            fontSize: '0.62rem',
            fontWeight: 700,
            padding: '0.15rem 0.45rem',
            borderRadius: '3px',
            background: `color-mix(in srgb, ${DIFF_COLOR[question.difficulty]} 18%, transparent)`,
            color: DIFF_COLOR[question.difficulty],
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
          }}>
            {DIFF_LABEL[question.difficulty]}
          </span>
          <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'capitalize' }}>
            Tema: {question.topic.replace(/_/g, ' ')}
          </span>
        </div>
        <h2 style={{
          fontSize: '1.1rem',
          fontWeight: 800,
          color: '#E8EFF8',
          lineHeight: 1.4,
          letterSpacing: '-0.01em',
        }}>
          "{question.text}"
        </h2>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
        {question.options.map((option, i) => (
          <button
            key={option.id}
            onClick={() => onAnswer(option)}
            style={{
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: '8px',
              padding: '1rem 1.1rem',
              cursor: 'pointer',
              textAlign: 'left',
              display: 'flex',
              gap: '0.75rem',
              alignItems: 'flex-start',
              transition: 'background 0.15s, border-color 0.15s',
            }}
            onMouseEnter={e => {
              const el = e.currentTarget as HTMLElement
              el.style.background = 'var(--surface-hover)'
              el.style.borderColor = '#6B8CAE'
            }}
            onMouseLeave={e => {
              const el = e.currentTarget as HTMLElement
              el.style.background = 'var(--surface)'
              el.style.borderColor = 'var(--border)'
            }}
          >
            <span style={{
              minWidth: '1.5rem',
              height: '1.5rem',
              borderRadius: '50%',
              background: 'var(--border)',
              color: '#E8EFF8',
              fontSize: '0.7rem',
              fontWeight: 800,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              marginTop: '0.05rem',
            }}>
              {String.fromCharCode(65 + i)}
            </span>
            <span style={{ fontSize: '0.88rem', color: '#E8EFF8', lineHeight: 1.55 }}>
              {option.text}
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}

// ─── Debate Card ─────────────────────────────────────────────────────────────

interface DebateCardProps {
  question: DebateQuestion
  questionNumber: number
  totalQuestions: number
  parties: Party[]
  onAnswer: (option: QuestionOption) => void
}

export function DebateCard({ question, questionNumber, totalQuestions, parties, onAnswer }: DebateCardProps) {
  const askerParty = parties.find(p => p.id === question.asker_party)
  const askerColor = askerParty?.color ?? '#888'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div>
        <div style={{ fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
          Debate presidencial · Pregunta {questionNumber} de {totalQuestions}
        </div>
        {/* Progress dots */}
        <div style={{ display: 'flex', gap: '5px', marginBottom: '0.85rem' }}>
          {Array.from({ length: totalQuestions }).map((_, i) => (
            <div key={i} style={{
              height: '3px',
              flex: 1,
              borderRadius: '999px',
              background: i < questionNumber ? askerColor : 'var(--border)',
              transition: 'background 0.3s ease',
            }} />
          ))}
        </div>

        {/* Asker party badge */}
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.4rem',
          background: `color-mix(in srgb, ${askerColor} 15%, var(--surface))`,
          border: `1px solid color-mix(in srgb, ${askerColor} 40%, transparent)`,
          borderRadius: '6px',
          padding: '0.35rem 0.75rem',
          marginBottom: '0.75rem',
        }}>
          <span style={{ fontSize: '0.9rem' }}>🎤</span>
          <span style={{ fontSize: '0.72rem', fontWeight: 700, color: askerColor, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            {askerParty?.label ?? question.asker_party}
          </span>
          <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>te pregunta:</span>
        </div>

        <h2 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#E8EFF8', lineHeight: 1.45, letterSpacing: '-0.01em' }}>
          {question.text.replace(/^[^:]+:\s*'?/, '').replace(/'?$/, '')}
        </h2>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
        {question.options.map((option, i) => (
          <button
            key={option.id}
            onClick={() => onAnswer(option)}
            style={{
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: '8px',
              padding: '1rem 1.1rem',
              cursor: 'pointer',
              textAlign: 'left',
              display: 'flex',
              gap: '0.75rem',
              alignItems: 'flex-start',
              transition: 'background 0.15s, border-color 0.15s',
            }}
            onMouseEnter={e => {
              const el = e.currentTarget as HTMLElement
              el.style.background = 'var(--surface-hover)'
              el.style.borderColor = askerColor
            }}
            onMouseLeave={e => {
              const el = e.currentTarget as HTMLElement
              el.style.background = 'var(--surface)'
              el.style.borderColor = 'var(--border)'
            }}
          >
            <span style={{
              minWidth: '1.5rem',
              height: '1.5rem',
              borderRadius: '50%',
              background: 'var(--border)',
              color: '#E8EFF8',
              fontSize: '0.7rem',
              fontWeight: 800,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              marginTop: '0.05rem',
            }}>
              {String.fromCharCode(65 + i)}
            </span>
            <span style={{ fontSize: '0.88rem', color: '#E8EFF8', lineHeight: 1.55 }}>
              {option.text}
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}

// ─── Result Card ──────────────────────────────────────────────────────────────

interface SegmentImpact {
  label: string
  delta: number
  populationPct: number
  partyColor: string
}

interface ResultCardProps {
  impacts: SegmentImpact[]
  approvalDelta: number
  playerColor: string
  title?: string
  onNext: () => void
}

export function ResultCard({ impacts, approvalDelta, playerColor, title, onNext }: ResultCardProps) {
  // Sort by absolute population-weighted contribution so most impactful rows come first
  const sorted = [...impacts]
    .sort((a, b) => Math.abs(b.delta * b.populationPct) - Math.abs(a.delta * a.populationPct))
    .slice(0, 6)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div>
        <div style={{ fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.4rem' }}>
          {title ?? 'Resultado de la entrevista'}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.25rem' }}>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#E8EFF8' }}>
            Impacto en aprobación
          </h2>
          <div style={{
            padding: '0.2rem 0.6rem',
            borderRadius: '4px',
            fontSize: '0.82rem',
            fontWeight: 800,
            background: approvalDelta >= 0
              ? 'color-mix(in srgb, #27AE60 18%, transparent)'
              : 'color-mix(in srgb, #E74C3C 18%, transparent)',
            color: approvalDelta >= 0 ? '#27AE60' : '#E74C3C',
            fontVariantNumeric: 'tabular-nums',
          }}>
            {approvalDelta >= 0 ? '+' : ''}{approvalDelta.toFixed(2)} pts
          </div>
        </div>
        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>
          El cambio real en aprobación pondera cada segmento por su tamaño poblacional.
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        {sorted.length === 0 ? (
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
            Esta respuesta no movió el tablero significativamente.
          </p>
        ) : sorted.map((impact, i) => {
          // Weighted contribution: this is what actually adds to approval
          const contribution = impact.delta * impact.populationPct / 100
          return (
            <div key={i} style={{
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: '7px',
              padding: '0.6rem 1rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '0.75rem',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0 }}>
                <span style={{ fontSize: '0.83rem', color: '#E8EFF8', flexShrink: 1 }}>{impact.label}</span>
                <span style={{
                  fontSize: '0.58rem',
                  fontWeight: 700,
                  color: 'var(--text-muted)',
                  background: 'var(--border)',
                  padding: '0.1rem 0.35rem',
                  borderRadius: '3px',
                  flexShrink: 0,
                  letterSpacing: '0.04em',
                }}>
                  {impact.populationPct}%
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexShrink: 0 }}>
                <span style={{
                  fontSize: '0.72rem',
                  color: 'var(--text-muted)',
                  fontVariantNumeric: 'tabular-nums',
                }}>
                  {impact.delta > 0 ? '+' : ''}{impact.delta.toFixed(1)} afinidad
                </span>
                <span style={{
                  fontSize: '0.85rem',
                  fontWeight: 800,
                  fontVariantNumeric: 'tabular-nums',
                  color: contribution > 0 ? '#27AE60' : '#E74C3C',
                  minWidth: '3.5rem',
                  textAlign: 'right',
                }}>
                  {contribution > 0 ? '+' : ''}{contribution.toFixed(2)}
                </span>
              </div>
            </div>
          )
        })}
      </div>

      <button
        onClick={onNext}
        style={{
          width: '100%',
          padding: '0.75rem',
          background: playerColor,
          color: '#fff',
          border: 'none',
          borderRadius: '6px',
          fontSize: '0.85rem',
          fontWeight: 700,
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
          cursor: 'pointer',
          marginTop: '0.5rem',
          transition: 'opacity 0.15s',
        }}
        onMouseEnter={e => { (e.currentTarget as HTMLElement).style.opacity = '0.85' }}
        onMouseLeave={e => { (e.currentTarget as HTMLElement).style.opacity = '1' }}
      >
        Siguiente semana →
      </button>
    </div>
  )
}
