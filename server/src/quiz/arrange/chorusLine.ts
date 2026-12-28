import { CHORUS_JOINER, DYK_TIER } from '../../consts/arrange.consts';
import { FACT_KEY } from '../../consts/templates.consts';
import type { DykCandidate } from '../../types/arrange.types';
import type { QuizTrack, Rng } from '../../types/templates.types';
import { ARRANGE_WORDING } from './arrange.wording.consts';
import { factsOnTracks, makeCandidate, phrase } from './arrange.utils';

// The stored chorus (max 2 lines, 25 words), labelled with its song.
export function chorusLines(cardTracks: QuizTrack[], rng: Rng): DykCandidate[] {
  return cardTracks.flatMap((track) => {
    if (!track.chorus || track.chorus.length === 0) {
      return [];
    }
    const lines = track.chorus.join(CHORUS_JOINER);
    const text = phrase(ARRANGE_WORDING.chorus, { label: track.label, lines }, rng);

    const touches = factsOnTracks([track.number], [FACT_KEY.chorus]);

    return [makeCandidate(DYK_TIER.chorus, text, touches, { seenKey: `chorus:${track.number}` })];
  });
}
