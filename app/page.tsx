import CandidateSelect from '@/components/candidate-select'
import candidatesData from '@/data/candidates.json'
import partiesData from '@/data/parties.json'
import segmentsData from '@/data/voter-segments.json'
import congressData from '@/data/congress.json'
import type { Candidate, Party, VoterSegment, CongressState } from '@/lib/types'

export default function Home() {
  const playable = (candidatesData as Candidate[]).filter(c => c.playable)

  return (
    <CandidateSelect
      candidates={playable}
      parties={partiesData as Party[]}
      segments={segmentsData as VoterSegment[]}
      congress={congressData as CongressState}
    />
  )
}
