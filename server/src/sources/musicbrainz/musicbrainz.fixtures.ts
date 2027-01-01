// Real MusicBrainz replies (Dec 2026), trimmed to the fields the client reads.

function artistRel(type: string, name: string, attributes: string[] = []) {
  return { type, 'target-type': 'artist', direction: 'backward', attributes, artist: { name } };
}

function workRel(title: string, direction: string) {
  return { type: 'based on', 'target-type': 'work', direction, attributes: [], work: { title } };
}

export const daftIsrcBody = {
  isrc: 'GBDUW0000059',
  recordings: [
    {
      id: 'f1a6a40f-78f5-4918-968d-f64363bae94c',
      title: 'Harder, Better, Faster, Stronger',
      length: 224293,
      'first-release-date': '2001-02-26',
      video: false,
    },
  ],
};

export const daftRecordingBody = {
  id: 'f1a6a40f-78f5-4918-968d-f64363bae94c',
  title: 'Harder, Better, Faster, Stronger',
  relations: [
    artistRel('producer', 'Thomas Bangalter'),
    artistRel('producer', 'Daft Punk'),
    artistRel('producer', 'Guy‐Manuel de Homem‐Christo'),
    artistRel('vocal', 'Daft Punk'),
    {
      type: 'performance',
      'target-type': 'work',
      direction: 'forward',
      attributes: [],
      work: {
        title: 'Harder, Better, Faster, Stronger',
        relations: [
          artistRel('writer', 'Thomas Bangalter'),
          artistRel('writer', 'Edwin Birdsong'),
          artistRel('writer', 'Guy‐Manuel de Homem‐Christo'),
          workRel('Cola Bottle Baby', 'backward'),
          workRel('Stronger', 'forward'),
        ],
      },
    },
  ],
};

export const cashIsrcBody = {
  isrc: 'USDJ20200650',
  recordings: [
    {
      id: '25d8de5e-3662-4ffd-8dea-511a696ac3e7',
      title: 'Hurt',
      length: 218533,
      'first-release-date': '2002-11-05',
    },
  ],
};

export const cashRecordingBody = {
  id: '25d8de5e-3662-4ffd-8dea-511a696ac3e7',
  title: 'Hurt',
  relations: [
    artistRel('producer', 'John Carter Cash', ['associate']),
    artistRel('producer', 'Rick Rubin'),
    artistRel('vocal', 'Johnny Cash', ['lead vocals']),
    {
      type: 'performance',
      'target-type': 'work',
      direction: 'forward',
      attributes: ['cover'],
      work: {
        title: 'Hurt',
        relations: [
          artistRel('composer', 'Trent Reznor'),
          artistRel('lyricist', 'Trent Reznor'),
          artistRel('writer', 'Nine Inch Nails'),
        ],
      },
    },
  ],
};

export const notFoundBody = {
  help: 'For usage, please see: https://musicbrainz.org/development/mmd',
  error: 'Not Found',
};

export const busyBody = {
  error: 'The MusicBrainz web server is currently busy. Please try again later.',
};

interface FakeRelease {
  title?: string;
  date?: string;
  type?: string;
  secondary?: string[];
  artist?: string;
}

export function release(fields: FakeRelease = {}) {
  const title = fields.title ?? 'American IV';
  const name = fields.artist ?? 'Johnny Cash';
  const group = {
    title,
    'primary-type': fields.type ?? 'Album',
    'secondary-types': fields.secondary ?? [],
  };
  const base = { title, 'artist-credit': [{ name, artist: { name } }], 'release-group': group };

  return fields.date === undefined ? base : { ...base, date: fields.date };
}

export function releasesBody(releases: ReturnType<typeof release>[], total = releases.length) {
  return { 'release-count': total, 'release-offset': 0, releases };
}

export function linkedRecordingBody(works: { id?: string; type?: string }[]) {
  const relations = works.map(({ id, type = 'performance' }) => ({
    type,
    'target-type': 'work',
    work: { id, title: 'Hurt' },
  }));

  return { id: 'rec1', title: 'Hurt', relations };
}

export function workBody(relations: { type?: string; attributes?: string[] }[]) {
  const rows = relations.map(({ type = 'performance', attributes = [] }) => ({
    type,
    'target-type': 'recording',
    attributes,
  }));

  return { id: 'work1', title: 'Hurt', relations: rows };
}
