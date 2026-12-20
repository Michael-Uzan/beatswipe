import type { WikiPage, WikipediaClient } from '../../types/wikipedia.types';

// Test double: canned pages per exact query, or an Error for every call.
export class FakeWikipediaClient implements WikipediaClient {
  readonly queries: string[] = [];
  private readonly replies: Record<string, WikiPage[]>;
  private readonly failure: Error | null;

  constructor(replies: Record<string, WikiPage[]> = {}, failure: Error | null = null) {
    this.replies = replies;
    this.failure = failure;
  }

  search(query: string): Promise<WikiPage[]> {
    this.queries.push(query);
    if (this.failure) {
      return Promise.reject(this.failure);
    }

    return Promise.resolve(this.replies[query] ?? []);
  }
}
