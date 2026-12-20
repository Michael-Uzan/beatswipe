import type { z } from 'zod';

import { USER_AGENT } from '../../config/userAgent.config';
import { WIKIPEDIA } from '../../config/wikipedia.config';
import { HTTP_STATUS } from '../../consts/http.consts';
import type { JsonResponse } from '../../types/http.types';
import type { WikiPage, WikipediaClient, WikipediaClientConfig } from '../../types/wikipedia.types';
import { fetchJson } from '../http/fetchJson';
import { wikiSearchResponseSchema } from './wikipedia.schemas';
import { WikipediaError } from './WikipediaError';

const SEARCH_FAILED = 'wikipedia search failed';

// One call: search results with their intro extract, url and disambiguation flag.
function searchUrl(query: string): string {
  const params = new URLSearchParams({
    action: 'query',
    generator: 'search',
    gsrsearch: query,
    gsrlimit: String(WIKIPEDIA.searchLimit),
    prop: 'extracts|info|pageprops',
    exintro: '1',
    explaintext: '1',
    inprop: 'url',
    ppprop: 'disambiguation',
    redirects: '1',
    format: 'json',
    formatversion: '2',
  });

  return `${WIKIPEDIA.apiUrl}?${params.toString()}`;
}

export function toWikiPages(body: z.infer<typeof wikiSearchResponseSchema>): WikiPage[] {
  const pages = (body.query?.pages ?? []).map((page) => ({
    index: page.index,
    title: page.title,
    url: page.fullurl,
    extract: page.extract,
    isDisambiguation: page.pageprops?.disambiguation !== undefined,
  }));

  return pages.sort((a, b) => a.index - b.index);
}

// Rate-limited replies come as 200 with a plain-text body, which fetchJson reads as null.
function isRateLimitReply(reply: JsonResponse): boolean {
  return reply.status === HTTP_STATUS.ok && reply.body === null;
}

export function createWikipediaClient(config: WikipediaClientConfig): WikipediaClient {
  const options = {
    headers: { 'user-agent': USER_AGENT },
    retryDelaysMs: WIKIPEDIA.retryDelaysMs,
    retryWhen: isRateLimitReply,
  };

  async function search(query: string): Promise<WikiPage[]> {
    let response;
    try {
      const url = searchUrl(query);
      response = await config.throttle(() => fetchJson(url, config.http, 'Wikipedia', options));
    } catch (error) {
      throw new WikipediaError(SEARCH_FAILED, { cause: error });
    }
    const parsed = wikiSearchResponseSchema.safeParse(response.body);
    if (response.status !== HTTP_STATUS.ok || !parsed.success) {
      throw new WikipediaError(SEARCH_FAILED);
    }

    return toWikiPages(parsed.data);
  }

  return { search };
}
