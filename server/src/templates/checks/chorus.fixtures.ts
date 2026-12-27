import type { QuizTrack } from '../../types/templates.types';
import { quizTrack } from './checks.fixtures';

// Invented lyrics only: the repo is public and real lyrics are copyrighted.
export const INVENTED_CHORUSES: Record<string, string[]> = {
  sunday: ['Paper boats on a Sunday river', "Don't you let the water win"],
  loveLove: ['Love, love, my love is a lantern', 'Love will carry me home'],
  loveOnce: ['Hold the lantern high tonight', 'Love is the only map'],
  redDoor: ['Knocking on the red door', 'Waiting with my hands in the rain'],
  tenWords: ['One two three four five', 'six seven eight nine ten'],
  tinyWords: ['Go go go', 'go go go go'],
  manyWords: [
    'Silver trains are humming through the valley',
    'carrying letters nobody will ever answer',
  ],
  thunderRoad: ['Thunder rolling down the motorway', 'Thunder never asks for directions'],
  thunderSea: ['Thunder over the harbour', 'Fishermen singing back at the storm'],
  gardenWall: ['Climbing over the garden wall', 'Picking apples for the moon'],
};

export function chorusTrack(number: number, name: keyof typeof INVENTED_CHORUSES): QuizTrack {
  return quizTrack(number, { chorus: INVENTED_CHORUSES[name] ?? null });
}
