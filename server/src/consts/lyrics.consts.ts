// Never blanked and never offered as an option: words too common to make a fair blank, number words,
// adverbs and other function words. Shorter than 4 letters needs no entry (except "all", "ooh").
const COMMON_WORDS =
  'about again aint all baby been cant come could dont down every from gonna gotta have here into just know like make more never only ooh over some that thats their them then there they this what when where will wanna with wont would yeah your youre';

const NUMBER_WORDS =
  'zero four five seven eight nine three eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred thousand million billion first second third half once twice';

const ADVERBS =
  'ever always even still also very much many most such than soon later today tonight tomorrow yesterday forever sometimes anymore already almost really simply slowly quickly softly gently nearly hardly barely truly surely finally suddenly lately likely maybe perhaps enough rather quite else instead together alone away somewhere anywhere everywhere nowhere';

const FUNCTION_WORDS =
  'back around through under above below behind before after between against along across without within upon onto while until till since though although because unless whether either neither nothing something anything everything someone anyone everyone nobody somebody anybody each both other another these those which whose whom whatever whenever wherever shouldnt couldnt wouldnt didnt doesnt isnt wasnt werent havent youve youll youd weve theyre theyve shes were been being does doing done must might should shall';

export const STOP_WORDS: ReadonlySet<string> = new Set(
  [COMMON_WORDS, NUMBER_WORDS, ADVERBS, FUNCTION_WORDS].join(' ').split(' '),
);

// Word endings, so a wrong word can end the way the answer does: -ing, -ed, -ly, plural -s.
export const ENDING_PATTERNS: readonly RegExp[] = [
  /[aeiouy][a-z]*ing$/,
  /[aeiouy][a-z]*[^e]ed$/,
  /[a-z]{3,}ly$/,
  /[a-z]{2,}[^su]s$/,
];

// Suffixes that only make another form of a word ("change", "changes", "changing").
export const FORM_SUFFIXES = ['s', 'es', 'd', 'ed', 'ing', 'ly'] as const;

export const WORD_LIST = {
  days: {
    label: 'a day of the week',
    words: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'],
  },
  colors: {
    label: 'a colour',
    words: [
      'red',
      'blue',
      'green',
      'yellow',
      'black',
      'white',
      'purple',
      'pink',
      'orange',
      'gold',
      'silver',
      'grey',
      'gray',
    ],
  },
  numbers: {
    label: 'a number',
    words: ['two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'],
  },
  bodyParts: {
    label: 'a body part',
    words: [
      'head',
      'heart',
      'hand',
      'hands',
      'eye',
      'eyes',
      'face',
      'lips',
      'mouth',
      'arm',
      'arms',
      'feet',
      'foot',
      'leg',
      'legs',
      'skin',
      'bones',
      'shoulder',
      'shoulders',
      'fingers',
      'hair',
    ],
  },
} as const;

export const BLANK = '___';

export const CHORUS_LINE_JOIN = ' / ';
