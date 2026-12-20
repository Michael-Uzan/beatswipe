import { describe, expect, it } from 'vitest';

import { FakeKeyValueStore } from '../../cache/FakeKeyValueStore';
import { FakeYoutubeClient, fakePlaylistVideo } from './FakeYoutubeClient';
import { withYoutubeCache } from './withYoutubeCache';

const reply = { videos: [fakePlaylistVideo()], unavailableIds: ['gone1'] };

describe('withYoutubeCache', () => {
  it('second import of the same playlist makes no YouTube call', async () => {
    const fake = new FakeYoutubeClient(reply);
    const client = withYoutubeCache(fake, new FakeKeyValueStore());

    await client.getPlaylistVideos('PL1');
    const second = await client.getPlaylistVideos('PL1');

    expect(second).toEqual(reply);
    expect(fake.calls).toEqual(['PL1']);
  });

  it('still works when redis is down', async () => {
    const store = new FakeKeyValueStore();
    store.failing = true;
    const client = withYoutubeCache(new FakeYoutubeClient(reply), store);

    await expect(client.getPlaylistVideos('PL1')).resolves.toEqual(reply);
  });
});
