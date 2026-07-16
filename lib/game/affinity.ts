import type { AffinityMap, AffinityEffect, VoterSegment, PartyId } from '@/lib/types'

const PARTIES: PartyId[] = ['lla', 'uxp', 'pro', 'ucr', 'fi', 'yabasta', 'otros', 'ninguno']
const CORE_THRESHOLD = 80
const CORE_FLOOR = 70

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

function normalize(affinity: AffinityMap): AffinityMap {
  const total = PARTIES.reduce((sum, p) => sum + affinity[p], 0)
  if (total === 0) return affinity
  const factor = 100 / total
  return Object.fromEntries(
    PARTIES.map(p => [p, Math.round(affinity[p] * factor * 10) / 10])
  ) as AffinityMap
}

export function applyEffect(
  segment: VoterSegment,
  effect: AffinityEffect,
  candidatePartyId?: PartyId
): VoterSegment {
  const current = { ...segment.affinity }

  const dominantParty = PARTIES.reduce((a, b) => current[a] > current[b] ? a : b)
  const isCore = current[dominantParty] >= CORE_THRESHOLD

  // Phase 1: compute adjusted deltas with all modifiers
  const deltas: Partial<Record<PartyId, number>> = {}
  for (const [partyStr, rawDelta] of Object.entries(effect.delta)) {
    const party = partyStr as PartyId
    let delta = rawDelta as number

    // Blind spot: halve negative effects on candidate's own party
    if (candidatePartyId && party === candidatePartyId && delta < 0 && segment.blind_spots.includes('corrupcion_propia')) {
      delta *= 0.5
    }

    // Core floor: dominant party can't drop below CORE_FLOOR if segment is a stronghold
    if (isCore && party === dominantParty && delta < 0) {
      const wouldBe = current[dominantParty] + delta
      if (wouldBe < CORE_FLOOR) {
        delta = CORE_FLOOR - current[dominantParty]
      }
    }

    deltas[party] = delta
  }

  // Phase 2: proportional scaling — if donor parties can't give the full intended amount
  // (e.g. ninguno=1 but effect says ninguno-5), scale down all positive gains proportionally.
  // This prevents recipients from over-gaining when the pool is exhausted.
  const negEntries = Object.entries(deltas).filter(([, d]) => (d ?? 0) < 0)
  const intendedGive = negEntries.reduce((s, [, d]) => s + Math.abs(d ?? 0), 0)
  const actualGive = negEntries.reduce((s, [p, d]) => s + Math.min(Math.abs(d ?? 0), current[p as PartyId]), 0)
  const scale = intendedGive > 0 ? Math.min(1, actualGive / intendedGive) : 1

  // Phase 3: apply scaled deltas
  const updated = { ...current }
  for (const [party, delta] of Object.entries(deltas)) {
    const d = delta ?? 0
    const scaledDelta = d > 0 ? d * scale : d
    updated[party as PartyId] = clamp(current[party as PartyId] + scaledDelta, 0, 100)
  }

  return { ...segment, affinity: normalize(updated) }
}

export function applyEffects(
  segments: VoterSegment[],
  effects: AffinityEffect[],
  candidatePartyId?: PartyId
): VoterSegment[] {
  return segments.map(segment => {
    const effect = effects.find(e => e.segmentId === segment.id || e.segmentId === '*')
    if (!effect) return segment
    return applyEffect(segment, effect, candidatePartyId)
  })
}

export function calculateVoteShare(segments: VoterSegment[]): Partial<AffinityMap> {
  const totals: Partial<AffinityMap> = {}

  for (const segment of segments) {
    for (const party of PARTIES) {
      const contribution = (segment.affinity[party] / 100) * segment.population_pct
      totals[party] = (totals[party] ?? 0) + contribution
    }
  }

  // Normalize to 100 (excluding 'ninguno' for actual vote share)
  const voteTotal = PARTIES
    .filter(p => p !== 'ninguno')
    .reduce((sum, p) => sum + (totals[p] ?? 0), 0)

  const result: Partial<AffinityMap> = {}
  for (const party of PARTIES) {
    if (party === 'ninguno') continue
    result[party] = voteTotal > 0 ? Math.round(((totals[party] ?? 0) / voteTotal) * 1000) / 10 : 0
  }

  return result
}

export function calculateApproval(segments: VoterSegment[], candidatePartyId: PartyId): number {
  let weighted = 0
  let totalPct = 0

  for (const segment of segments) {
    weighted += (segment.affinity[candidatePartyId] / 100) * segment.population_pct
    totalPct += segment.population_pct
  }

  return totalPct > 0 ? Math.round((weighted / totalPct) * 100) : 0
}

// Ideological positions on a -100 (far-left) to +100 (far-right) axis.
// Used to redistribute eliminated-party votes in a ballotage.
const IDEOLOGY: Partial<Record<PartyId, number>> = {
  lla: 70, pro: 40, ucr: 20, uxp: -30, fi: -60, yabasta: -20, otros: 0, ninguno: 0,
}
const BALLOTAGE_ABSTENTION = 0.35

// When a ballotage starts, voters from eliminated parties realign toward the two finalists
// in proportion to ideological proximity, with BALLOTAGE_ABSTENTION moving to ninguno.
export function redistributeBallotageVotes(
  segments: VoterSegment[],
  finalist1: PartyId,
  finalist2: PartyId
): VoterSegment[] {
  const eliminated = PARTIES.filter(p => p !== finalist1 && p !== finalist2 && p !== 'ninguno')
  const pos1 = IDEOLOGY[finalist1] ?? 0
  const pos2 = IDEOLOGY[finalist2] ?? 0

  return segments.map(seg => {
    const a = { ...seg.affinity } as AffinityMap

    for (const party of eliminated) {
      const votes = a[party]
      if (votes <= 0) continue

      // Inverse-distance weighting: closer finalist absorbs more votes
      const posP = IDEOLOGY[party] ?? 0
      const d1 = Math.abs(posP - pos1) + 1  // +1 avoids division by zero
      const d2 = Math.abs(posP - pos2) + 1
      const w1 = 1 / d1
      const w2 = 1 / d2
      const wTotal = w1 + w2

      const toFinalists = votes * (1 - BALLOTAGE_ABSTENTION)
      a[finalist1] = (a[finalist1] ?? 0) + toFinalists * (w1 / wTotal)
      a[finalist2] = (a[finalist2] ?? 0) + toFinalists * (w2 / wTotal)
      a.ninguno   = (a.ninguno   ?? 0) + votes * BALLOTAGE_ABSTENTION
      a[party] = 0
    }

    return { ...seg, affinity: normalize(a) }
  })
}

// After any effect application during ballotage, push any leaked affinity from eliminated parties
// back into ninguno so only the two finalists (and abstentions) remain active.
export function clampToFinalists(
  segments: VoterSegment[],
  finalist1: PartyId,
  finalist2: PartyId
): VoterSegment[] {
  const eliminated = PARTIES.filter(p => p !== finalist1 && p !== finalist2 && p !== 'ninguno')
  return segments.map(seg => {
    const a = { ...seg.affinity } as AffinityMap
    let changed = false
    for (const p of eliminated) {
      if (a[p] > 0) {
        a.ninguno = (a.ninguno ?? 0) + a[p]
        a[p] = 0
        changed = true
      }
    }
    return changed ? { ...seg, affinity: normalize(a) } : seg
  })
}

// Each campaign turn, volatile segments recover a small share of undecided voters (ninguno).
// Without this, ninguno depletes permanently and "gain from undecided" mechanics become useless.
export function regenerateNinguno(segments: VoterSegment[], ratePerVolatility = 0.5): VoterSegment[] {
  return segments.map(seg => {
    const regen = seg.volatility * ratePerVolatility
    if (regen <= 0) return seg

    const newNinguno = seg.affinity.ninguno + regen
    const otherTotal = PARTIES.filter(p => p !== 'ninguno').reduce((s, p) => s + seg.affinity[p], 0)
    if (otherTotal <= 0) return seg

    // Scale down all other parties proportionally to give space back to ninguno
    const scaleFactor = (100 - newNinguno) / otherTotal
    const newAffinity = { ...seg.affinity, ninguno: newNinguno } as AffinityMap
    for (const p of PARTIES) {
      if (p !== 'ninguno') newAffinity[p] = seg.affinity[p] * scaleFactor
    }

    return { ...seg, affinity: normalize(newAffinity) }
  })
}
