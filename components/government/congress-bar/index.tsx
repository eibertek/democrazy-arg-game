'use client'

import type { CongressState, Party } from '@/lib/types'

interface Props {
  congress: CongressState
  parties: Party[]
  playerPartyId: string
}

function ChamberBar({
  label,
  total,
  composition,
  parties,
  playerPartyId,
  quorum,
}: {
  label: string
  total: number
  composition: Partial<Record<string, number>>
  parties: Party[]
  playerPartyId: string
  quorum: number
}) {
  const sorted = Object.entries(composition)
    .filter(([, seats]) => (seats ?? 0) > 0)
    .sort(([, a], [, b]) => (b ?? 0) - (a ?? 0))

  const playerSeats = composition[playerPartyId] ?? 0
  const hasQuorum = playerSeats >= quorum

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
        <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
          {label}
        </span>
        <span style={{
          fontSize: '0.68rem',
          fontWeight: 700,
          padding: '0.1rem 0.4rem',
          borderRadius: '3px',
          background: hasQuorum
            ? 'color-mix(in srgb, #27AE60 15%, transparent)'
            : 'color-mix(in srgb, #E74C3C 15%, transparent)',
          color: hasQuorum ? '#27AE60' : '#E74C3C',
        }}>
          {playerSeats}/{total} · {hasQuorum ? 'Quórum ✓' : 'Sin quórum'}
        </span>
      </div>

      {/* Segmented bar */}
      <div style={{ height: '14px', borderRadius: '4px', overflow: 'hidden', display: 'flex', marginBottom: '0.4rem' }}>
        {sorted.map(([partyId, seats]) => {
          const party = parties.find(p => p.id === partyId)
          const pct = ((seats ?? 0) / total) * 100
          return (
            <div
              key={partyId}
              title={`${party?.shortLabel ?? partyId}: ${seats} bancas`}
              style={{
                width: `${pct}%`,
                background: party?.color ?? '#888',
                opacity: partyId === playerPartyId ? 1 : 0.5,
                transition: 'width 0.4s ease',
                borderRight: '1px solid #060E1B',
              }}
            />
          )
        })}
      </div>

      {/* Legend */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
        {sorted.map(([partyId, seats]) => {
          const party = parties.find(p => p.id === partyId)
          return (
            <div key={partyId} style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              <div style={{
                width: '8px',
                height: '8px',
                borderRadius: '2px',
                background: party?.color ?? '#888',
                opacity: partyId === playerPartyId ? 1 : 0.55,
              }} />
              <span style={{
                fontSize: '0.65rem',
                color: partyId === playerPartyId ? '#E8EFF8' : 'var(--text-muted)',
                fontWeight: partyId === playerPartyId ? 700 : 400,
                fontVariantNumeric: 'tabular-nums',
              }}>
                {party?.shortLabel ?? partyId} {seats}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default function CongressBar({ congress, parties, playerPartyId }: Props) {
  const quorumDiputados = Math.ceil(congress.diputados.total / 2)
  const quorumSenado = Math.ceil(congress.senado.total / 2)

  return (
    <div style={{
      background: 'var(--surface)',
      border: '1px solid var(--border)',
      borderRadius: '10px',
      padding: '1.1rem 1.25rem',
      display: 'flex',
      flexDirection: 'column',
      gap: '1rem',
    }}>
      <div style={{
        fontSize: '0.65rem',
        fontWeight: 700,
        letterSpacing: '0.12em',
        textTransform: 'uppercase',
        color: 'var(--text-muted)',
      }}>
        Composición del Congreso
      </div>

      <ChamberBar
        label="Cámara de Diputados"
        total={congress.diputados.total}
        composition={congress.diputados.composition as Record<string, number>}
        parties={parties}
        playerPartyId={playerPartyId}
        quorum={quorumDiputados}
      />

      <div style={{ height: '1px', background: 'var(--border)' }} />

      <ChamberBar
        label="Senado"
        total={congress.senado.total}
        composition={congress.senado.composition as Record<string, number>}
        parties={parties}
        playerPartyId={playerPartyId}
        quorum={quorumSenado}
      />
    </div>
  )
}
