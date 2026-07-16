'use client'

import { useRouter } from 'next/navigation'
import { useGameStore } from '@/store/game-store'
import type { Candidate, Party, VoterSegment, CongressState } from '@/lib/types'

interface Props {
  candidates: Candidate[]
  parties: Party[]
  segments: VoterSegment[]
  congress: CongressState
}

const STAT_LABELS: Record<string, string> = {
  charisma: 'Carisma',
  politicalSkill: 'Habilidad política',
  mediaPresence: 'Presencia mediática',
}

function StatBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex justify-between items-center">
        <span style={{ color: 'var(--text-muted)', fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>
          {label}
        </span>
        <span style={{ color: 'var(--text-muted)', fontSize: '0.72rem', fontVariantNumeric: 'tabular-nums' }}>
          {value}
        </span>
      </div>
      <div style={{ background: 'var(--border)', borderRadius: '999px', height: '5px', overflow: 'hidden' }}>
        <div
          style={{
            width: `${value}%`,
            height: '100%',
            background: color,
            borderRadius: '999px',
            transition: 'width 0.6s ease',
          }}
        />
      </div>
    </div>
  )
}

function Avatar({ name, color }: { name: string; color: string }) {
  const initials = name
    .split(' ')
    .filter(w => w.length > 2)
    .slice(0, 2)
    .map(w => w[0])
    .join('')

  return (
    <div
      style={{
        width: 72,
        height: 72,
        borderRadius: '50%',
        background: `color-mix(in srgb, ${color} 20%, var(--surface))`,
        border: `2px solid ${color}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: '1.5rem',
        fontWeight: 900,
        color,
        letterSpacing: '-0.02em',
        flexShrink: 0,
      }}
    >
      {initials}
    </div>
  )
}

export default function CandidateSelect({ candidates, parties, segments, congress }: Props) {
  const router = useRouter()
  const startGame = useGameStore(s => s.startGame)
  const transitionToGovernment = useGameStore(s => s.transitionToGovernment)

  function getParty(partyId: string) {
    return parties.find(p => p.id === partyId)
  }

  function handleSelect(candidateId: string) {
    startGame(candidateId, segments, congress)
    router.push('/game/campaign')
  }

  function handleGovernment(candidateId: string) {
    startGame(candidateId, segments, congress)
    transitionToGovernment(congress)
    router.push('/game/government')
  }

  return (
    <div style={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <header style={{ padding: '2rem 1.5rem 0', textAlign: 'center' }}>
        <div style={{
          display: 'inline-block',
          fontSize: '0.65rem',
          fontWeight: 700,
          letterSpacing: '0.2em',
          textTransform: 'uppercase',
          color: 'var(--text-muted)',
          marginBottom: '0.75rem',
        }}>
          Simulador político · Argentina
        </div>
        <h1 style={{
          fontSize: 'clamp(3rem, 10vw, 5.5rem)',
          fontWeight: 900,
          lineHeight: 1,
          letterSpacing: '-0.03em',
          color: 'var(--foreground)',
        }}>
          <span style={{ color: '#74ACDF' }}>Dem</span><span style={{ color: '#fff' }}>ocr</span><span style={{ color: '#74ACDF' }}>azy</span>
        </h1>
        <p style={{
          marginTop: '0.75rem',
          color: 'var(--text-muted)',
          fontSize: '0.95rem',
          maxWidth: '42ch',
          margin: '0.75rem auto 0',
          lineHeight: 1.6,
        }}>
          Elegí un candidato. Luchá por el poder. Intentá no caer.
        </p>

        <div style={{
          display: 'flex',
          justifyContent: 'center',
          gap: '1.5rem',
          marginTop: '1.5rem',
          paddingBottom: '0.5rem',
          borderBottom: '1px solid var(--border)',
        }}>
          {[
            { label: 'Fase 1', desc: 'Campaña' },
            { label: 'Fase 2', desc: 'Gobierno' },
            { label: 'MVP', desc: '3 candidatos' },
          ].map(item => (
            <div key={item.label} style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '0.62rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                {item.label}
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--foreground)', fontWeight: 600 }}>
                {item.desc}
              </div>
            </div>
          ))}
        </div>
      </header>

      {/* Candidate cards */}
      <main style={{
        flex: 1,
        padding: '2rem 1.5rem',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
        gap: '1.25rem',
        maxWidth: '1100px',
        width: '100%',
        margin: '0 auto',
        alignContent: 'start',
      }}>
        {candidates.map(candidate => {
          const party = getParty(candidate.partyId)
          const color = party?.color ?? '#888'

          return (
            <article
              key={candidate.id}
              style={{
                background: 'var(--surface)',
                border: '1px solid var(--border)',
                borderTop: `3px solid ${color}`,
                borderRadius: '10px',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                transition: 'transform 0.15s ease, box-shadow 0.15s ease',
              }}
              onMouseEnter={e => {
                const el = e.currentTarget as HTMLElement
                el.style.transform = 'translateY(-3px)'
                el.style.boxShadow = `0 12px 32px color-mix(in srgb, ${color} 20%, transparent)`
              }}
              onMouseLeave={e => {
                const el = e.currentTarget as HTMLElement
                el.style.transform = 'translateY(0)'
                el.style.boxShadow = 'none'
              }}
            >
              {/* Card header */}
              <div style={{ padding: '1.5rem 1.5rem 1rem', display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                <Avatar name={candidate.name} color={color} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    background: `color-mix(in srgb, ${color} 18%, transparent)`,
                    color,
                    fontSize: '0.62rem',
                    fontWeight: 700,
                    letterSpacing: '0.1em',
                    textTransform: 'uppercase',
                    padding: '0.2rem 0.55rem',
                    borderRadius: '3px',
                    marginBottom: '0.4rem',
                  }}>
                    {party?.shortLabel}
                  </div>
                  <h2 style={{
                    fontSize: '1.2rem',
                    fontWeight: 800,
                    lineHeight: 1.2,
                    color: 'var(--foreground)',
                    letterSpacing: '-0.01em',
                  }}>
                    {candidate.name}
                  </h2>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.1rem' }}>
                    {party?.label}
                  </div>
                </div>
              </div>

              {/* Bio */}
              <div style={{ padding: '0 1.5rem 1rem', borderBottom: '1px solid var(--border)' }}>
                <p style={{ fontSize: '0.83rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
                  {candidate.bio}
                </p>
              </div>

              {/* Stats */}
              <div style={{ padding: '1rem 1.5rem', display: 'flex', flexDirection: 'column', gap: '0.65rem', borderBottom: '1px solid var(--border)' }}>
                {Object.entries(candidate.baseStats)
                  .filter(([key]) => key !== 'corruption')
                  .map(([key, value]) => (
                    <StatBar key={key} label={STAT_LABELS[key] ?? key} value={value} color={color} />
                  ))}
              </div>

              {/* Topics */}
              <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                  {candidate.strongTopics.map(topic => (
                    <span key={topic} style={{
                      fontSize: '0.65rem',
                      fontWeight: 700,
                      padding: '0.2rem 0.5rem',
                      borderRadius: '3px',
                      letterSpacing: '0.05em',
                      background: 'color-mix(in srgb, #27AE60 15%, transparent)',
                      color: '#27AE60',
                    }}>
                      ✓ {topic.replace(/_/g, ' ')}
                    </span>
                  ))}
                  {candidate.weakTopics.map(topic => (
                    <span key={topic} style={{
                      fontSize: '0.65rem',
                      fontWeight: 700,
                      padding: '0.2rem 0.5rem',
                      borderRadius: '3px',
                      letterSpacing: '0.05em',
                      background: 'color-mix(in srgb, #E74C3C 15%, transparent)',
                      color: '#E74C3C',
                    }}>
                      ✗ {topic.replace(/_/g, ' ')}
                    </span>
                  ))}
                </div>
              </div>

              {/* CTA */}
              <div style={{ padding: '1.25rem 1.5rem', marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <button
                  onClick={() => handleSelect(candidate.id)}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    background: color,
                    color: '#fff',
                    border: 'none',
                    borderRadius: '6px',
                    fontSize: '0.85rem',
                    fontWeight: 700,
                    letterSpacing: '0.06em',
                    textTransform: 'uppercase',
                    cursor: 'pointer',
                    transition: 'opacity 0.15s ease, transform 0.1s ease',
                  }}
                  onMouseEnter={e => { (e.currentTarget as HTMLElement).style.opacity = '0.85' }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.opacity = '1' }}
                  onMouseDown={e => { (e.currentTarget as HTMLElement).style.transform = 'scale(0.98)' }}
                  onMouseUp={e => { (e.currentTarget as HTMLElement).style.transform = 'scale(1)' }}
                >
                  Elegir a {candidate.name.split(' ')[0]}
                </button>
                <button
                  onClick={() => handleGovernment(candidate.id)}
                  style={{
                    width: '100%',
                    padding: '0.6rem',
                    background: 'transparent',
                    color: 'var(--text-muted)',
                    border: '1px solid var(--border)',
                    borderRadius: '6px',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    letterSpacing: '0.04em',
                    cursor: 'pointer',
                    transition: 'border-color 0.15s ease, color 0.15s ease',
                  }}
                  onMouseEnter={e => {
                    const el = e.currentTarget as HTMLElement
                    el.style.borderColor = color
                    el.style.color = color
                  }}
                  onMouseLeave={e => {
                    const el = e.currentTarget as HTMLElement
                    el.style.borderColor = 'var(--border)'
                    el.style.color = 'var(--text-muted)'
                  }}
                >
                  Saltar campaña → Ir al gobierno
                </button>
              </div>
            </article>
          )
        })}
      </main>

      <footer style={{
        textAlign: 'center',
        padding: '1rem',
        fontSize: '0.7rem',
        color: 'var(--text-muted)',
        borderTop: '1px solid var(--border)',
        letterSpacing: '0.05em',
      }}>
        DemoCrazy — Simulador político argentino · MVP v0.1
      </footer>
    </div>
  )
}
