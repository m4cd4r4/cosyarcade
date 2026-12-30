// Pebble Isle - words for readers (phase 7, slice 3). One list of every label a child sees, for year 1 and year 2 only;
// kindy and pre-primary (and no child) get no label at all, and the picture always carries the meaning (the label sits
// under it, never replaces it). Lowercase, at most 4 words, numbers as digits ({n} is filled in), at most one stretch word.
// Each word is tagged so the list can be checked (tests/village-words.test.mjs):
//   decodable - sounds out with Year 1 phonics (short vowels, digraphs sh ch ck ee oa oo ar or ay ou, split a-e i-e o-e)
//   sight     - a common word learned by sight (the, a, you, all, done ...)
//   stretch   - a longer or irregular word the child knows from the picture beside it (horse, village, water ...)
// The four places this phase (docs/village/PROJECT-PLAN.md "Words for readers"): the job board and its button, a critter's
// request bubble, the need bubble (makeNeedBubble) and a word plank under each dock sign; phase 8 adds a fifth: each picture
// book entry's name under its big view (bookui.js).

export const READERS = ['year-1', 'year-2'];
// Whether a child at this level gets words (null = no child picked).
export const reads = (level) => READERS.includes(level);

export const WORDS = {
  // sight words
  a: 'sight', the: 'sight', you: 'sight', for: 'sight', all: 'sight', done: 'sight', no: 'sight', have: 'sight', do: 'sight',
  // decodable
  plant: 'decodable', seed: 'decodable', plants: 'decodable', pick: 'decodable', crop: 'decodable', make: 'decodable',
  bed: 'decodable', toys: 'decodable', cook: 'decodable', meal: 'decodable', dishes: 'decodable', set: 'decodable',
  up: 'decodable', room: 'decodable', bath: 'decodable', feed: 'decodable', fill: 'decodable', bucket: 'decodable',
  brush: 'decodable', scrub: 'decodable', muck: 'decodable', out: 'decodable', ride: 'decodable', help: 'decodable',
  at: 'decodable', stall: 'decodable', play: 'decodable', game: 'decodable', jobs: 'decodable', yet: 'decodable',
  need: 'decodable', pink: 'decodable', home: 'decodable', games: 'decodable', carrot: 'decodable', carrots: 'decodable',
  pumpkin: 'decodable', pumpkins: 'decodable', tulip: 'decodable', tulips: 'decodable', fish: 'decodable',
  catch: 'decodable', bug: 'decodable', reef: 'decodable',
  // the story's lines (story/): sight words, then ones that sound out
  is: 'sight', here: 'sight', of: 'sight', come: 'sight', to: 'sight', she: 'sight', says: 'sight', cold: 'sight', are: 'sight', never: 'sight',
  our: 'sight', one: 'sight', gives: 'sight', small: 'sight', as: 'sight', ever: 'sight', used: 'sight', now: 'sight', me: 'sight', would: 'sight',
  be: 'sight', because: 'sight', was: 'sight', very: 'sight', your: 'sight', what: 'sight', oh: 'sight', under: 'sight', there: 'sight', we: 'sight',
  everything: 'sight', something: 'sight', more: 'sight', before: 'sight', down: 'sight', sea: 'sight', door: 'sight', smaller: 'sight', good: 'sight', look: 'sight',
  queen: 'decodable', queens: 'decodable', has: 'decodable', stay: 'decodable', not: 'decodable', just: 'decodable', like: 'decodable',
  gave: 'decodable', hats: 'decodable', hat: 'decodable', on: 'decodable', pot: 'decodable', it: 'decodable', bit: 'decodable', back: 'decodable',
  tuft: 'decodable', puff: 'decodable', did: 'decodable', get: 'decodable', big: 'decodable', got: 'decodable', same: 'decodable', size: 'decodable',
  else: 'decodable', this: 'decodable', made: 'decodable', still: 'decodable', hot: 'decodable', dish: 'decodable', will: 'decodable', in: 'decodable',
  nice: 'decodable', that: 'decodable', us: 'decodable', and: 'decodable', or: 'decodable', cake: 'decodable', shall: 'decodable', much: 'decodable',
  fine: 'decodable', with: 'decodable', plop: 'decodable', wet: 'decodable', shrank: 'decodable', boat: 'decodable', than: 'decodable',
  // stretch
  water: 'stretch', fruit: 'stretch', tidy: 'stretch', wash: 'stretch', washing: 'stretch', horse: 'stretch',
  horses: 'stretch', critter: 'stretch', swap: 'stretch', present: 'stretch', heart: 'stretch', hearts: 'stretch',
  rosette: 'stretch', rosettes: 'stretch', village: 'stretch', apple: 'stretch', apples: 'stretch', orange: 'stretch',
  oranges: 'stretch', pear: 'stretch', pears: 'stretch', tomato: 'stretch', tomatoes: 'stretch', lettuce: 'stretch',
  lettuces: 'stretch', sunflower: 'stretch', sunflowers: 'stretch',
  // the picture book (phase 8): the bugs, the fish's colours, the friends
  ladybird: 'stretch', butterfly: 'stretch', snail: 'stretch', grasshopper: 'stretch', beetle: 'stretch', dragonfly: 'stretch',
  blue: 'stretch', quokka: 'stretch', kookaburra: 'stretch', emu: 'stretch', kangaroo: 'stretch', magpie: 'stretch', goanna: 'stretch', swan: 'stretch',
  // the story: about 1 word in 10 at most
  feltland: 'stretch', brrr: 'stretch', wobble: 'stretch', wool: 'stretch', woolly: 'stretch', wearing: 'stretch', wear: 'stretch', teapot: 'stretch',
  burp: 'stretch', lovely: 'stretch', course: 'stretch', party: 'stretch', blanket: 'stretch', bubbles: 'stretch',
};

// key -> label; a key with '.1' after it is the label when n is 1 ("1 apple", not "1 apples").
export const LABELS = {
  // today's jobs (todaysim.js TODAY_JOBS kinds)
  'job.plant': 'plant a seed', 'job.water': 'water the plants', 'job.crop': 'pick a crop', 'job.fruit': 'pick fruit',
  'job.bed': 'make the bed', 'job.toys': 'tidy the toys', 'job.cook': 'cook a meal', 'job.dishes': 'wash the dishes',
  'job.place': 'set up the room', 'job.bath': 'have a bath', 'job.laundry': 'do the washing',
  'job.feed': 'feed the horse', 'job.drink': 'fill the bucket', 'job.brush': 'brush the horse', 'job.wash': 'scrub the horse',
  'job.muck': 'muck out', 'job.ride': 'ride the horse', 'job.help': 'help a critter', 'job.swap': 'swap at the stall',
  'job.play': 'play a game', 'job.bug-home': 'catch a bug', 'job.bug-stable': 'catch a bug',
  // the board button's one-picture states
  'today.none': 'no jobs yet', 'today.present': 'a present for you', 'today.done': 'all done',
  // the need bubble: island hearts (boat, stairs, rooms), the horse's pink bond hearts (saddle, ride), rosettes (stall board)
  'need.hearts': 'need {n} hearts', 'need.hearts.1': 'need 1 heart',
  'need.bond': 'need {n} pink hearts', 'need.bond.1': 'need 1 pink heart',
  'need.rosettes': 'need {n} rosettes', 'need.rosettes.1': 'need 1 rosette',
  // a critter's request: n of a thing (sim.js FRUITS and CROPS)
  'thing.apple': '{n} apples', 'thing.apple.1': '1 apple', 'thing.orange': '{n} oranges', 'thing.orange.1': '1 orange',
  'thing.pear': '{n} pears', 'thing.pear.1': '1 pear', 'thing.carrot': '{n} carrots', 'thing.carrot.1': '1 carrot',
  'thing.pumpkin': '{n} pumpkins', 'thing.pumpkin.1': '1 pumpkin', 'thing.tomato': '{n} tomatoes', 'thing.tomato.1': '1 tomato',
  'thing.lettuce': '{n} lettuces', 'thing.lettuce.1': '1 lettuce', 'thing.sunflower': '{n} sunflowers', 'thing.sunflower.1': '1 sunflower',
  'thing.tulip': '{n} tulips', 'thing.tulip.1': '1 tulip',
  // the plank under each dock sign: where its boat goes
  'dock.home': 'home', 'dock.stable': 'horses', 'dock.village': 'village', 'dock.games': 'games', 'dock.reef': 'reef',
  // the picture book (phase 8): each entry's name under its big picture (book.<page>.<id>, sim.js bookIds)
  'book.bugs.ladybird': 'ladybird', 'book.bugs.butterfly': 'butterfly', 'book.bugs.snail': 'snail',
  'book.bugs.grasshopper': 'grasshopper', 'book.bugs.beetle': 'beetle', 'book.bugs.dragonfly': 'dragonfly',
  'book.fish.blue': 'blue fish', 'book.fish.orange': 'orange fish', 'book.fish.pink': 'pink fish',
  'book.garden.carrot': 'carrot', 'book.garden.pumpkin': 'pumpkin', 'book.garden.tomato': 'tomato', 'book.garden.lettuce': 'lettuce',
  'book.garden.sunflower': 'sunflower', 'book.garden.tulip': 'tulip', 'book.garden.apple': 'apple', 'book.garden.orange': 'orange',
  'book.garden.pear': 'pear',
  'book.friends.quokka': 'quokka', 'book.friends.kookaburra': 'kookaburra', 'book.friends.emu': 'emu', 'book.friends.kangaroo': 'kangaroo',
  'book.friends.magpie': 'magpie', 'book.friends.goanna': 'goanna', 'book.friends.swan': 'swan', 'book.friends.horse': 'horse',
};

// The label for `key` (args.n fills {n}; n === 1 takes the key's '.1' form when there is one). A key with no label logs an
// error (the bots count console errors) and gives '' - never a silent blank.
export function label(key, args = {}) {
  const one = args.n === 1 && LABELS[key + '.1'];
  const text = one || LABELS[key];
  if (text === undefined) { console.error(`words.js: no label for "${key}"`); return ''; }
  return text.replace('{n}', String(args.n ?? ''));
}
