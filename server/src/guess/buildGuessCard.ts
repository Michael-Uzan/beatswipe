import { CARD_FORMAT, CARD_ORIGIN, REVEAL_NOTE, TOPIC } from '@beatswipe/shared';
import type { Impact, QuizCard } from '@beatswipe/shared';

import { GUESS } from '../config/guess.config';
import { SOURCE_STATUS } from '../consts/enrich.consts';
import { GUESS_CARD, GUESS_TEXT } from '../consts/guess.consts';
import { DIFFICULTY } from '../consts/templates.consts';
import { fingerprintOf } from '../templates/fingerprint';
import { fillSlots } from '../templates/render/fillSlots';
import type {
  GuessAnswer,
  GuessCardInput,
  ImpactInput,
  PreparedGuess,
  SongFacts,
} from '../types/guess.types';
import type { TrackRecord } from '../types/store.types';
import type { DidYouKnow, QuizTrack, StoredCard } from '../types/templates.types';
import { blanksOf } from './blanks.utils';
import { acceptedTitles, displayTitle } from './guessTitle.utils';
import { impactOf } from './impact';

// A cover's article is about the original song.
function impactArticle(track: QuizTrack, record: TrackRecord): ImpactInput['wiki'] {
  const page = record.enrichment?.wikipedia;
  if (track.isCover === true || page?.status !== SOURCE_STATUS.found) {
    return null;
  }
  const { extract, url } = page.data;

  return { extract, url };
}

function storyOf(track: QuizTrack, impact: Impact | null): DidYouKnow | null {
  const wiki = track.isCover === true ? null : track.wiki;
  const text = wiki?.facts.find((fact) => fact !== impact?.text);

  if (!wiki || text === undefined) {
    return null;
  }

  return { text, sourceUrl: wiki.url, kind: REVEAL_NOTE.fact };
}

function guessAnswer(track: QuizTrack, allTracks: QuizTrack[]): GuessAnswer {
  const { isrc } = track;
  const title = displayTitle(track.title);
  const accepted = acceptedTitles(track.title);
  const otherTitles = allTracks
    .filter((other) => other.isrc !== isrc)
    .flatMap((other) => acceptedTitles(other.title))
    .filter((other) => !accepted.includes(other));

  return { format: CARD_FORMAT.guess, isrc, title, accepted, otherTitles };
}

// Sent before the player answers: nothing here may name the song.
function guessCard(title: string): QuizCard {
  const blanks = blanksOf(title, false);

  return {
    id: GUESS_CARD.placeholderId,
    format: CARD_FORMAT.guess,
    text: GUESS_CARD.prompt,
    options: null,
    trackNumbers: [],
    topics: [TOPIC.stories],
    origin: CARD_ORIGIN.template,
    anchorWorld: null,
    guess: { triesLeft: GUESS.tries, blanks, clip: 1 },
  };
}

// What the quiz history remembers a guessed song by.
export function guessFingerprintOf(isrc: string): string {
  return fingerprintOf({ checkId: GUESS_CARD.checkId, trackIsrcs: [isrc], anchorId: null });
}

export function buildGuessCard(input: GuessCardInput): PreparedGuess {
  const { track, record, song, viewCount, allTracks } = input;
  const answer = guessAnswer(track, allTracks);
  const { title } = answer;
  const { artist, year, chorus } = track;
  const { album, imageUrl, coverCount } = song;
  const impact = impactOf({ wiki: impactArticle(track, record), coverCount, viewCount });
  const facts: SongFacts = { title, artist, year, album, imageUrl, chorus, impact };
  const reveal: StoredCard['reveal'] = {
    correctAnswer: title,
    correctOptionIds: null,
    explanation: fillSlots(GUESS_TEXT.explanation, { title, artist }),
    didYouKnow: storyOf(track, impact),
    song: facts,
  };
  const fingerprint = guessFingerprintOf(track.isrc);
  const stored: StoredCard = {
    card: guessCard(title),
    answer,
    reveal,
    fingerprint,
    anchorId: null,
    difficulty: DIFFICULTY.near,
  };

  return { track, stored };
}
