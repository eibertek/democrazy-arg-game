export type PartyId = 'lla' | 'uxp' | 'pro' | 'ucr' | 'fi' | 'yabasta' | 'otros' | 'ninguno'

export type AffinityMap = Record<PartyId, number>

export type GamePhase = 'menu' | 'campaign' | 'election' | 'ballotage' | 'government' | 'game_over' | 'victory'

export type GameOverReason =
  | 'approval_collapsed'
  | 'governability_collapsed'
  | 'impeachment'

// ─── Data types (from JSON) ────────────────────────────────────────────────

export interface Party {
  id: PartyId
  label: string
  shortLabel: string
  color: string
  ideology: string
}

export interface Candidate {
  id: string
  name: string
  partyId: PartyId
  role: string
  portrait: string
  bio: string
  baseStats: {
    charisma: number
    politicalSkill: number
    mediaPresence: number
    corruption: number
  }
  strongTopics: string[]
  weakTopics: string[]
  playable: boolean
}

export interface VoterSegment {
  id: string
  label: string
  description: string
  population_pct: number
  affinity: AffinityMap
  hot_topics: string[]
  blind_spots: string[]
  volatility: number
}

export interface Media {
  id: string
  label: string
  logo: string
  description: string
  tone: string
  reach_by_segment: Record<string, number>
  turns_cooldown: number
}

export interface QuestionOption {
  id: string
  text: string
  effects: AffinityEffect[]
}

export interface AffinityEffect {
  segmentId: string
  delta: Partial<AffinityMap>
}

export interface Question {
  id: string
  topic: string
  text: string
  difficulty: 'easy' | 'medium' | 'hard'
  compatible_candidates: string[]
  options: QuestionOption[]
}

export interface DebateQuestion {
  id: string
  topic: string
  asker_party: PartyId
  text: string
  compatible_candidates: string[]
  options: QuestionOption[]
}

export interface CongressComposition {
  total: number
  composition: Partial<AffinityMap>
  seats_up_next_election: number
  term_years: number
  renewal_every_years: number
}

export interface CongressState {
  diputados: CongressComposition
  senado: CongressComposition & {
    seats_per_province: number
    majority_seats: number
    minority_seats: number
  }
}

export interface DecisionOption {
  id: string
  text: string
  indicatorEffects: Partial<GovernmentIndicators>
  segmentEffects: AffinityEffect[]
}

export interface Decision {
  id: string
  topic: string
  title: string
  description: string
  options: DecisionOption[]
}

// ─── Game state ────────────────────────────────────────────────────────────

export interface GovernmentIndicators {
  economy: number       // 0–100, higher is better
  security: number      // 0–100
  poverty: number       // 0–100, lower is better (inverted for display)
  employment: number    // 0–100
}

export interface GameState {
  phase: GamePhase
  turn: number
  candidateId: string | null
  segments: VoterSegment[]
  congress: CongressState | null
  indicators: GovernmentIndicators
  approvalRating: number
  initialApproval: number
  governability: number
  mediaOnCooldown: Record<string, number>
  gameOverReason: GameOverReason | null
  lastEvent: GameEvent | null
  ballotageOpponent: PartyId | null
}

export interface GameEvent {
  id: string
  title: string
  description: string
  image?: string | null
  effects: AffinityEffect[]
  indicatorEffects?: Partial<GovernmentIndicators> | null
}
