import type { AffinityMap, CongressState, PartyId } from '@/lib/types'

const PARTIES: PartyId[] = ['lla', 'uxp', 'pro', 'ucr', 'fi', 'yabasta', 'otros']

// Presidential election: Argentina requires >45% OR >40% with 10+ point lead
export function determinePresidentialWinner(
  voteShare: Partial<AffinityMap>
): { winner: PartyId | null; needsBallotage: boolean; first: PartyId; second: PartyId } {
  const sorted = PARTIES
    .map(p => ({ party: p, pct: voteShare[p] ?? 0 }))
    .sort((a, b) => b.pct - a.pct)

  const first = sorted[0]
  const second = sorted[1]

  const clearWin = first.pct >= 45
  const advantageWin = first.pct >= 40 && (first.pct - second.pct) >= 10

  if (clearWin || advantageWin) {
    return { winner: first.party, needsBallotage: false, first: first.party, second: second.party }
  }

  return { winner: null, needsBallotage: true, first: first.party, second: second.party }
}

// D'Hondt for Diputados (simplified: treat as single national district for MVP)
export function applyDHondt(
  seats: number,
  votes: Partial<AffinityMap>,
  threshold = 0.03
): Partial<AffinityMap> {
  const totalVotes = PARTIES.reduce((sum, p) => sum + (votes[p] ?? 0), 0)
  const eligible = PARTIES.filter(p => (votes[p] ?? 0) / totalVotes >= threshold)

  // Build quotients: votes[party] / 1, 2, 3, ... seats
  type Quotient = { party: PartyId; quotient: number }
  const quotients: Quotient[] = []

  for (const party of eligible) {
    for (let d = 1; d <= seats; d++) {
      quotients.push({ party, quotient: (votes[party] ?? 0) / d })
    }
  }

  quotients.sort((a, b) => b.quotient - a.quotient)

  const result: Partial<AffinityMap> = {}
  for (const { party } of quotients.slice(0, seats)) {
    result[party] = (result[party] ?? 0) + 1
  }

  return result
}

// Senate: 2 to majority, 1 to first minority — across 8 renewing provinces
// Simplified: treat as 8 uniform districts
export function applySenatorialSystem(
  votes: Partial<AffinityMap>,
  renewingProvinces = 8
): Partial<AffinityMap> {
  const sorted = PARTIES
    .map(p => ({ party: p, pct: votes[p] ?? 0 }))
    .sort((a, b) => b.pct - a.pct)

  const result: Partial<AffinityMap> = {}

  for (let i = 0; i < renewingProvinces; i++) {
    const majority = sorted[0].party
    const minority = sorted[1].party
    result[majority] = (result[majority] ?? 0) + 2
    result[minority] = (result[minority] ?? 0) + 1
  }

  return result
}

// Update congress after elections
export function updateCongressAfterElection(
  current: CongressState,
  voteShare: Partial<AffinityMap>,
  isMidterm: boolean
): CongressState {
  const seatsUp = current.diputados.seats_up_next_election
  const newDiputados = applyDHondt(seatsUp, voteShare)
  const newSenado = applySenatorialSystem(voteShare)

  // Subtract outgoing seats proportionally and add new ones
  const updatedDiputadosComp = { ...current.diputados.composition } as Record<PartyId, number>
  const remainingSeats = current.diputados.total - seatsUp

  // Scale remaining seats proportionally
  const remainingTotal = Object.values(updatedDiputadosComp).reduce((a, b) => (a as number) + (b as number), 0) as number
  for (const party of PARTIES) {
    const remaining = Math.round(((updatedDiputadosComp[party] ?? 0) / remainingTotal) * remainingSeats)
    updatedDiputadosComp[party] = remaining + (newDiputados[party] ?? 0)
  }

  const updatedSenadoComp = { ...current.senado.composition } as Record<PartyId, number>
  const senadoSeatsUp = current.senado.seats_up_next_election
  const senadoRemaining = current.senado.total - senadoSeatsUp
  const senadoTotal = Object.values(updatedSenadoComp).reduce((a, b) => (a as number) + (b as number), 0) as number

  for (const party of PARTIES) {
    const remaining = Math.round(((updatedSenadoComp[party] ?? 0) / senadoTotal) * senadoRemaining)
    updatedSenadoComp[party] = remaining + (newSenado[party] ?? 0)
  }

  return {
    diputados: { ...current.diputados, composition: updatedDiputadosComp as Partial<AffinityMap> },
    senado: { ...current.senado, composition: updatedSenadoComp as Partial<AffinityMap> },
  }
}

export function calculateGovernatbility(
  congress: CongressState,
  approval: number,
  playerPartyId: PartyId
): number {
  const diputadosOwn = congress.diputados.composition[playerPartyId] ?? 0
  const senadoOwn = congress.senado.composition[playerPartyId] ?? 0

  const diputadosPct = diputadosOwn / congress.diputados.total
  const senadoPct = senadoOwn / congress.senado.total

  // Quorum in Diputados is 129/257, in Senado 37/72
  const diputadosScore = Math.min(diputadosPct / 0.5, 1) * 40
  const senadoScore = Math.min(senadoPct / 0.5, 1) * 30
  const approvalScore = (approval / 100) * 30

  return Math.round(diputadosScore + senadoScore + approvalScore)
}
