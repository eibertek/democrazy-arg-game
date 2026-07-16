'use client'

const CAMPAIGN_TURNS = 22

interface Props {
  candidateName: string
  partyShort: string
  partyColor: string
  turn: number
  phase: 'campaign' | 'government'
  approval: number
}

export default function GameHud({ candidateName, partyShort, partyColor, turn, phase, approval }: Props) {
  const maxTurns = CAMPAIGN_TURNS
  const turnPct = Math.round((turn / maxTurns) * 100)
  const approvalColor = approval > 50 ? '#27AE60' : approval > 30 ? '#F39C12' : '#E74C3C'
  const phaseLabel = phase === 'campaign' ? 'Campaña' : 'Gobierno'
  const turnLabel = phase === 'campaign' ? `Semana ${turn} / ${maxTurns}` : `Mes ${turn}`

  return (
    <header style={{
      background: '#060E1B',
      borderBottom: `2px solid ${partyColor}`,
      padding: '0.65rem 1.25rem',
      display: 'grid',
      gridTemplateColumns: '1fr auto 1fr',
      alignItems: 'center',
      gap: '1rem',
      position: 'sticky',
      top: 0,
      zIndex: 50,
    }}>
      {/* Left: candidate */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', minWidth: 0 }}>
        <div style={{
          background: `color-mix(in srgb, ${partyColor} 20%, transparent)`,
          color: partyColor,
          fontSize: '0.6rem',
          fontWeight: 800,
          letterSpacing: '0.1em',
          padding: '0.15rem 0.45rem',
          borderRadius: '3px',
          flexShrink: 0,
        }}>
          {partyShort}
        </div>
        <span style={{
          fontSize: '0.82rem',
          fontWeight: 700,
          color: '#E8EFF8',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}>
          {candidateName.split(' ')[0]}
        </span>
      </div>

      {/* Center: turn progress */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.3rem' }}>
        <div style={{
          fontSize: '0.62rem',
          fontWeight: 700,
          letterSpacing: '0.12em',
          textTransform: 'uppercase',
          color: partyColor,
        }}>
          {phaseLabel} · {turnLabel}
        </div>
        <div style={{
          width: '140px',
          height: '4px',
          background: 'var(--border)',
          borderRadius: '999px',
          overflow: 'hidden',
        }}>
          <div style={{
            height: '100%',
            width: `${turnPct}%`,
            background: partyColor,
            borderRadius: '999px',
            transition: 'width 0.4s ease',
          }} />
        </div>
      </div>

      {/* Right: approval */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.3rem' }}>
        <div style={{ fontSize: '0.62rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
          Aprobación
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <div style={{
            width: '80px',
            height: '4px',
            background: 'var(--border)',
            borderRadius: '999px',
            overflow: 'hidden',
          }}>
            <div style={{
              height: '100%',
              width: `${approval}%`,
              background: approvalColor,
              borderRadius: '999px',
              transition: 'width 0.4s ease',
            }} />
          </div>
          <span style={{
            fontSize: '0.82rem',
            fontWeight: 800,
            color: approvalColor,
            fontVariantNumeric: 'tabular-nums',
            minWidth: '2.5rem',
            textAlign: 'right',
          }}>
            {approval}%
          </span>
        </div>
      </div>
    </header>
  )
}
