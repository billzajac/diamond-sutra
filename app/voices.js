// Other voices in the margin: a reader of the sutra from another place and time, who speaks in a few sections'
// margins (a section's `voice` in data/sections.json). Each card tells who they were behind one "Who was …?".
// Every line here states only what its sources support.

export const VOICES = {
  watts: {
    name: 'Alan Watts',
    he: 'He', // how the card names them in “… speaks in the margin of”
    dates: '1915–1973',
    book: 'The Way of Zen, 1957',
    about:
      'Alan Watts was an English writer and speaker who brought Zen, Taoism and Buddhism to a wide Western audience. He moved to the United States in 1938. For some years he was an Episcopal priest. Later he called himself a “philosophical entertainer,” and he was not a Zen monk.\n\nHis book The Way of Zen (1957), one of the first best-selling books on Buddhism, quotes the Diamond Sutra by its Sanskrit name, the Vajracchedikā.',
    sources: [
      {
        title: 'Alan Watts · The Way of Zen (1957), at the Internet Archive',
        url: 'https://archive.org/details/wayofzen0000watt',
      },
      { title: 'Wikipedia · Alan Watts', url: 'https://en.wikipedia.org/wiki/Alan_Watts' },
      { title: 'Wikipedia · The Way of Zen', url: 'https://en.wikipedia.org/wiki/The_Way_of_Zen' },
    ],
  },
}

// Small line drawings for the cards, in a 64 × 64 box: [path data, …]. Stroked in the card's ink.
export const VOICE_ART = {
  // An ensō, open where the brush lifted: what one has never lost.
  enso: ['M47 15 C37 6 18 8 11 22 C4 37 13 54 31 56 C46 57 57 46 56 32 C55 25 52 20 49 17'],
  // A sprout: something born.
  sprout: ['M32 58 V30', 'M32 38 C22 38 15 31 14 22 C24 22 31 28 32 38', 'M32 30 C33 19 41 12 51 12 C51 22 43 30 32 30', 'M18 58 H46'],
  // A cup of tea: nothing special.
  cup: ['M14 30 H46 V40 C46 50 39 56 30 56 C21 56 14 50 14 40 Z', 'M46 34 C54 34 54 44 46 44', 'M24 22 C21 18 27 15 24 10', 'M34 22 C31 18 37 15 34 10'],
  // A tall bamboo and a short one.
  bamboo: [
    'M22 61 V4',
    'M44 61 V38',
    'M19 18 H25 M19 32 H25 M19 46 H25',
    'M41 50 H47',
    'M22 18 C28 12 36 10 42 11 C36 15 29 18 22 18',
    'M22 32 C16 28 9 27 5 29 C10 32 16 33 22 32',
    'M44 40 C49 35 55 34 60 35 C55 39 49 41 44 40',
  ],
}
