'use client'

import type { GovernmentIndicators } from '@/lib/types'

interface Props {
  indicators: GovernmentIndicators
}

const INDICATOR_CONFIG = [
  {
    key: 'economy' as const,
    label: 'Economía',
    icon: '📈',
    higherIsBetter: true,
    goodThreshold: 60,
    badThreshold: 35,
  },
  {
    key: 'security' as const,
    label: 'Seguridad',
    icon: '🛡️',
    higherIsBetter: true,
    goodThreshold: 60,
    badThreshold: 35,
  },
  {
    key: 'poverty' as const,
    label: 'Pobreza',
    icon: '📉',
    higherIsBetter: false,
    goodThreshold: 35,
    badThreshold: 60,
  },
  {
    key: 'employment' as const,
    label: 'Empleo',
    icon: '👷',
    higherIsBetter: true,
    goodThreshold: 60,
    badThreshold: 35,
  },
]

function getColor(value: number, higherIsBetter: boolean, good: number, bad: number): string {
  const isGood = higherIsBetter ? value >= good : value <= good
  const isBad = higherIsBetter ? value <= bad : value >= bad
  if (isGood) return '#27AE60'
  if (isBad) return '#E74C3C'
  return '#F39C12'
}

export default function IndicatorPanel({ indicators }: Props) {
  return (
    <div style={{
      background: 'var(--surface)',
      border: '1px solid var(--border)',
      borderRadius: '10px',
      padding: '1.1rem 1.25rem',
    }}>
      <div style={{
        fontSize: '0.65rem',
        fontWeight: 700,
        letterSpacing: '0.12em',
        textTransform: 'uppercase',
        color: 'var(--text-muted)',
        marginBottom: '0.9rem',
      }}>
        Indicadores de gestión
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: '0.75rem',
      }}>
        {INDICATOR_CONFIG.map(cfg => {
          const value = indicators[cfg.key]
          const displayValue = cfg.higherIsBetter ? value : 100 - value
          const barWidth = value
          const color = getColor(value, cfg.higherIsBetter, cfg.goodThreshold, cfg.badThreshold)

          return (
            <div key={cfg.key} style={{
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: '7px',
              padding: '0.7rem 0.85rem',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <span style={{ fontSize: '0.85rem' }}>{cfg.icon}</span>
                  <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                    {cfg.label}
                  </span>
                </div>
                <span style={{ fontSize: '0.85rem', fontWeight: 800, color, fontVariantNumeric: 'tabular-nums' }}>
                  {displayValue}
                </span>
              </div>
              <div style={{ height: '5px', background: 'var(--border)', borderRadius: '999px', overflow: 'hidden' }}>
                <div style={{
                  height: '100%',
                  width: `${barWidth}%`,
                  background: color,
                  borderRadius: '999px',
                  transition: 'width 0.5s ease, background 0.3s ease',
                }} />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
