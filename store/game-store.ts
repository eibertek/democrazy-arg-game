'use client'

import { create } from 'zustand'
import type { GameState, GamePhase, VoterSegment, CongressState, GameEvent, GameOverReason, GovernmentIndicators, Candidate } from '@/lib/types'
import { applyEffects, calculateApproval, regenerateNinguno, redistributeBallotageVotes, clampToFinalists } from '@/lib/game/affinity'
import { calculateGovernatbility } from '@/lib/game/electoral'
import type { AffinityEffect, PartyId } from '@/lib/types'
import candidatesData from '@/data/candidates.json'

const CAMPAIGN_TURNS = 17   // first election fires at turn 17 (October)
const BALLOTAGE_END   = 22  // ballotage campaign ends at turn 22 (December)
const GOVERNMENT_TURNS = 48
const GOVERNABILITY_GAME_OVER_THRESHOLD = 10

interface GameActions {
  startGame: (candidateId: string, segments: VoterSegment[], congress: CongressState) => void
  applyDecision: (effects: AffinityEffect[], candidatePartyId: PartyId) => void
  applyEvent: (event: GameEvent, candidatePartyId: PartyId) => void
  advanceTurn: () => void
  enterBallotage: (opponent: PartyId) => void
  transitionToGovernment: (congress: CongressState) => void
  updateIndicators: (delta: Partial<GovernmentIndicators>) => void
  triggerGameOver: (reason: GameOverReason) => void
  resetGame: () => void
  setCooldown: (mediaId: string, turns: number) => void
  tickCooldowns: () => void
}

type GameStore = GameState & GameActions

const INITIAL_INDICATORS: GovernmentIndicators = {
  economy: 40,
  security: 45,
  poverty: 60,
  employment: 55,
}

const INITIAL_STATE: GameState = {
  phase: 'menu',
  turn: 0,
  candidateId: null,
  segments: [],
  congress: null,
  indicators: INITIAL_INDICATORS,
  approvalRating: 0,
  initialApproval: 0,
  governability: 0,
  mediaOnCooldown: {},
  gameOverReason: null,
  lastEvent: null,
  ballotageOpponent: null,
}

export const useGameStore = create<GameStore>((set, get) => ({
  ...INITIAL_STATE,

  startGame: (candidateId, segments, congress) => {
    const candidate = (candidatesData as Candidate[]).find(c => c.id === candidateId)
    const partyId = (candidate?.partyId ?? 'lla') as PartyId
    const initialApproval = calculateApproval(segments, partyId)
    set({
      phase: 'campaign',
      turn: 1,
      candidateId,
      segments,
      congress,
      indicators: INITIAL_INDICATORS,
      approvalRating: initialApproval,
      initialApproval,
      governability: 50,
      mediaOnCooldown: {},
      gameOverReason: null,
      lastEvent: null,
    })
  },

  applyDecision: (effects, candidatePartyId) => {
    const { segments, phase, ballotageOpponent, candidateId } = get()
    let updated = applyEffects(segments, effects, candidatePartyId)
    if (phase === 'ballotage' && ballotageOpponent) {
      const c = (candidatesData as Candidate[]).find(x => x.id === candidateId)
      updated = clampToFinalists(updated, (c?.partyId ?? 'lla') as PartyId, ballotageOpponent)
    }
    const approval = calculateApproval(updated, candidatePartyId)
    set({ segments: updated, approvalRating: approval })
  },

  applyEvent: (event, candidatePartyId) => {
    const { segments, indicators, phase, ballotageOpponent, candidateId } = get()
    let updated = applyEffects(segments, event.effects, candidatePartyId)
    if (phase === 'ballotage' && ballotageOpponent) {
      const c = (candidatesData as Candidate[]).find(x => x.id === candidateId)
      updated = clampToFinalists(updated, (c?.partyId ?? 'lla') as PartyId, ballotageOpponent)
    }
    const approval = calculateApproval(updated, candidatePartyId)

    const updatedIndicators = event.indicatorEffects
      ? {
          economy: Math.max(0, Math.min(100, indicators.economy + (event.indicatorEffects.economy ?? 0))),
          security: Math.max(0, Math.min(100, indicators.security + (event.indicatorEffects.security ?? 0))),
          poverty: Math.max(0, Math.min(100, indicators.poverty + (event.indicatorEffects.poverty ?? 0))),
          employment: Math.max(0, Math.min(100, indicators.employment + (event.indicatorEffects.employment ?? 0))),
        }
      : indicators

    set({ segments: updated, approvalRating: approval, indicators: updatedIndicators, lastEvent: event })
  },

  advanceTurn: () => {
    const { turn, phase, approvalRating, initialApproval, governability, congress, candidateId } = get()

    // Dynamic threshold: 40% of initial approval, minimum 3.
    // Scales naturally for fringe parties (FI ~8%) and mainstream (LLA ~29%).
    const approvalFloor = Math.max(3, initialApproval * 0.4)
    if (phase === 'campaign' && approvalRating <= approvalFloor) {
      set({ phase: 'game_over', gameOverReason: 'approval_collapsed' })
      return
    }

    if (phase === 'government' && governability <= GOVERNABILITY_GAME_OVER_THRESHOLD) {
      set({ phase: 'game_over', gameOverReason: 'governability_collapsed' })
      return
    }

    if (phase === 'campaign' && turn >= CAMPAIGN_TURNS) {
      set({ phase: 'election', turn: turn + 1 })
      return
    }

    if (phase === 'ballotage' && turn >= BALLOTAGE_END) {
      set({ phase: 'election', turn: turn + 1 })
      return
    }

    if (phase === 'government' && turn >= GOVERNMENT_TURNS) {
      set({ phase: 'victory' })
      return
    }

    const regenerated = (phase === 'campaign' || phase === 'ballotage')
      ? regenerateNinguno(get().segments)
      : get().segments
    get().tickCooldowns()
    set({ turn: turn + 1, lastEvent: null, segments: regenerated })
  },

  enterBallotage: (opponent) => {
    const { segments, candidateId } = get()
    const candidate = (candidatesData as Candidate[]).find(c => c.id === candidateId)
    const playerParty = (candidate?.partyId ?? 'lla') as PartyId
    const redistributed = redistributeBallotageVotes(segments, playerParty, opponent)
    set({ phase: 'ballotage', ballotageOpponent: opponent, segments: redistributed })
  },

  transitionToGovernment: (congress) => {
    const { candidateId } = get()
    if (!candidateId) return
    const c = (candidatesData as Candidate[]).find(x => x.id === candidateId)
    const candidateParty = (c?.partyId ?? 'lla') as PartyId
    const gov = calculateGovernatbility(congress, get().approvalRating, candidateParty)
    set({ phase: 'government', turn: 1, congress, governability: gov })
  },

  updateIndicators: (delta) => {
    const { indicators, congress, candidateId } = get()
    const updated: GovernmentIndicators = {
      economy: Math.max(0, Math.min(100, indicators.economy + (delta.economy ?? 0))),
      security: Math.max(0, Math.min(100, indicators.security + (delta.security ?? 0))),
      poverty: Math.max(0, Math.min(100, indicators.poverty + (delta.poverty ?? 0))),
      employment: Math.max(0, Math.min(100, indicators.employment + (delta.employment ?? 0))),
    }

    if (congress && candidateId) {
      const c = (candidatesData as Candidate[]).find(x => x.id === candidateId)
      const candidateParty = (c?.partyId ?? 'lla') as PartyId
      const gov = calculateGovernatbility(congress, get().approvalRating, candidateParty)
      set({ indicators: updated, governability: gov })
    } else {
      set({ indicators: updated })
    }
  },

  triggerGameOver: (reason) => {
    set({ phase: 'game_over', gameOverReason: reason })
  },

  resetGame: () => {
    set(INITIAL_STATE)
  },

  setCooldown: (mediaId, turns) => {
    const { mediaOnCooldown } = get()
    set({ mediaOnCooldown: { ...mediaOnCooldown, [mediaId]: turns } })
  },

  tickCooldowns: () => {
    const { mediaOnCooldown } = get()
    const updated: Record<string, number> = {}
    for (const [id, turns] of Object.entries(mediaOnCooldown)) {
      if (turns > 1) updated[id] = turns - 1
    }
    set({ mediaOnCooldown: updated })
  },
}))
