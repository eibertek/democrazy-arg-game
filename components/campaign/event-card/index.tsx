'use client'

import type { GameEvent } from '@/lib/types'

interface Props {
  event: GameEvent
  onDismiss: () => void
}

export default function EventCard({ event, onDismiss }: Props) {
  return (
    <div style={{
      background: 'var(--surface)',
      border: '1px solid #B8820A',
      borderLeft: '4px solid #D4A843',
      borderRadius: '10px',
      overflow: 'hidden',
      animation: 'slideIn 0.25s ease',
    }}>
      <style>{`
        @keyframes slideIn {
          from { opacity: 0; transform: translateY(8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>

      <div style={{ padding: '1.25rem 1.5rem' }}>
        <div style={{
          fontSize: '0.62rem',
          fontWeight: 700,
          letterSpacing: '0.14em',
          textTransform: 'uppercase',
          color: '#D4A843',
          marginBottom: '0.5rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.4rem',
        }}>
          <span>⚡</span> Evento inesperado
        </div>

        <h3 style={{
          fontSize: '1.15rem',
          fontWeight: 800,
          color: '#E8EFF8',
          marginBottom: '0.6rem',
          letterSpacing: '-0.01em',
          lineHeight: 1.3,
        }}>
          {event.title}
        </h3>

        <p style={{
          fontSize: '0.88rem',
          color: 'var(--text-muted)',
          lineHeight: 1.65,
          marginBottom: '1.25rem',
        }}>
          {event.description}
        </p>

        <div style={{
          fontSize: '0.72rem',
          color: '#D4A843',
          fontWeight: 600,
          marginBottom: '1rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.4rem',
        }}>
          <span>↔</span> Este evento afectó la intención de voto de varios segmentos
        </div>

        <button
          onClick={onDismiss}
          style={{
            width: '100%',
            padding: '0.7rem',
            background: '#D4A843',
            color: '#07101E',
            border: 'none',
            borderRadius: '6px',
            fontSize: '0.85rem',
            fontWeight: 700,
            letterSpacing: '0.05em',
            cursor: 'pointer',
            textTransform: 'uppercase',
            transition: 'opacity 0.15s',
          }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.opacity = '0.85' }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.opacity = '1' }}
        >
          Entendido →
        </button>
      </div>
    </div>
  )
}
