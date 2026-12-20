// Real Wikipedia generator=search replies (Dec 2026), extracts cut to their first sentences
// (Hurt keeps the sentence naming the Cash cover).

interface FixturePage {
  index: number;
  title: string;
  fullurl: string;
  extract: string;
  pageprops?: { disambiguation: string };
}

export function wikiBody(pages: FixturePage[]) {
  return { batchcomplete: true, query: { pages } };
}

export const emptyWikiBody = { batchcomplete: true };

export const yellowPages: FixturePage[] = [
  {
    index: 1,
    title: 'Yellow (Coldplay song)',
    fullurl: 'https://en.wikipedia.org/wiki/Yellow_(Coldplay_song)',
    extract:
      '"Yellow" is a song by the British rock band Coldplay from their debut studio album, Parachutes (2000). The song was written by band members Chris Martin, Jonny Buckland, Guy Berryman, and Will Champion, and co-produced it with British record producer Ken Nelson.',
  },
  {
    index: 2,
    title: 'Coldplay',
    fullurl: 'https://en.wikipedia.org/wiki/Coldplay',
    extract:
      'Coldplay are a British rock band formed in London in 1997. They consist of vocalist and pianist Chris Martin, lead guitarist Jonny Buckland, bassist Guy Berryman and drummer Will Champion; manager Phil Harvey is also credited as a full member.',
  },
  {
    index: 3,
    title: 'Shiver (Coldplay song)',
    fullurl: 'https://en.wikipedia.org/wiki/Shiver_(Coldplay_song)',
    extract:
      '"Shiver" is a song by British rock band Coldplay which appeared on the band\'s debut album Parachutes (2000), and was released as the album\'s lead single in the United Kingdom and second single in the United States following "Yellow". As a single it reached number 35 on the UK Singles Chart, number 26 on the US Modern Rock Tracks chart, and 57 on the Australian ARIA Singles Chart.',
  },
  {
    index: 4,
    title: 'List of songs by Coldplay',
    fullurl: 'https://en.wikipedia.org/wiki/List_of_songs_by_Coldplay',
    extract:
      'British rock band Coldplay have written or co-written every song in their discography, with the exception of several covers. They were formed in London by Chris Martin (vocals, piano), Jonny Buckland (lead guitar), Guy Berryman (bass guitar), Will Champion (drums, percussion) and Phil Harvey (management).',
  },
  {
    index: 5,
    title: 'Paradise (Coldplay song)',
    fullurl: 'https://en.wikipedia.org/wiki/Paradise_(Coldplay_song)',
    extract:
      '"Paradise" is a song by the British rock band Coldplay, released on 12 September 2011 as the second single from their fifth album, Mylo Xyloto. The song received its radio debut at 7:50 a.m.',
  },
];

export const hurtPages: FixturePage[] = [
  {
    index: 1,
    title: 'Hurt (Nine Inch Nails song)',
    fullurl: 'https://en.wikipedia.org/wiki/Hurt_(Nine_Inch_Nails_song)',
    extract:
      '"Hurt" is a song by American industrial rock band Nine Inch Nails from its 1994 studio album The Downward Spiral. In 2002, American country singer Johnny Cash covered "Hurt" to commercial and critical acclaim.',
  },
  {
    index: 2,
    title: 'Johnny Cash',
    fullurl: 'https://en.wikipedia.org/wiki/Johnny_Cash',
    extract: 'John R. Cash (born J.',
  },
  {
    index: 3,
    title: 'Bonanza (song)',
    fullurl: 'https://en.wikipedia.org/wiki/Bonanza_(song)',
    extract:
      '"Bonanza" is the musical theme for the NBC western television series Bonanza starring Lorne Greene. It was written for the series by Jay Livingston and Raymond Evans.',
  },
  {
    index: 4,
    title: 'Unchained (Johnny Cash album)',
    fullurl: 'https://en.wikipedia.org/wiki/Unchained_(Johnny_Cash_album)',
    extract:
      "Unchained (also known as American II: Unchained) is the 82nd overall album by the American country musician Johnny Cash, the second in his American series produced by Rick Rubin. It was released on November 5, 1996, through Rubin's American Recordings label.",
  },
  {
    index: 5,
    title: 'Unearthed (Johnny Cash album)',
    fullurl: 'https://en.wikipedia.org/wiki/Unearthed_(Johnny_Cash_album)',
    extract:
      "Unearthed is a box set by American country singer Johnny Cash. It was released by American Recordings on November 25, 2003, two months after Cash's death.",
  },
];

export const thrillerPages: FixturePage[] = [
  {
    index: 1,
    title: 'Thriller (album)',
    fullurl: 'https://en.wikipedia.org/wiki/Thriller_(album)',
    extract:
      'Thriller is the sixth studio album by the American singer Michael Jackson. It was released on November 29, 1982, through Epic Records.',
  },
  {
    index: 2,
    title: 'Thriller',
    fullurl: 'https://en.wikipedia.org/wiki/Thriller',
    extract:
      'Thriller most often refers to:\n\nThriller (genre), a broad genre of literature, film and television\nThriller film, a film genre under the general thriller genre\nThriller may also refer to:',
    pageprops: {
      disambiguation: '',
    },
  },
  {
    index: 3,
    title: 'Thriller (genre)',
    fullurl: 'https://en.wikipedia.org/wiki/Thriller_(genre)',
    extract:
      'Thriller is a genre of fiction with numerous, often overlapping, subgenres, including crime, horror, and detective fiction. Thrillers are characterized and defined by the moods they elicit, giving their audiences heightened feelings of suspense, excitement, surprise, anticipation and anxiety.',
  },
  {
    index: 4,
    title: 'Psychological thriller',
    fullurl: 'https://en.wikipedia.org/wiki/Psychological_thriller',
    extract:
      'Psychological thriller is a genre combining the thriller and psychological fiction genres. It is commonly used to describe literature or films that deal with psychological narratives in a thriller or thrilling setting.',
  },
  {
    index: 5,
    title: 'Thriller (song)',
    fullurl: 'https://en.wikipedia.org/wiki/Thriller_(song)',
    extract:
      '"Thriller" is a song by the American singer Michael Jackson. It was released by Epic Records on November 11, 1983, in the UK and on January 23, 1984, in the US, as the seventh and final single from his sixth album, Thriller (1982).',
  },
];
