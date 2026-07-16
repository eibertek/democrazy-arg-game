'use client'

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts'
import type { Party } from '@/lib/types'

interface Props {
  voteShare: Record<string, number>
  parties: Party[]
  playerPartyId: string
}

export default function PollChart({ voteShare, parties, playerPartyId }: Props) {
  const data = parties
    .filter(p => p.id !== 'ninguno' && (voteShare[p.id] ?? 0) >= 1)
    .map(p => ({ name: p.shortLabel, value: voteShare[p.id] ?? 0, color: p.color, id: p.id }))
    .sort((a, b) => b.value - a.value)

  const playerShare = voteShare[playerPartyId] ?? 0
  const topRival = data.find(d => d.id !== playerPartyId)
  const playerData = data.find(d => d.id === playerPartyId)
  const playerColor = playerData?.color ?? '#888'

  const needsBallotage = playerShare < 45 && (topRival ? playerShare - topRival.value < 10 : false)

  return (
    <div style={{
      background: 'var(--surface)',
      border: '1px solid var(--border)',
      borderRadius: '10px',
      padding: '1.25rem',
    }}>
      <div style={{
        fontSize: '0.65rem',
        fontWeight: 700,
        letterSpacing: '0.12em',
        textTransform: 'uppercase',
        color: 'var(--text-muted)',
        marginBottom: '1rem',
      }}>
        Intención de voto
      </div>

      <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
        {/* Donut */}
        <div style={{ width: 100, height: 100, flexShrink: 0 }}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={28}
                outerRadius={46}
                dataKey="value"
                strokeWidth={0}
              >
                {data.map(entry => (
                  <Cell key={entry.id} fill={entry.color} opacity={entry.id === playerPartyId ? 1 : 0.55} />
                ))}
              </Pie>
              <Tooltip
                formatter={(v) => [`${Number(v).toFixed(1)}%`]}
                contentStyle={{ background: '#0E1E35', border: '1px solid #1A3050', borderRadius: '6px', fontSize: '0.75rem' }}
                itemStyle={{ color: '#E8EFF8' }}
                labelStyle={{ color: '#6B8CAE' }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Bars */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
          {data.slice(0, 5).map(entry => (
            <div key={entry.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{
                fontSize: '0.62rem',
                fontWeight: 700,
                color: entry.id === playerPartyId ? entry.color : 'var(--text-muted)',
                minWidth: '2.5rem',
                letterSpacing: '0.04em',
              }}>
                {entry.name}
              </span>
              <div style={{
                flex: 1,
                height: '5px',
                background: 'var(--border)',
                borderRadius: '999px',
                overflow: 'hidden',
              }}>
                <div style={{
                  height: '100%',
                  width: `${entry.value}%`,
                  background: entry.color,
                  opacity: entry.id === playerPartyId ? 1 : 0.55,
                  borderRadius: '999px',
                  transition: 'width 0.5s ease',
                }} />
              </div>
              <span style={{
                fontSize: '0.72rem',
                fontVariantNumeric: 'tabular-nums',
                fontWeight: entry.id === playerPartyId ? 800 : 400,
                color: entry.id === playerPartyId ? entry.color : 'var(--text-muted)',
                minWidth: '3rem',
                textAlign: 'right',
              }}>
                {entry.value.toFixed(1)}%
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Status */}
      <div style={{
        marginTop: '1rem',
        padding: '0.6rem 0.85rem',
        borderRadius: '6px',
        fontSize: '0.78rem',
        fontWeight: 600,
        background: playerShare >= 45
          ? 'color-mix(in srgb, #27AE60 15%, transparent)'
          : playerShare >= 40 && !needsBallotage
            ? 'color-mix(in srgb, #F39C12 15%, transparent)'
            : 'color-mix(in srgb, #E74C3C 15%, transparent)',
        color: playerShare >= 45 ? '#27AE60' : playerShare >= 40 && !needsBallotage ? '#F39C12' : '#E74C3C',
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem',
      }}>
        <span style={{ fontSize: '1rem' }}>
          {playerShare >= 45 ? '✓' : playerShare >= 40 && !needsBallotage ? '◎' : '⚠'}
        </span>
        <span>
          {playerShare >= 45
            ? `Ganás en primera vuelta con ${playerShare.toFixed(1)}%`
            : playerShare >= 40 && !needsBallotage
              ? `Con ${playerShare.toFixed(1)}% ganás en primera vuelta (ventaja > 10 pts)`
              : `Con ${playerShare.toFixed(1)}% vas a ballotage${topRival ? ` contra ${topRival.name}` : ''}`}
        </span>
      </div>
    </div>
  )
}
