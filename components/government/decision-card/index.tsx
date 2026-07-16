'use client'

import type { Decision, DecisionOption } from '@/lib/types'

interface Props {
  decision: Decision
  playerColor: string
  onChoose: (option: DecisionOption) => void
}

const TOPIC_LABEL: Record<string, string> = {
  economia: 'Economía',
  seguridad: 'Seguridad',
  empleo: 'Empleo',
  educacion: 'Educación',
  social: 'Política social',
  internacional: 'Relaciones internacionales',
}

const INDICATOR_LABELS: Record<string, string> = {
  economy: 'Economía',
  security: 'Seguridad',
  poverty: 'Pobreza',
  employment: 'Empleo',
}

function IndicatorPreview({ effects }: { effects: Record<string, number> }) {
  const entries = Object.entries(effects).filter(([, v]) => v !== 0)
  if (entries.length === 0) return null

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem', marginTop: '0.5rem' }}>
      {entries.map(([key, val]) => {
        const isPoverty = key === 'poverty'
        const isPositive = isPoverty ? val < 0 : val > 0
        const color = isPositive ? '#27AE60' : '#E74C3C'
        const sign = val > 0 ? '+' : ''
        return (
          <span key={key} style={{
            fontSize: '0.63rem',
            fontWeight: 700,
            padding: '0.15rem 0.4rem',
            borderRadius: '3px',
            background: `color-mix(in srgb, ${color} 15%, transparent)`,
            color,
            letterSpacing: '0.04em',
          }}>
            {INDICATOR_LABELS[key] ?? key} {sign}{val}
          </span>
        )
      })}
    </div>
  )
}

export default function DecisionCard({ decision, playerColor, onChoose }: Props) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: '0.5rem' }}>
          <span style={{
            fontSize: '0.62rem',
            fontWeight: 700,
            padding: '0.15rem 0.45rem',
            borderRadius: '3px',
            background: `color-mix(in srgb, ${playerColor} 18%, transparent)`,
            color: playerColor,
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
          }}>
            {TOPIC_LABEL[decision.topic] ?? decision.topic}
          </span>
          <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', letterSpacing: '0.06em', textTransform: 'uppercase', fontWeight: 600 }}>
            Decisión de gobierno
          </span>
        </div>
        <h2 style={{
          fontSize: '1.2rem',
          fontWeight: 800,
          color: '#E8EFF8',
          lineHeight: 1.3,
          letterSpacing: '-0.01em',
          marginBottom: '0.5rem',
        }}>
          {decision.title}
        </h2>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
          {decision.description}
        </p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
        {decision.options.map((option, i) => (
          <button
            key={option.id}
            onClick={() => onChoose(option)}
            style={{
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: '8px',
              padding: '1rem 1.1rem',
              cursor: 'pointer',
              textAlign: 'left',
              transition: 'background 0.15s, border-color 0.15s',
            }}
            onMouseEnter={e => {
              const el = e.currentTarget as HTMLElement
              el.style.background = 'var(--surface-hover)'
              el.style.borderColor = playerColor
            }}
            onMouseLeave={e => {
              const el = e.currentTarget as HTMLElement
              el.style.background = 'var(--surface)'
              el.style.borderColor = 'var(--border)'
            }}
          >
            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
              <span style={{
                minWidth: '1.5rem',
                height: '1.5rem',
                borderRadius: '50%',
                background: `color-mix(in srgb, ${playerColor} 20%, var(--border))`,
                color: playerColor,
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
              <div style={{ flex: 1 }}>
                <span style={{ fontSize: '0.88rem', color: '#E8EFF8', lineHeight: 1.55 }}>
                  {option.text}
                </span>
                <IndicatorPreview effects={option.indicatorEffects as Record<string, number>} />
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}
