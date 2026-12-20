import type { PlaylistSource } from '@beatswipe/shared';

import type { NewPlaylist, PlaylistStore, StoredPlaylist } from '../types/store.types';

function sourceKey(source: PlaylistSource, sourceId: string): string {
  return `${source}:${sourceId}`;
}

// Test double: playlists in a Map, ids pl1, pl2, … keyed on source + sourceId like Mongo.
export class FakePlaylistStore implements PlaylistStore {
  readonly playlists = new Map<string, StoredPlaylist>();

  findById(id: string): Promise<StoredPlaylist | null> {
    return Promise.resolve(this.playlists.get(id) ?? null);
  }

  findBySource(source: PlaylistSource, sourceId: string): Promise<StoredPlaylist | null> {
    const wanted = sourceKey(source, sourceId);
    const found = [...this.playlists.values()].find(
      (playlist) => sourceKey(playlist.source, playlist.sourceId) === wanted,
    );

    return Promise.resolve(found ?? null);
  }

  async upsert(playlist: NewPlaylist): Promise<StoredPlaylist> {
    const existing = await this.findBySource(playlist.source, playlist.sourceId);
    const id = existing?.id ?? `pl${this.playlists.size + 1}`;
    const stored = { ...playlist, id };
    this.playlists.set(id, stored);

    return stored;
  }
}
