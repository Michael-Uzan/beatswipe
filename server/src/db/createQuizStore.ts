import { type Db, ObjectId, type WithId } from 'mongodb';

import { COLLECTION, OBJECT_ID_PATTERN } from '../consts/db.consts';
import { historyOf } from '../quiz/historyOf';
import type { NewQuiz, QuizStore, StoredQuiz } from '../types/quiz.types';

type QuizDoc = NewQuiz;

function toStored(doc: WithId<QuizDoc>): StoredQuiz {
  const { _id, ...rest } = doc;

  return { id: _id.toHexString(), ...rest };
}

export function createQuizStore(db: Db): QuizStore {
  const collection = db.collection<QuizDoc>(COLLECTION.quizzes);

  return {
    create: async (quiz) => {
      const { insertedId } = await collection.insertOne({ ...quiz });

      return { id: insertedId.toHexString(), ...quiz };
    },
    findById: async (id) => {
      if (!OBJECT_ID_PATTERN.test(id)) {
        return null;
      }
      const doc = await collection.findOne({ _id: new ObjectId(id) });

      return doc ? toStored(doc) : null;
    },
    recentHistory: async (playlistId, limit) => {
      const docs = await collection
        .find({ playlistId })
        .sort({ createdAt: -1 })
        .limit(limit)
        .project<Pick<QuizDoc, 'cards'>>({ _id: 0, 'cards.fingerprint': 1, 'cards.anchorId': 1 })
        .toArray();

      return historyOf(docs);
    },
    // The $ne filter makes check-and-push one atomic step: two requests can't both answer a card.
    recordAnswer: async (id, entry) => {
      if (!OBJECT_ID_PATTERN.test(id)) {
        return false;
      }
      const result = await collection.updateOne(
        { _id: new ObjectId(id), 'answers.cardId': { $ne: entry.cardId } },
        { $push: { answers: entry } },
      );

      return result.modifiedCount === 1;
    },
    // One update, so two requests can't both use the same try.
    recordTry: async (id, cardId, usedTries, added, final) => {
      if (!OBJECT_ID_PATTERN.test(id)) {
        return false;
      }
      const triesPath = `tries.${cardId}`;
      const filter = {
        _id: new ObjectId(id),
        [triesPath]: { $size: usedTries },
        'answers.cardId': { $ne: cardId },
      };
      const answer = final ? { answers: final } : {};
      const result = await collection.updateOne(filter, {
        $push: { [triesPath]: { $each: added }, ...answer },
      });

      return result.modifiedCount === 1;
    },
  };
}
