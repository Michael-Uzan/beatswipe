import type { ArrangeContext, DykCandidate } from '../../types/arrange.types';
import type { QuizTrack } from '../../types/templates.types';
import { echoFacts } from './echoFacts';
import { cardSoundFact, cardTripFact, playlistTripFact } from './tripFacts';

// A trip that fits comes first. Everything after it is in random order, the other trip included,
// so a quiz's second distance fact varies.
export function funMaths(cardTracks: QuizTrack[], ctx: ArrangeContext): DykCandidate[] {
  const card = cardTripFact(cardTracks, ctx);
  const playlist = playlistTripFact(ctx);
  const [lead, ...spare] = ctx.rng.shuffle([...card, ...playlist]);
  const sound = cardSoundFact(cardTracks, ctx);
  const rest = ctx.rng.shuffle([...spare, ...sound, ...echoFacts(cardTracks, ctx)]);

  return lead ? [lead, ...rest] : rest;
}
