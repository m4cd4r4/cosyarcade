// Pebble Isle - pure island logic (wave 7, step 1: the island and walking). No DOM, no three.js,
// so node --test can prove it. Plan: docs/VILLAGE-PLAN.md.
//
// World axes: x to the right of the screen, z towards the viewer. The camera never turns, so
// "stick up" is always -z.

import { HOME } from './islands/home.js';
import { STABLE } from './islands/stable.js';
import { HOUSE } from './islands/house.js';
import { UPSTAIRS } from './islands/upstairs.js';
import { CAFE } from './islands/cafe.js';
import { WHALE } from './islands/whale.js';
import { PRESS } from './islands/press.js';
import { REEF } from './islands/reef.js';
import { VILLAGE } from './islands/village.js';
import { GAMES_ISLE } from './islands/games.js';
import { CHAPTERS } from './story/index.js';

export const TUNING = {
  ...HOME.shape,         // ISLAND_R, WOBBLE, BEACH, START: Home Isle's outline (islands/home.js)
  SHORE_GAP: 1.2,        // how close the cat gets to the water's edge
  WALK_SPEED: 7,         // units per second at full stick
  ACCEL: 30,             // units per second per second, speeding up
  BRAKE: 40,             // slowing down when nothing is pressed
  TURN_RATE: 10,         // radians per second the cat turns to face where it walks
  CAT_R: 0.7,            // the cat's collision radius
  ARRIVE: 0.5,           // a tap target counts as reached this close
  STUCK_MS: 900,         // a tap target that brings no progress for this long is dropped
  DEAD: 0.15,            // stick input under this is ignored (the pad's own dead zone comes first)
  REACH: 3.4,            // how far the action button reaches, from the cat's centre
  REACH_CONE: 0.9,       // half-angle (radians, about 52 degrees) in front of the cat where REACH applies in full
  REACH_NEAR: 0.6,       // outside the cone, only things within REACH * this are in reach
  REACH_ROUND: ['boat', 'queen', 'nap', 'coral', 'bubbles'], // things to stand beside, not to face: the whole REACH counts whichever way the cat faces, once nothing else is the target
  REACH_LEAN: -0.35,    // leaning on a solid thing takes the button from a thing further off, unless it is behind the cat (the cosine of the angle off its heading)
  REACH_AHEAD: 0.17,     // a thing the cat looks at this squarely (radians, about 10 degrees) keeps the button from one leaned on outside the cone
  TAP_SIDE: 1.22,        // a tapped solid thing: the cat stops at most this far round it from the camera's side (radians, 70 degrees), so it is never hidden behind
  REACH_TOUCH: 0.3,      // a solid thing the cat is leaning on (within this of touching it) is in reach whichever way the cat faces
  FRUIT_MIN: 1,          // a shaken tree drops this many fruit at least ...
  FRUIT_MAX: 3,          // ... and at most
  FRUIT_RING: [1.8, 3.4], // dropped fruit lands this far from the trunk (min, max), world units
  FRUIT_MARGIN: 0.35,    // a fruit rests this far outside every solid prop (beyond the cat's radius) and the shore
  FRUIT_SPACING: 0.9,    // fruit on the ground are at least this far apart
  PICKUP_R: 1.0,         // walking this close to a fruit picks it up
  POCKET_SLOTS_BY_LEVEL: { kindy: 6, 'pre-primary': 6, 'year-1': 12, 'year-2': 12 }, // the child's profile level -> slots
  POCKET_SLOTS_DEFAULT: 6, // no level known (a game opened with no child picked)
  STACK: 10,             // the same kind stacks in one slot up to this many
  HEARTS_PER_KIND: 1,    // emptying the pocket into the basket: hearts for each kind of thing, once a day (so growing something new beats shaking one tree)
  SAVE_MS: 4000,         // while walking, the cat's place is saved this often
  GROUND_MAX: 200,       // most fruit kept on the ground in a save
  GROW_STAGES: 4,        // a crop's stages: seed, sprout, bud, grown; each watered sleep moves it up one
  SLEEP_MS: 2500,        // the sleep fade (night and back to morning) takes about this long; any press skips it
  SPOT_GAP: 5,           // spacious rule: open ground, edge to edge, between activity spots of different groups
  SPOT_CLEAR: 3,         // spacious rule: solid scenery stays this far, edge to edge, from every activity spot
  WALK_MAX_S: 5,         // spacious rule: the longest straight walk from the start point to an activity spot, in seconds at WALK_SPEED
  ISLAND_HEARTS: { stable: 5, village: 40, games: 90 }, // the boat sails to an island once the child has this many hearts (a threshold, never spent); home is always open. Critter Village (phase 5) sits between the bathroom (20) and the laundry (65), Games Isle (phase 6) between the laundry and the living room (30)
  SAIL_MS: 3000,         // the crossing takes about this long; any press skips it
  HORSE: {               // the horse in the paddock (horsesim.js)
    SPEED: 1.6,          // units per second: an amble, so a 4-year-old can walk up to it
    R: 1.4,              // its collision radius (a solid the cat walks round)
    RIM: 2.7,          // it wanders this far inside the paddock's edge, so its whole body stays clear of the fence and the trough
    REST_S: [2.5, 6],    // it stands still this long (min, max seconds) between walks
    ARRIVE: 0.3,         // a wander point counts as reached this close
    NEAR: 3.4,           // with the cat this close it stops and turns to it (the action button's REACH, so it never walks off as the child gets there)
    TURN_RATE: 3,        // radians per second it turns
    FACE: 0.5,           // it turns on the spot until it faces within this (radians) of where it is going, then walks
    HEART_PER_CARE: 1,   // hearts for each care action (hay, a treat, water, a brush), each counted once a day
    BOND_PER_CARE: 1,    // bond points for the same; bond only ever goes up
    BOND_PER_HEART: 3,   // bond points that fill one bond heart
    BOND_HEARTS: 5,      // bond hearts on the meter; the bond stops there
    TREATS: ['carrot', 'apple'], // pocket items the horse takes as a treat (the garden feeds the stable)
    CALL_GAP: 0.4,       // called to the trough, it stops this far clear of it
    DRINK_S: 3.5,        // it drinks this long, then wanders again
    PATCHES: 4,          // dusty patches to brush
    BRUSH_S: 0.7,        // holding the action cleans one patch in this long
    BRUSH_GLIDE_S: 0.8,  // held on over a clean patch this long, the brush glides to the next dusty one
    WASH_PATCHES: 4,     // soapy patches to scrub with the sponge (phase 4; the brush's rules)
    WASH_S: 0.7,         // holding the action scrubs one soapy patch in this long
    MUCK_PILES: 3,       // dirty straw piles in front of the stable after the hay is given (mess from play)
    SADDLE_BOND: 6,      // bond points (2 bond hearts) that open the saddle stand (phase 4)
    RIDE_BOND: 9,        // bond points (3 bond hearts) that open riding, with the saddle on (phase 4, ridesim.js)
    RIDE_SPEED: 2.4,     // units per second at a walk on the trail
    TROT_SPEED: 4.2,     // units per second at a trot (one press trots, another walks)
    STEP_SPEED: 1.1,     // a log ahead and no jump: it slows to this to step over
    STEP_ZONE: 1.2,      // ... within this far of the log, either side
    STEP_H: 0.3,         // how high it lifts stepping over
    JUMP_H: 1.2,         // how high a jump goes
    JUMP_TAKEOFF: 1.4,   // a jump takes off this far before the log and lands this far past it
    JUMP_LATE: 0.4,      // a press up to this far past the log still jumps it
    JUMP_WINDOW_BY_LEVEL: { kindy: 4.2, 'pre-primary': 4.2, 'year-1': 2.6, 'year-2': 2.6 },   // a press this far (or less) before a log jumps it, by the child's level
    JUMP_WINDOW_DEFAULT: 2.6,
    TRAIL_LOGS: 3,       // logs on the trail (islands/stable.js trail.logs)
    RIDE_HEARTS: 1,      // hearts for the first ride of a day, with its rosette and a star
    ROSETTES_PER_BUNTING: 3,   // every this many rosettes open the next bunting colour for the yard (ridesim.js buntingOpen)
    ROSETTES_SHOWN: 9,   // rosettes hung on the stall board (a 3 by 3 grid); more are kept in the save, the board stays full
  },
  HOUSE: {               // the house and its chores (housesim.js; the rooms are islands/house.js)
    HEARTS: 1,           // hearts for each chore done: the bed made, the toys tidied, a meal cooked, the washing-up, each bedtime step
    BED_STEPS: 3,        // making the bed: blanket up, pillow fluffed, teddy on (one press each)
    TOYS: [              // the toys in the tubs, in the order a younger child gets them (two colours first)
      { id: 'ball', colour: 'red' }, { id: 'block', colour: 'blue' }, { id: 'car', colour: 'red' },
      { id: 'boat', colour: 'blue' }, { id: 'duck', colour: 'yellow' }, { id: 'star', colour: 'yellow' },
    ],
    TOYS_BY_LEVEL: { kindy: 4, 'pre-primary': 4, 'year-1': 6, 'year-2': 6 },   // how many toys (so how many colours to sort) by the child's level
    TOYS_DEFAULT: 4,
    RECIPES: {           // a picture recipe: three things from the garden or the trees, one of each, from the basket or the pocket
      fruit: ['apple', 'orange', 'pear'],
      soup: ['carrot', 'pumpkin', 'tomato'],
      salad: ['lettuce', 'tomato', 'carrot'],
    },
    CHOPS: 3,            // presses to chop one thing
    STIR_S: 2.0,         // seconds of holding the action to stir the pot
    STIR_TAP_S: 0.4,     // each press of the action stirs this long as well, so tapping works as well as holding
    DISHES_PER_MEAL: 2,  // a meal eaten leaves a bowl and the pot in the sink
    DISH_MAX: 6,         // the sink holds at most this many
    SPOTS: 3,            // dirty spots on each dish
    SCRUB_S: 0.6,        // holding the action cleans one spot in this long
    SCRUB_GLIDE_S: 0.8,  // held on over a clean spot this long, the sponge moves to the next dirty one
    BATH_SPOTS: 4,       // bubble patches to scrub off the cat in the bath (the washing-up's SCRUB_S and SCRUB_GLIDE_S)
    TEETH_SPOTS: 3,      // spots to brush off the smile in the mirror
    ROOM_HEARTS: { bath: 20, laundry: 65, living: 120 },   // upstairs rooms open at these hearts (thresholds, never spent); the stairs open with the first
    PRINT_GAP: 2.0,      // muddy paws (after gardening, once the bathroom is open) leave a print on the floor every this far walked indoors
    PRINTS_MAX: 8,       // and never more than this many prints in the whole house, both floors
    SWEEP_PASSES: 3,     // presses of the broom to sweep one print away
    LAUNDRY: ['pyjamas', 'nightcap', 'towel', 'teatowel'],   // what goes in the laundry basket (from play only): a night in pyjamas and nightcap, a bath, the washing-up
    WASH_S: 2.5,         // seconds of holding the action to wash a load (the stove's stir rules)
    WASH_TAP_S: 0.4,     // each press of the action washes this long as well, so tapping works too
    NAP_MS: 4000,        // the sofa nap (living room): the cat curls up this long, any press wakes it; not a night (no day passes)
    JIGSAW_BY_LEVEL: { kindy: 4, 'pre-primary': 4, 'year-1': 9, 'year-2': 9 },   // pieces in the island jigsaw (2 x 2 or 3 x 3) by the child's level
    JIGSAW_DEFAULT: 4,
    SNAP: 0.45,          // a jigsaw piece dropped within this many slot widths of its own slot snaps in; anywhere else it slides back
  },
  CAFE: {                // the café on Critter Village (cafesim.js; the room is islands/cafe.js)
    MIN: 2, MAX: 3,      // things in the pot: enough to stir, and full
    SEATS: 3,            // tables for the critters who live there
    BURPS: 12,           // bubbles under the ceiling (islands/cafe.js slots); one more and the oldest pops
    HEARTS: 1,           // for the first dish eaten each day
  },
  WHALE: {               // the wooden whale on Games Isle (whalesim.js; the room is islands/whale.js)
    THINGS: ['water', 'apple', 'ball'],   // what stands by its door to carry in
    BOUNCE: [0.7, 1.2, 1.8, 2.4, 3.0, 3.6],   // how high the drum throws the cat, a press each time for the next
    GRAVITY: 17,
    POP: 3,              // out of the blowhole the cat lands on the drum and bounces this high (a level of BOUNCE)
    HEARTS: 1,           // for the first ride of each day
  },
  PRESS: {               // the press house on Stable Isle (presssim.js; the room is islands/press.js)
    THINGS: ['tulip', 'daisy', 'fern', 'gumleaf', 'feather', 'horseshoe', 'apple', 'shell'],   // on its shelf, never used up
    BED: 2,              // things in the press at once
    JUMPS: 3,            // presses until the paper is done
    PLACES: ['sail', 'blanket', 'walls'],   // where a sheet can go
    HEARTS: 1,           // for the first sheet hung each day
  },
  VISIT: {               // a friend sails home with the cat (visitsim.js)
    FRIEND: 1,           // errands done for a critter before it would come
    BOND: 6,             // and the horse's bond points
    HEARTS: 1,           // for joining in, once a visit
    SCENES: ['tower', 'bath', 'drums', 'ghost', 'bed', 'sofa', 'window'],   // what it gets up to ('window' is the horse's)
  },
  VILLAGE: {             // Critter Village (phase 5, critsim.js; the island is islands/village.js)
    RESIDENTS: ['quokka', 'kookaburra', 'emu', 'kangaroo', 'magpie', 'goanna', 'swan'],   // shared/cast ids, in the order they move in (the first on the first visit)
    WISHES: {            // what each asks for, in turn: fruit (the trees always give) and crops (only while the child has or grows that crop)
      quokka: ['apple', 'carrot', 'pear', 'tulip', 'orange', 'lettuce'],
      kookaburra: ['orange', 'tomato', 'apple', 'sunflower', 'pear', 'pumpkin'],
      emu: ['pear', 'lettuce', 'orange', 'carrot', 'apple', 'tulip'],
      kangaroo: ['apple', 'lettuce', 'pear', 'carrot', 'orange', 'sunflower'],
      magpie: ['orange', 'tulip', 'apple', 'tomato', 'pear', 'carrot'],
      goanna: ['pear', 'tomato', 'orange', 'pumpkin', 'apple', 'lettuce'],
      swan: ['apple', 'lettuce', 'orange', 'tulip', 'pear', 'sunflower'],
    },
    // Odd wishes: every other request is for "something red" or "something round". Anything on its list is right, and the child picks
    // what to bring. The critter then keeps the things and does something with them (villagegame.js KEEPS).
    ODD: {
      'is-red': ['apple', 'tomato', 'tulip'], 'is-orange': ['orange', 'carrot', 'pumpkin'], 'is-green': ['pear', 'lettuce'],
      'is-round': ['orange', 'apple', 'tomato', 'pumpkin'], 'is-flower': ['tulip', 'sunflower'],
    },
    ODD_WISHES: {
      quokka: ['is-round', 'is-red', 'is-flower', 'is-green'], kookaburra: ['is-orange', 'is-flower', 'is-round', 'is-red'], emu: ['is-green', 'is-round', 'is-flower', 'is-orange'],
      kangaroo: ['is-round', 'is-green', 'is-orange', 'is-red'], magpie: ['is-red', 'is-flower', 'is-orange', 'is-round'], goanna: ['is-green', 'is-red', 'is-orange', 'is-flower'], swan: ['is-orange', 'is-round', 'is-flower', 'is-green'],
    },
    KEEP: 6,             // how many of those things a critter keeps; the oldest goes when a new one comes
    REQ_BY_LEVEL: { kindy: [1, 2], 'pre-primary': [1, 2], 'year-1': [2, 3], 'year-2': [2, 3] },   // how many things a request asks for (min, max), by the child's level; it steps up one each errand and back round
    REQ_DEFAULT: [1, 2],
    TWO_KINDS: ['year-1', 'year-2'],   // these levels' every second plain request also asks for 1 of a second thing (slice 4)
    HEARTS: 1,           // hearts for each errand done
    FRIEND_MAX: 5,       // friendship points (one per errand) that fill a resident's meter
    MOVE_IN: 2,          // friendship points with one critter before the next moves in
    STICKERS: { quokka: 'village-quokka', kookaburra: 'village-kooka', emu: 'village-emu', kangaroo: 'village-roo', magpie: 'village-magpie', goanna: 'village-goanna', swan: 'village-swan' },   // the sticker each gives when its meter fills (shared/stickers.js)
    // The swap stall (slice 2, critsim.js buy): furniture for things, never hearts. Each piece once; it goes into the bag.
    FURNITURE: ['chair', 'table', 'rug', 'lamp', 'plant', 'shelf', 'beanbag', 'frame'],
    PRICE_BAND: { kindy: 'young', 'pre-primary': 'young', 'year-1': 'old', 'year-2': 'old' },   // which price list a level pays
    PRICE_DEFAULT: 'young',
    PRICES: {
      // kindy and pre-primary: one kind, 2-3 of it (fruit the trees always give; the potted plant costs flowers)
      young: { chair: { apple: 2 }, table: { pear: 3 }, rug: { orange: 2 }, lamp: { apple: 3 }, plant: { tulip: 2 }, shelf: { orange: 3 }, beanbag: { pear: 2 }, frame: { apple: 2 } },
      // year 1-2: up to two kinds, 3-5 in all
      old: {
        chair: { apple: 2, pear: 1 }, table: { pear: 2, orange: 2 }, rug: { orange: 2, carrot: 1 }, lamp: { apple: 2, sunflower: 1 },
        plant: { tulip: 2, pear: 1 }, shelf: { orange: 3, apple: 2 }, beanbag: { pumpkin: 1, apple: 2 }, frame: { pear: 2, tomato: 2 },
      },
    },
    // Decorating (slice 4, critsim.js place): a piece out of the bag goes on a free floor square in the house (islands/house.js
    // and upstairs.js `decor`). r = its footprint (the squares are spaced for the largest, with room for the cat between);
    // solid = the cat walks round it (a rug it walks over).
    PIECES: {
      chair: { r: 0.55, solid: true }, table: { r: 0.6, solid: true }, rug: { r: 0.6, solid: false }, lamp: { r: 0.45, solid: true },
      plant: { r: 0.45, solid: true }, shelf: { r: 0.6, solid: true }, beanbag: { r: 0.6, solid: true }, frame: { r: 0.45, solid: true },
    },
    PLACE_HEARTS: 1,     // a piece placed for the first time ever: a heart (and a star, the World's level end); moving it again pays nothing
  },
  GAMES: {               // Games Isle (phase 6, gamessim.js; the island is islands/games.js)
    BAND: { kindy: 'young', 'pre-primary': 'young', 'year-1': 'old', 'year-2': 'old' },   // the child's level -> which size of each game
    BAND_DEFAULT: 'young',
    HEARTS: 1,           // the first round of each game each day: a heart (every round is a star, the World's level end)
    STICKERS: { pairs: 'games-pairs', sort: 'games-sort', pattern: 'games-pattern', fish: 'games-fish' },   // the first round ever of each game: its sticker (shared/stickers.js)
    GROW_EVERY: 3,       // rounds finished before a game deals its next size up (never back down, and it never says so)
    RUNGS: {             // which of a game's SIZES a child starts at, and the biggest it grows to
      pairs: { young: [0, 3], old: [3, 5] }, sort: { young: [0, 2], old: [2, 3] }, pattern: { young: [0, 3], old: [3, 5] }, fish: { young: [0, 2], old: [3, 5] },
    },
    PAIRS: {
      SIZES: [6, 8, 10, 12, 16, 18],     // cards on the table
      PREVIEW_MS: { young: 2000, old: 0 },   // every card shows its face this long at the start (a helping hand for a 4-year-old)
      MISS_MS: 1000,     // two that differ stay up this long, then turn back
      KINDS: ['apple', 'carrot', 'pear', 'tulip', 'pumpkin', 'sunflower', 'orange', 'tomato', 'lettuce'],   // the pictures: the game's own things
    },
    SORT: {
      // the rounds on one board, in this order (together they are one round for the rewards), and how many baskets stand under them
      SIZES: [{ rounds: ['colour'], baskets: 3 }, { rounds: ['colour', 'shape'], baskets: 3 }, { rounds: ['colour', 'shape', 'count'], baskets: 3 }, { rounds: ['colour', 'shape', 'count'], baskets: 4 }],
      EACH: 2,           // things for each basket in a colour or a shape round
      // colour round: the baskets' colours and the things of each colour (the game's own fruit and crops first; a few more
      // that are plainly that colour, so no picture is in two minds: no pear, it is green or yellow)
      COLOURS: { red: ['apple', 'tomato', 'strawberry'], yellow: ['sunflower', 'lemon', 'banana'], green: ['lettuce', 'greenApple', 'broccoli'], purple: ['grapes', 'aubergine'] },
      SHAPES: ['round', 'long', 'star', 'triangle'],   // shape round: the baskets' shapes; each thing is one of them, every thing a different colour so colour is no help
      COUNTS: [1, 2, 3, 4], // counting round: the baskets' dots; each takes that many
      COUNT_KINDS: ['apple', 'carrot', 'orange', 'tomato', 'pumpkin'],   // counting round: one picture for every thing, picked each round
    },
    PATTERN: {
      // pebbles in the row to copy, and how many pebble colours, the first of KINDS (the tray holds one of each)
      SIZES: [{ len: 3, colours: 3 }, { len: 4, colours: 3 }, { len: 4, colours: 4 }, { len: 5, colours: 4 }, { len: 6, colours: 4 }, { len: 7, colours: 4 }],
      KINDS: ['red', 'blue', 'yellow', 'green'],   // the pebble colours, each with its own white mark (patternui.js) so colour-weak eyes tell them apart too
    },
    FISH: {
      // win: after the float dips, a pull this soon lands the fish (VILLAGE-PLAN's generous window); round: fish to a round
      SIZES: [{ win: 1500, round: 3 }, { win: 1500, round: 4 }, { win: 1400, round: 5 }, { win: 1000, round: 3 }, { win: 1000, round: 4 }, { win: 900, round: 5 }],
      WAIT_MS: [2000, 5000],   // after a cast, the fish's shadow takes this long (picked each time) to swim to the float
      AGAIN_MS: 1400,          // a fish missed swims off; the next one sets out after this
      KINDS: ['blue', 'orange', 'pink'],   // the fish, drawn in code (fishgame.js), picked at random for each catch
    },
  },
  TODAY: {               // today's jobs (phase 7, todaysim.js): a picture board of jobs, one per real calendar day
    JOBS_BY_LEVEL: { kindy: 2, 'pre-primary': 2, 'year-1': 3, 'year-2': 3 },   // jobs on the board by the child's level
    JOBS_DEFAULT: 2,     // no level known (a game opened with no child picked)
    AWAY_MAX: 2,         // at most this many islands away from Home on one board (each crossing goes through Home)
    SPEND_MAX: 1,        // at most this many jobs that spend the basket's things (help a critter, a swap, cooking share one basket)
    SPENDERS: ['cook', 'help', 'swap'],
    EVERYDAY: ['plant', 'water', 'bed'],   // what the child does anyway: drawn after the jobs done least recently
    FIRST: ['plant', 'fruit', 'bed'],      // a brand-new island's first board: the garden's first steps (the first 2 or 3)
    // the present (slice 2): a finished board leaves a wrapped box by the house door; walking into it opens it
    PRESENT_STARS: 1,    // the star a present gives (after the reveal; never the World's level end)
    GIFTS: ['cat-hat', 'garden-windmill', 'cat-scarf', 'boat-paint', 'horse-bow'],   // present-only things, in the order they come; never the stall's furniture
    TINTS: 4,            // once every gift is owned, each present gives the next one in turn a new colour (of this many), for ever
    BIG_EVERY: 5,        // every this many presents opened (boards finished on any days, never in a row) a big present is built
    BIG: ['playground'], // the big presents in order: a swing and a slide by Home Isle's garden; the second (a Critter Village playground) is a later phase's
  },
  REEF: {                // the reef under the boat that becomes an island (reefsim.js; its spots: islands/reef.js)
    RISE: 25,            // this many pieces down and it is an island (one piece a finished board, on any days)
    MAX: 90,             // the most pieces it ever holds, planted and in the shallows
    COLOURS: 6,          // colours a coral can have; each is a note too
    LEAST: 2,            // at least this many corals to pick from
    PLAIN: ['plant', 'bed'],   // stand-ins for a board nobody wrote down, by a child who has no counts yet
    // what each job leaves behind: a shape by what was done, a material by where
    SHAPE: {
      plant: 'buds', water: 'buds', crop: 'buds', fruit: 'buds', bed: 'cups', toys: 'cups', cook: 'cups', dishes: 'cups', place: 'cups',
      bath: 'bubbles', laundry: 'bubbles', wash: 'bubbles', feed: 'arch', drink: 'arch', brush: 'arch', muck: 'arch', ride: 'arch',
      help: 'pair', swap: 'pair', play: 'tower', 'bug-home': 'wings', 'bug-stable': 'wings',
    },
    MATERIAL: { home: 'clay', stable: 'paper', village: 'felt', games: 'wood' },
    TUNE: { NOTES: 8, REACH: 14, GAP_MS: 230 },   // a pressed coral and its neighbours: how many, how far away, ms between them
  },
  BOOK: {                // the picture book (phase 8, booksim.js): bugs caught with the net, recorded with the fish, the garden and friends
    // the bugs, by id (a save key): the island each lives on and the props it sits on (each island file lists its `perches`)
    BUGS: {
      ladybird: { island: 'home', on: ['flower'] }, butterfly: { island: 'home', on: ['flower'] }, snail: { island: 'home', on: ['rock'] },
      grasshopper: { island: 'stable', on: ['flower', 'grass'] }, beetle: { island: 'stable', on: ['log'] }, dragonfly: { island: 'village', on: ['flower'] },
    },
    PAGES: ['bugs', 'fish', 'garden', 'friends'],
    OUT_MAX: 3,          // bugs out on one island at a time, at most (and never more than its perches less one, so a miss always has a free perch to hop to)
    NET_REACH_BY_LEVEL: { kindy: 3.0, 'pre-primary': 3.0, 'year-1': 2.0, 'year-2': 2.0 },   // the net catches a bug this close to the cat, by the child's level
    NET_REACH_DEFAULT: 3.0,
    NOTICE: 1.0,         // the hand shows the net this much further out than the net reaches (a press there swishes and the bug hops away)
    WANDER_BY_LEVEL: { kindy: 0, 'pre-primary': 0, 'year-1': 0.45, 'year-2': 0.45 },   // year 1-2 bugs wander this far round their perch; younger children's sit still
    WANDER_DEFAULT: 0,
    RESPAWN_MS: 8000,    // a caught bug comes back on a free perch after this long (in the visit, like FISH.AGAIN_MS; bugs are never saved)
    HEARTS: 1,           // the first catch of each bug (and, later, each fish) ever: a heart; later catches only count
    FIRST_BUG: 'book-first-bug',   // the first bug ever caught also gives this sticker (shared/stickers.js), straight to the child
    PAGE_STARS: 1,       // a whole page found: a star (and its sticker, booksim.js PAGE_STICKERS), once per page ever
  },
};

// The Home Isle data (outline, props) lives in islands/home.js; other islands are more files like it.
export const ISLANDS = { home: HOME, stable: STABLE, village: VILLAGE, games: GAMES_ISLE, house: HOUSE, upstairs: UPSTAIRS, cafe: CAFE, whale: WHALE, press: PRESS, reef: REEF };   // house: the scene through Home Isle's door, upstairs: up its stairs (indoor: never a boat's destination)
export const LAYOUT = HOME.layout;
// Every floor square furniture can stand on (phase 5, decorating), with the floor (scene) it is on.
export const DECOR_SQUARES = [...HOUSE.decor.map((q) => ({ ...q, f: 'house' })), ...UPSTAIRS.decor.map((q) => ({ ...q, f: 'upstairs' }))];
// Tuning for one island: the shared numbers with that island's own outline and start point.
export const tuningFor = (island) => ({ ...TUNING, ...island.shape });

// ------------------------------------------------------------------ the spacious rule --
// Every island is built roomy. An activity spot is a prop with an action, or one that
// belongs with one (`group`, e.g. the house shell with its door and basket). Spots of one group may sit
// together; spots of different groups keep SPOT_GAP of open ground between them, solid scenery keeps
// SPOT_CLEAR from every spot, and no spot is more than WALK_MAX_S of walking from the start point.
// Gaps are edge to edge (centre distance less both radii). Returns what breaks the rule, as text; [] = roomy.
export const spotGroup = (p) => p.group || (p.act ? p.id : null);
export function spaciousFaults(island, T = tuningFor(island)) {
  const out = [], spots = island.layout.filter(spotGroup), name = (p) => `${p.id || p.kind} (${p.x}, ${p.z})`;
  const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z) - (a.r || 0) - (b.r || 0);
  spots.forEach((a, i) => {
    for (const b of spots.slice(i + 1)) {
      if (spotGroup(a) !== spotGroup(b) && gap(a, b) < T.SPOT_GAP) out.push(`${name(a)} and ${name(b)} are ${gap(a, b).toFixed(1)} apart, under ${T.SPOT_GAP}`);
    }
    for (const p of island.layout) {
      if (p.solid && !spotGroup(p) && gap(a, p) < T.SPOT_CLEAR) out.push(`${name(p)} is ${gap(a, p).toFixed(1)} from ${name(a)}, under ${T.SPOT_CLEAR}`);
    }
    const secs = Math.hypot(a.x - T.START.x, a.z - T.START.z) / T.WALK_SPEED;
    if (secs > T.WALK_MAX_S) out.push(`${name(a)} is a ${secs.toFixed(1)} s walk from the start, over ${T.WALK_MAX_S}`);
  });
  // A bug's perch (phase 8, island.perches): open ground of SPOT_GAP from every action spot (a bug never sits on a press meant for
  // something else), within WALK_MAX_S of the start, and out of a bug's reach from the start point (the farthest the hand shows the
  // net, plus a year 1-2 bug's wander), so a child who never moves hears nothing.
  const far = T.BOOK ? Math.max(T.REACH, Math.max(...Object.values(T.BOOK.NET_REACH_BY_LEVEL)) + T.BOOK.NOTICE + Math.max(...Object.values(T.BOOK.WANDER_BY_LEVEL))) : T.REACH;
  for (const p of island.perches || []) {
    const pn = `perch ${p.prop} (${p.x}, ${p.z})`;
    for (const a of island.layout.filter((q) => q.act)) if (gap(p, a) < T.SPOT_GAP) out.push(`${pn} is ${gap(p, a).toFixed(1)} from ${name(a)}, under ${T.SPOT_GAP}`);
    const d = Math.hypot(p.x - T.START.x, p.z - T.START.z);
    if (d / T.WALK_SPEED > T.WALK_MAX_S) out.push(`${pn} is a ${(d / T.WALK_SPEED).toFixed(1)} s walk from the start, over ${T.WALK_MAX_S}`);
    if (d <= far) out.push(`${pn} is ${d.toFixed(1)} from the start, in reach of it (${far.toFixed(1)})`);
  }
  return out;
}

// Distance from the centre to the water's edge at this angle.
export function edgeR(angle, T = TUNING) {
  let k = 1;
  for (const [a, n, p] of T.WOBBLE) k += a * Math.sin(n * angle + p);
  return T.ISLAND_R * k;
}
// Furthest the cat's centre may go from the island centre at this angle.
export const walkR = (angle, T = TUNING) => edgeR(angle, T) - T.SHORE_GAP - T.CAT_R;
// Indoors (a scene with T.ROOM = { x0, x1, z0, z1 }) the floor is a rectangle, not an island outline.
const clampRoom = (x, z, T) => { const R = T.ROOM, m = T.CAT_R; return { x: Math.min(R.x1 - m, Math.max(R.x0 + m, x)), z: Math.min(R.z1 - m, Math.max(R.z0 + m, z)) }; };

const solids = (layout) => layout.filter((p) => p.solid);

// Move a point so it is inside the walkable island and outside every solid prop.
export function settle(x, z, layout = LAYOUT, T = TUNING) {
  for (let pass = 0; pass < 3; pass++) {
    for (const p of solids(layout)) {
      const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), min = p.r + T.CAT_R;
      if (d < min) {
        if (d < 1e-6) { x = p.x + min; continue; }
        x = p.x + (dx / d) * min; z = p.z + (dz / d) * min;
      }
    }
    if (T.ROOM) { ({ x, z } = clampRoom(x, z, T)); continue; }
    const d = Math.hypot(x, z), a = Math.atan2(z, x), lim = walkR(a, T);
    if (d > lim) { x = Math.cos(a) * lim; z = Math.sin(a) * lim; }
  }
  return { x, z };
}

export function inside(x, z, T = TUNING) {
  if (T.ROOM) { const c = clampRoom(x, z, T); return Math.abs(c.x - x) < 1e-6 && Math.abs(c.z - z) < 1e-6; }
  return Math.hypot(x, z) <= walkR(Math.atan2(z, x), T) + 1e-6;
}
export function inSolid(x, z, layout = LAYOUT, T = TUNING) {
  return solids(layout).some((p) => Math.hypot(x - p.x, z - p.z) < p.r + T.CAT_R - 1e-3);
}

export class Walker {
  constructor({ layout = LAYOUT, tuning = TUNING } = {}) {
    this.T = tuning; this.layout = layout;
    this.x = tuning.START.x; this.z = tuning.START.z;
    this.vx = 0; this.vz = 0;
    this.heading = 0;        // radians about y; 0 = facing +z, towards the viewer (the 3D cat's own front)
    this.target = null;      // { x, z } from a tap, or null
    this.stuckMs = 0;
    this.walked = 0;         // total distance, for tests and the step bob
  }

  get speed() { return Math.hypot(this.vx, this.vz); }

  // A tap on the ground: walk there. The point is moved onto walkable ground first.
  setTarget(x, z) { this.target = settle(x, z, this.layout, this.T); this.stuckMs = 0; }

  // dt seconds; mx, mz = stick or keys in -1..1 (screen right, screen down).
  step(dt, mx = 0, mz = 0) {
    const T = this.T;
    let dx = 0, dz = 0, want = 0;
    const m = Math.hypot(mx, mz);
    if (m > T.DEAD) {
      this.target = null;
      dx = mx / m; dz = mz / m; want = Math.min(1, m) * T.WALK_SPEED;
    } else if (this.target) {
      const tx = this.target.x - this.x, tz = this.target.z - this.z, d = Math.hypot(tx, tz);
      if (d < T.ARRIVE) this.target = null;
      else { dx = tx / d; dz = tz / d; want = Math.min(T.WALK_SPEED, d * 4); }
    }
    // speed towards want along the wanted direction; brake when there is none
    const sp = this.speed;
    if (want > 0) {
      const ns = Math.min(want, sp + T.ACCEL * dt);
      this.vx = dx * ns; this.vz = dz * ns;
    } else {
      const ns = Math.max(0, sp - T.BRAKE * dt);
      if (sp > 0) { this.vx *= ns / sp; this.vz *= ns / sp; }
    }
    const ox = this.x, oz = this.z;
    const p = settle(this.x + this.vx * dt, this.z + this.vz * dt, this.layout, T);
    // Safety net: if pushing out of a prop and in from the shore still disagree, stay put this frame.
    if (inside(p.x, p.z, T) && !inSolid(p.x, p.z, this.layout, T)) { this.x = p.x; this.z = p.z; }
    else { this.vx = 0; this.vz = 0; }
    const moved = Math.hypot(this.x - ox, this.z - oz);
    this.walked += moved;
    // a tap target blocked by a tree or the shore is given up, so the cat never strains forever
    if (this.target) {
      if (moved < T.WALK_SPEED * dt * 0.2) this.stuckMs += dt * 1000; else this.stuckMs = 0;
      if (this.stuckMs > T.STUCK_MS) this.target = null;
    }
    // turn to face the way it is sent (atan2(x, z): 0 = facing +z, towards the viewer): pushed into a round prop it slides
    // along it still facing it, so the button stays on what the child walked up to. Gliding to a stop: the way it moves.
    if (want > 0 || moved > 1e-4) {
      const goal = want > 0 ? Math.atan2(dx, dz) : Math.atan2(this.x - ox, this.z - oz);
      let d = goal - this.heading;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      const maxTurn = T.TURN_RATE * dt;
      this.heading += Math.abs(d) < maxTurn ? d : Math.sign(d) * maxTurn;
      if (this.heading > Math.PI) this.heading -= Math.PI * 2;
      if (this.heading < -Math.PI) this.heading += Math.PI * 2;
    }
  }
}

// ------------------------------------------------------------------ the action button --
// One button does the right thing for what is in front of the cat. Things are { id, x, z, ... }.
// The target is the nearest thing within REACH inside the cone round the cat's heading; when none
// is in the cone, the nearest within REACH * REACH_NEAR in any direction; else nothing.
// A solid thing ({ r, solid }) the cat is leaning on counts as near however big it is, and wins over a thing in the cone
// that is further from the cat, edge to edge: a cat against the bookshelf, turned a little to the lamp, reads the story.
// A thing in the cone that it leans on too, or stands on (a garden square), keeps the button; so does one with the
// leaned-on thing behind the cat (REACH_LEAN), and so does one it looks at squarely (REACH_AHEAD) with the leaned-on thing
// outside the cone: beside the bookshelf but facing the lamp, it is the lamp.
// heading: radians, 0 = facing +z (towards the viewer), as Walker.heading.
// A dock, the Queen, a bed to curl up in, a coral and the bubbles (REACH_ROUND) are in reach from any side, but only when nothing else is.
// A thing may name its own reach (t.reach, in place of REACH). A `low` thing (a bug, phase 8) is taken only when no other
// thing is in reach: a bug on a flower never takes a press meant for a tree, a dock or a trough.
export function pickTarget(cat, things, T = TUNING) {
  const fx = Math.sin(cat.heading || 0), fz = Math.cos(cat.heading || 0);
  const best = [{ cone: null, coneD: Infinity, near: null, nearD: Infinity }, { cone: null, coneD: Infinity, near: null, nearD: Infinity }];
  let lean = null, leanD = Infinity, leanCos = 1, coneCos = 0, round = null, roundD = Infinity;
  const edge = (t, d) => d - (t.r || 0), leansOn = (t, d) => !!t.solid && !t.low && edge(t, d) <= T.CAT_R + T.REACH_TOUCH;
  for (const t of things) {
    const dx = t.x - cat.x, dz = t.z - cat.z, d = Math.hypot(dx, dz), R = t.reach ?? T.REACH, b = best[t.low ? 1 : 0];
    if (d > R) continue;
    const cos = d < 1e-6 ? 1 : (dx * fx + dz * fz) / d;
    if (Math.acos(Math.max(-1, Math.min(1, cos))) <= T.REACH_CONE) { if (d < b.coneD) { b.cone = t; b.coneD = d; if (!t.low) coneCos = cos; } }
    if (leansOn(t, d) && cos >= T.REACH_LEAN && edge(t, d) < leanD) { lean = t; leanD = edge(t, d); leanCos = cos; }
    const nearR = Math.max(R * T.REACH_NEAR, t.solid ? (t.r || 0) + T.CAT_R + T.REACH_TOUCH : 0);
    if (d <= nearR && d < b.nearD) { b.near = t; b.nearD = d; }
    if (d < roundD && T.REACH_ROUND.includes(t.act)) { round = t; roundD = d; }
  }
  const c = best[0].cone, cD = best[0].coneD;
  const squarely = coneCos >= Math.cos(T.REACH_AHEAD) && leanCos < Math.cos(T.REACH_CONE);
  if (lean && !(c && (squarely || leansOn(c, cD) || edge(c, cD) < leanD))) return lean;
  return c || best[0].near || best[1].cone || best[1].near || round;
}

// A tap picks the thing nearest the finger on screen, within maxPx (hits: [{ t, d }], d in pixels). As pickTarget, a `low` thing
// (a bug, phase 8) is taken only when no other thing is that near: a tap on the trough, a stall or a hut is never a tap on a bug.
export function pickTap(hits, maxPx) {
  let best = null, bestD = maxPx, low = null, lowD = maxPx;
  for (const { t, d } of hits) {
    if (t.low) { if (d < lowD) { low = t; lowD = d; } } else if (d < bestD) { best = t; bestD = d; }
  }
  return best || low;
}
// The shapes under the finger (hits: [{ d, t }] a thing or [{ d, wall }] solid scenery, d along the ray) and the thing pickTap found
// near it: the nearest shape wins when it is a thing, except over a bug by the finger; else the near thing; else the scenery.
export function pickTouch(hits, near = null) {
  const first = hits.reduce((a, h) => (!a || h.d < a.d ? h : a), null);
  if (first && first.t && !(near && near.low)) return { t: first.t };
  return near ? { t: near } : first && first.wall ? { wall: first.wall } : null;
}
// How far along a ray (from o, direction v) an upright post { x, z, r, y0, y1 } is met, on its side or its top; Infinity: missed.
export function hitPost(o, v, p) {
  const ox = o.x - p.x, oz = o.z - p.z, a = v.x * v.x + v.z * v.z, b = ox * v.x + oz * v.z, c = ox * ox + oz * oz - p.r * p.r, D = b * b - a * c;
  let best = Infinity;
  if (a > 1e-9 && D >= 0) { const s = (-b - Math.sqrt(D)) / a, y = o.y + v.y * s; if (s > 0 && y >= p.y0 && y <= p.y1) best = s; }
  if (v.y < 0 && o.y > p.y1) { const s = (p.y1 - o.y) / v.y; if (Math.hypot(ox + v.x * s, oz + v.z * s) <= p.r) best = Math.min(best, s); }
  return best;
}
// Where the cat stops for a tapped thing at { x, z }, `far` from its middle: on the side it comes from, but never behind it, out of
// the child's sight (turn: which way round the camera is; null: any side will do). No room there (put moves the spot): the other
// side, else the side it comes from.
export function stopBeside(cat, at, far, turn = null, put = (x, z) => ({ x, z }), T = TUNING) {
  const spot = (a) => ({ x: at.x + Math.sin(a) * far, z: at.z + Math.cos(a) * far });
  const a = Math.atan2(cat.x - at.x, cat.z - at.z);
  if (turn === null || !far) return spot(a);
  const off = Math.atan2(Math.sin(a - turn), Math.cos(a - turn));
  if (Math.abs(off) <= T.TAP_SIDE) return spot(a);
  const side = off < 0 ? -1 : 1;
  for (const s of [side, -side]) { const p = spot(turn + s * T.TAP_SIDE), q = put(p.x, p.z); if (Math.hypot(q.x - p.x, q.z - p.z) <= 0.3) return p; }
  return spot(a);
}

// ------------------------------------------------------------------ game state, fruit and the pocket --
// All per-child state is one plain object (the save blob, see migrate in the save section).
export const FRUITS = ['apple', 'orange', 'pear'];
// The garden's crops (phase 1). A harvested crop is an ordinary pocket and basket item, like a fruit.
export const CROPS = ['carrot', 'pumpkin', 'tomato', 'lettuce', 'sunflower', 'tulip'];
export const ITEMS = [...FRUITS, ...CROPS];
export const fruitTrees = (layout) => layout.filter((p) => p.act === 'shake' && p.fruit);
export const gardenSquares = (layout) => layout.filter((p) => p.act === 'plant');

// A fresh island: day 1, every fruit tree full, nothing on the ground, an empty pocket.
export function newState(layout = LAYOUT) {
  const trees = {};
  for (const t of fruitTrees(layout)) trees[t.id] = 'full';
  const garden = {};
  for (const s of gardenSquares(layout)) garden[s.id] = 'empty';
  return { v: SAVE_VERSION, day: 1, hearts: 0, trees, ground: [], pocket: [], basket: {}, paid: { day: 0, kinds: [] }, opened: [], rooms: [], island: 'home', cat: null, garden, reached: {}, horse: { coat: null, bond: 0, care: {}, stall: { dirty: false, piles: [] }, saddle: null, rosettes: 0, rosetteDay: 0, bunting: null }, house: newHouse(), village: newVillage(), cafe: newCafe(), whale: newWhale(), press: newPress(), visit: newVisit(), reef: newReef(), story: newStory(), games: newGames(), today: newToday(), tally: {}, book: newBook(), bookOpened: false, bookPaid: [] };
}
// The picture book (phase 8; the rules are booksim.js, the shape is here because the save reads it): each page, { id: times
// found }. bookOpened: the book has been opened once; bookPaid: the pages whose star and sticker have been given.
export const newBook = () => ({ bugs: {}, fish: {}, garden: {}, friends: {} });
// Every id each page can hold (its save keys): the bugs, the fish the pier gives, the garden's crops and fruit, the residents and the horse.
export const bookIds = (page, T = TUNING) => (page === 'bugs' ? Object.keys(T.BOOK.BUGS) : page === 'fish' ? [...T.GAMES.FISH.KINDS]
  : page === 'garden' ? [...CROPS, ...FRUITS] : page === 'friends' ? [...T.VILLAGE.RESIDENTS, 'horse'] : []);
// Games Isle (phase 6): the mini-games, by id (the rules are gamessim.js; the list is here because the save reads it).
export const GAMES = ['pairs', 'sort', 'pattern', 'fish'];
// day: { game: the last day its first-round heart was paid }; done: { game: rounds finished }. Nothing played yet.
export const newGames = () => ({ day: {}, done: {}, size: {} });   // size: how far each game has grown with the child (gamessim.js sizeOf)
// Today's jobs (phase 7; the rules are todaysim.js, the list is here because the save reads it): each kind of job, the
// island it counts as (the board's drawing rules), the scene the cat does it in, its place in the day's loose shape the board
// is listed in (0 the cares: the garden, the horse; 1 errands and games; 2 the house) and its words (words.js LABELS). The one
// table per kind: todaysim.js SHAPE is read from it, and game.js JOB_PICS holds a picture for every kind here (a unit test
// checks). place is done in the house (the bag comes from the village's stall).
const job = (island, at, shape, k) => ({ island, at, shape, word: 'job.' + k });
export const TODAY_JOBS = Object.fromEntries([
  ['plant', 'home', 'home', 0], ['water', 'home', 'home', 0], ['crop', 'home', 'home', 0], ['fruit', 'home', 'home', 0],
  ['bed', 'home', 'house', 2], ['toys', 'home', 'house', 2], ['cook', 'home', 'house', 2], ['dishes', 'home', 'house', 2],
  ['place', 'home', 'house', 2], ['bath', 'home', 'upstairs', 2], ['laundry', 'home', 'upstairs', 2],
  ['feed', 'stable', 'stable', 0], ['drink', 'stable', 'stable', 0], ['brush', 'stable', 'stable', 0],
  ['wash', 'stable', 'stable', 0], ['muck', 'stable', 'stable', 0], ['ride', 'stable', 'stable', 0],
  ['help', 'village', 'village', 1], ['swap', 'village', 'village', 1],
  ['play', 'games', 'games', 1],
  ['bug-home', 'home', 'home', 1], ['bug-stable', 'stable', 'stable', 1],   // phase 8: catch a bug with the net (booksim.js swing counts it)
].map(([k, island, at, shape]) => [k, job(island, at, shape, k)]));
// No board yet: day = the real calendar day ('YYYY-MM-DD') the board was drawn for ('' = none); jobs = [{ k, island, base:
// the job's tally when drawn, done }]; boards = boards finished ever; drawn = boards drawn ever; opened = presents opened ever
// (boards - opened = boxes waiting by the door); gifts = the present-only things owned, tint = { gift: colour }; seen = { kind:
// the last day it was on a board }.
export const newToday = () => ({ day: '', jobs: [], boards: 0, drawn: 0, opened: 0, gifts: [], tint: {}, seen: {} });
// The tally (phase 7): how many times each thing has been done, ever, counted inside the rules that do it; a job is done when
// its count goes past where it stood when the board was drawn (todaysim.js jobDone). Never read for anything else.
export const TALLY = ['plant', 'water', 'harvest', 'fruit', 'bed', 'toys', 'cook', 'dishes', 'bath', 'laundry',
  'horse-hay', 'horse-treat', 'horse-water', 'horse-brush', 'horse-wash', 'horse-muck', 'ride', 'help', 'buy', 'place',
  'bug-home', 'bug-stable'];   // phase 8: a bug caught on Home Isle, on Stable Isle (booksim.js)
export function bump(state, k, n = 1) {
  if (!n) return;
  if (!state.tally || typeof state.tally !== 'object') state.tally = {};
  state.tally[k] = (state.tally[k] || 0) + n;
}
// The café (cafesim.js): an empty pot, nobody wearing anything, a clear ceiling.
export const newCafe = () => ({ pot: [], dish: null, day: 0, wears: {}, burps: [], paid: 0 });
// The whale (whalesim.js): an empty paw, nothing carried in.
export const newWhale = () => ({ paw: null, in: {}, paid: 0 });
// The press house (presssim.js): an empty press, no paper anywhere.
export const newPress = () => ({ bed: [], jumps: 0, sheet: null, on: {}, paid: 0 });
// A friend's visit (visitsim.js): nobody has come yet.
export const newVisit = () => ({ n: 0, day: 0, who: null, scene: null, here: false, inside: false, joined: false });
function readVisit(v, day, T) {                        // a friend and a scene the game knows, or none; the count alone is kept
  const out = newVisit();
  if (!isObj(v)) return out;
  out.n = whole(v.n, 0) ?? 0;
  const known = v.who === 'horse' ? v.scene === 'window' : T.VILLAGE.RESIDENTS.includes(v.who) && v.scene !== 'window' && T.VISIT.SCENES.includes(v.scene);
  if (!known || !Number.isInteger(v.day) || v.day < 1 || v.day > day) return out;
  return { ...out, day: v.day, who: v.who, scene: v.scene, here: v.here === true, inside: v.inside === true, joined: v.joined === true };
}
// The reef (reefsim.js): nothing down yet.
export const newReef = () => ({ wait: [], boat: [], pieces: [] });
// Known shapes, materials and colours only, one piece to a spot. A save from before the reef (no `reef` at all) gets a piece for each
// present opened so far, by what that child has done most, so nothing they did is left out. today and tally are read before this.
function readReef(v, out, T) {
  const D = T.REEF, R = newReef(), waiting = out.today.boards - out.today.opened, kinds = Object.keys(D.SHAPE);
  const pairs = new Set(kinds.map((k) => D.SHAPE[k] + D.MATERIAL[TODAY_JOBS[k].island]));
  if (!isObj(v)) {
    const done = kinds.filter((k) => out.tally[k]).sort((a, b) => out.tally[b] - out.tally[a]), from = done.length ? done.slice(0, 8) : D.PLAIN;
    for (let i = 0; i < Math.min(out.today.opened, D.RISE); i++) { const k = from[i % from.length]; R.pieces.push({ s: D.SHAPE[k], m: D.MATERIAL[TODAY_JOBS[k].island], c: (i * 5 + Math.floor(i / 6) + out.hearts) % D.COLOURS, at: REEF.spots[i].id }); }
    R.wait = Array.from({ length: Math.min(waiting, D.MAX - R.pieces.length) }, () => []);
    return R;
  }
  const piece = (p) => (isObj(p) && pairs.has(p.s + p.m) && Number.isInteger(p.c) && p.c >= 0 && p.c < D.COLOURS ? { s: p.s, m: p.m, c: p.c, at: null } : null);
  const spots = new Set(REEF.spots.map((q) => q.id));
  if (Array.isArray(v.pieces)) for (const p of v.pieces.slice(0, D.MAX)) { const q = piece(p); if (!q) continue; if (p.at === 'sea') q.at = 'sea'; else if (spots.delete(p.at)) q.at = p.at; R.pieces.push(q); }   // a second piece on one spot lies on the beach
  if (Array.isArray(v.boat)) R.boat = v.boat.map(piece).filter(Boolean).slice(0, D.MAX - R.pieces.length);
  if (Array.isArray(v.wait)) R.wait = v.wait.filter(Array.isArray).map((ks) => [...new Set(ks)].filter((k) => Object.hasOwn(D.SHAPE, k)).slice(0, 3));
  const room = D.MAX - R.pieces.length - R.boat.length;
  while (R.wait.length < Math.min(waiting, room)) R.wait.push([]);   // a present still to open always has its coral
  R.wait.length = Math.min(R.wait.length, Math.max(0, room));
  return R;
}
// The story (storysim.js): no letter opened yet.
export const newStory = () => ({ ch: null, beat: 0, got: [], picks: {}, ate: null, done: [], turned: 0, by: null, read: null });
function readStory(v, day, T) {                        // known chapters only; one under way keeps its place
  const out = newStory();
  if (!isObj(v)) return out;
  if (['listen', 'sound', 'read', 'story'].includes(v.read)) out.read = v.read;
  if (Array.isArray(v.done)) out.done = CHAPTERS.filter((c) => v.done.includes(c.id)).map((c) => c.id);
  if (out.done.includes(v.by) && Number.isInteger(v.turned) && v.turned >= 1 && v.turned <= day) { out.turned = v.turned; out.by = v.by; }
  const c = CHAPTERS.find((x) => x.id === v.ch && !out.done.includes(x.id)), beat = c && Number.isInteger(v.beat) ? c.beats[v.beat] : null;
  if (beat) {
    out.ch = c.id; out.beat = v.beat;
    const ids = beat.jobs.map((j) => j.id), has = (id) => Array.isArray(v.got) && v.got.includes(id);
    out.got = beat.any ? ids.filter(has) : ids.slice(0, ids.filter((id, i) => ids.slice(0, i + 1).every(has)).length);   // one after another: no gaps
    if (out.got.length === ids.length) out.got.pop();   // all done would have moved on: the last one is to do again, never stuck
    if (Array.isArray(v.ate) && v.ate.length >= T.CAFE.MIN && v.ate.length <= T.CAFE.MAX && v.ate.every((k) => ITEMS.includes(k))) out.ate = [...v.ate];
  }
  for (const x of CHAPTERS) for (const j of x.beats.flatMap((b) => b.jobs)) {
    const k = isObj(v.picks) && isObj(v.picks[x.id]) ? v.picks[x.id][j.id] : null;
    if (j.pick && j.pick.includes(k)) out.picks[x.id] = { ...out.picks[x.id], [j.id]: k };
  }
  return out;
}
// Critter Village (phase 5): nobody has moved in yet (the first resident does on the first visit, critsim.js arrive).
export const newVillage = () => ({ residents: {}, bag: [], placed: [], placedOnce: [] });   // bag: the furniture bought at the swap stall (slice 2);
// placed: [{ id, sq, a }] what stands on which floor square, turned a quarter-turns (slice 4); placedOnce: pieces ever placed (paid once)

// ------------------------------------------------------------------ the horse's coat --
// One horse per child, on Stable Isle. The first time the child meets it they choose its coat (a row of
// colour icons); the save keeps the id, and the colours for each id are horse.js HORSE_VIS.coats.
export const COATS = ['chestnut', 'bay', 'grey', 'black', 'palomino', 'pinto'];
// Returns true when the coat was set: a known coat, and none chosen yet (the picker comes once).
export function chooseCoat(state, id) {
  if (state.horse.coat || !COATS.includes(id)) return false;
  state.horse.coat = id;
  return true;
}
// The saddle colours (phase 4): chosen once at the saddle stand when the bond reaches TUNING.HORSE.SADDLE_BOND
// (horsesim.js chooseSaddle); the save keeps the id, the colours for each id are horse.js HORSE_VIS.saddles.
export const SADDLES = ['red', 'blue', 'green', 'purple'];
// The bunting colours for the yard (phase 4), opened in this order, one for every TUNING.HORSE.ROSETTES_PER_BUNTING
// rosettes (ridesim.js buntingOpen); the save keeps the id, the colours for each id are stableprops.js STABLE_VIS.bunting.
export const BUNTING = ['red', 'yellow', 'blue', 'rainbow'];
// The ways to look after the horse (the rules are horsesim.js; the list is here because the save reads it).
export const CARES = ['hay', 'treat', 'water', 'brush', 'wash', 'muck'];   // wash and muck: phase 4

// ------------------------------------------------------------------ the house --
// The house's state (the rules are housesim.js; the shape is here because the save and sleep read it):
//   bed: blanket, pillow and teddy steps done since the last sleep (BED_STEPS = made); toys: { toyId: floor spot }
//   for each toy out of its tub (none = all tidy); dishes in the sink; meal: a recipe served on the table or null;
//   pj: pyjamas on; dark: the lamp is off; done: { chore: the day its heart was last given } for the once-a-day ones.
// Mess comes from play, never from absence: sleeping in the bed unmakes it, tipping the tubs out puts the toys on
// the floor, eating a meal puts dishes in the sink. Nothing else ever makes the house messier.
export const CHORES = ['bed', 'toys', 'pyjamas', 'story', 'lamp', 'bath', 'teeth', 'paws', 'sweep', 'wash-clothes', 'fold', 'nap', 'jigsaw'];   // chores paid once a day (house.done); bath, teeth, paws (washed at the basin), sweep (the prints), wash-clothes and fold (the laundry), nap and jigsaw (the living room) are phase 3b's
export const newHouse = () => ({ bed: 0, toys: {}, dishes: 0, meal: null, pj: false, dark: false, done: {}, muddy: false, prints: [], laundry: newLaundry() });
// The laundry (phase 3b): basket = kinds waiting to be washed; washer = { items, washed } once loaded, null when empty;
// airer = [{ k, dry }] hung up (a sleep dries them). Each kind of TUNING.HOUSE.LAUNDRY is in at most one of these at a time.
export const newLaundry = () => ({ basket: [], washer: null, airer: [] });
const inLaundry = (L, k) => L.basket.includes(k) || (L.washer && L.washer.items.includes(k)) || L.airer.some((a) => a.k === k);
// An upstairs room is open at its hearts (a threshold, never spent), and for good if it was open before the numbers went up:
// state.rooms, filled once by migrate() from a save of the first public version (v10 or older).
const ROOMS_V10 = { bath: 10, laundry: 20, living: 30 };
export const roomOpen = (state, room, T = TUNING) => state.hearts >= T.HOUSE.ROOM_HEARTS[room] || !!state.rooms?.includes(room);
// A thing used in play goes in the laundry basket: only once the laundry room is open (before that the house simply has
// enough), and never a kind already somewhere in the basket, the washer or on the airer. Returns true when it went in.
export function soil(state, k, T = TUNING) {
  if (!state.house || !roomOpen(state, 'laundry', T) || !T.HOUSE.LAUNDRY.includes(k)) return false;
  const L = state.house.laundry;
  if (inLaundry(L, k)) return false;
  L.basket.push(k);
  return true;
}
// The floors a paw print can be on (house.prints[].f).
export const PRINT_FLOORS = ['house', 'upstairs'];

// Is this a good place for a fruit to lie: on the island, clear of every solid prop and the
// shore (so the cat can stand on it), off the basket and door spots, not on another fruit.
export function spotOk(x, z, layout = LAYOUT, T = TUNING, taken = []) {
  if (Math.hypot(x, z) > walkR(Math.atan2(z, x), T) - T.FRUIT_MARGIN) return false;
  for (const p of layout) {
    const d = Math.hypot(x - p.x, z - p.z);
    if (p.solid && d < p.r + T.CAT_R + T.FRUIT_MARGIN) return false;
    if (p.act && !p.solid && d < 1.3) return false;
  }
  return !taken.some((o) => Math.hypot(x - o.x, z - o.z) < T.FRUIT_SPACING);
}

// Where do `count` fruit fall from this tree? rnd() is 0..1. Every spot passes spotOk; if the ring
// round the trunk has no room the fruit simply spills a little further, and failing that it is skipped.
export function dropSpots(tree, count, rnd, layout = LAYOUT, T = TUNING, ground = []) {
  const out = [], taken = [...ground], base = rnd() * Math.PI * 2;
  for (let i = 0; i < count; i++) {
    let spot = null;
    for (let tries = 0; tries < 60 && !spot; tries++) {
      const a = base + (i / count) * Math.PI * 2 + (rnd() - 0.5) * 1.0 + tries * 0.37;
      const reach = T.FRUIT_RING[0] + (T.FRUIT_RING[1] - T.FRUIT_RING[0]) * rnd() + Math.floor(tries / 20) * 1.2;
      const x = tree.x + Math.cos(a) * reach, z = tree.z + Math.sin(a) * reach;
      if (spotOk(x, z, layout, T, taken)) spot = { x, z };
    }
    if (spot) { out.push(spot); taken.push(spot); }
  }
  return out;
}

// The action at a fruit tree: a full tree goes bare and drops 1-3 fruit (added to the ground).
// A bare tree returns null. Returns the new fruit [{ k, x, z }].
export function shakeTree(state, tree, rnd, layout = LAYOUT, T = TUNING) {
  if (state.trees[tree.id] !== 'full') return null;
  state.trees[tree.id] = 'bare';
  const count = T.FRUIT_MIN + Math.floor(rnd() * (T.FRUIT_MAX - T.FRUIT_MIN + 1));
  const drops = dropSpots(tree, Math.min(count, T.FRUIT_MAX), rnd, layout, T, state.ground).map((s) => ({ k: tree.fruit, x: s.x, z: s.z }));
  state.ground.push(...drops);
  return drops;
}

// ------------------------------------------------------------------ the garden --
// state.garden[squareId] is 'empty' or { crop, stage, watered }. Stages run 0 (seed) to GROW_STAGES - 1 (grown).
// Nothing here knows the time of day: a crop moves only when the child sleeps (sleep, below).
export const isGrown = (sq) => !!sq && sq !== 'empty' && sq.stage >= TUNING.GROW_STAGES - 1;

// Plant a seed in an empty square. Returns false (and changes nothing) for an unknown square or crop,
// or a square that already has something in it.
export function plantSeed(state, id, crop) {
  if (!CROPS.includes(crop) || state.garden[id] !== 'empty') return false;
  state.garden[id] = { crop, stage: 0, watered: false };
  bump(state, 'plant');
  return true;
}

// Water a planted, dry square that is not yet grown. Returns false (and changes nothing) otherwise:
// an empty square has nothing to drink, a watered one is not thirsty, a grown crop only waits to be picked.
export function waterSquare(state, id) {
  const sq = state.garden[id];
  if (!sq || sq === 'empty' || sq.watered || isGrown(sq)) return false;
  sq.watered = true;
  bump(state, 'water');
  return true;
}

// Pick a grown crop: it goes into the pocket as its own kind (stacking like fruit) and the square is
// empty soil again. A full pocket changes nothing: the crop stays planted. Returns { ok, crop, why }.
export function harvestSquare(state, id, slots, T = TUNING) {
  const sq = state.garden[id];
  if (!isGrown(sq)) return { ok: false, why: 'not grown' };
  const next = pocketAdd(state.pocket, sq.crop, slots, T);
  if (!next) return { ok: false, why: 'full' };
  state.pocket = next;
  state.garden[id] = 'empty';
  bump(state, 'harvest');
  return { ok: true, crop: sq.crop };
}

// Pocket: [{ k, n }] slots, same kind stacking up to STACK in one slot.
export const slotsFor = (level, T = TUNING) => T.POCKET_SLOTS_BY_LEVEL[level] || T.POCKET_SLOTS_DEFAULT;
export const pocketCount = (pocket) => pocket.reduce((n, s) => n + s.n, 0);
// Returns the pocket with one more `kind`, or null when it does not fit (every slot full or taken).
export function pocketAdd(pocket, kind, slots, T = TUNING) {
  const next = pocket.map((s) => ({ ...s }));
  const room = next.find((s) => s.k === kind && s.n < T.STACK);
  if (room) { room.n++; return next; }
  if (next.length < slots) { next.push({ k: kind, n: 1 }); return next; }
  return null;
}

// The cat at (x, z) picks up every landed fruit within PICKUP_R, nearest first, while the pocket has room.
// can(f) lets the game hold back a fruit still falling. Returns { got: [fruit], full: a fruit was in reach but did not fit }.
export function pickUp(state, x, z, slots, T = TUNING, can = () => true) {
  const near = state.ground.filter((f) => can(f) && Math.hypot(f.x - x, f.z - z) <= T.PICKUP_R)
    .sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
  const got = []; let full = false;
  for (const f of near) {
    const np = pocketAdd(state.pocket, f.k, slots, T);
    if (!np) { full = true; continue; }
    state.pocket = np;
    state.ground.splice(state.ground.indexOf(f), 1);
    got.push(f);
  }
  bump(state, 'fruit', got.length);
  return { got, full };
}

// The places that open by hearts, and the ones open now whose opening the child has not been shown yet (opengame.js shows each
// once), nearest number first.
// The reef opens by its corals, never by hearts: risen() is the one place that says whether it is an island.
export const OPENINGS = ['stable', 'village', 'games', 'bath', 'laundry', 'living', 'reef'];
export const risen = (state, T = TUNING) => (state.reef ? state.reef.pieces.length : 0) >= T.REEF.RISE;
export const openAt = (id, T = TUNING) => T.ISLAND_HEARTS[id] ?? T.HOUSE.ROOM_HEARTS[id] ?? Infinity;
export const openingsDue = (state, T = TUNING) => OPENINGS.filter((id) => !state.opened.includes(id) && (id === 'reef' ? risen(state, T) : state.hearts >= openAt(id, T))).sort((a, b) => openAt(a, T) - openAt(b, T));
export function noteOpened(state, id) { if (OPENINGS.includes(id) && !state.opened.includes(id)) state.opened.push(id); return state; }

// The house basket: the action at it empties the whole pocket in. Every item is kept in the basket
// (it feeds the horses and the requests in later phases). The first of each kind that day gives HEARTS_PER_KIND hearts, the one
// currency; more of the same kind are welcome and give none until after a sleep. Returns { items, hearts } for what moved.
export function emptyPocket(state, T = TUNING) {
  let items = 0;
  if (state.paid.day !== state.day) state.paid = { day: state.day, kinds: [] };
  const fresh = [...new Set(state.pocket.map((s) => s.k))].filter((k) => !state.paid.kinds.includes(k));
  state.paid.kinds.push(...fresh);
  for (const s of state.pocket) { state.basket[s.k] = (state.basket[s.k] || 0) + s.n; items += s.n; }
  state.pocket = [];
  const hearts = fresh.length * T.HEARTS_PER_KIND;
  state.hearts += hearts;
  return { items, hearts };
}

// Lines that come in several wordings take turns, 1, 2, 3, 1..., so the same one never plays
// twice in a row (all three basket and sleep lines, alternating).
export const nextVariant = (prev, count) => (prev % count) + 1;

// Sleep = the next day. Time moves only by sleeping, never by the clock on the wall: the day goes
// up by one and every bare fruit tree fills again. Every WATERED crop moves up one stage and is dry
// again; one that was not watered simply waits as it is (nothing ever wilts or dies, so a missed day
// costs nothing), and a grown crop stays grown. Fruit on the ground, the pocket, the basket and the
// hearts stay exactly as they were.
export function sleep(state, T = TUNING) {
  state.day++;
  if (state.visit) state.visit.here = false;   // a friend who came to stay has gone home by the morning
  state.paid = { day: 0, kinds: [] };   // a new day: the basket pays for every kind again
  for (const id of Object.keys(state.trees)) state.trees[id] = 'full';
  for (const sq of Object.values(state.garden || {})) {
    if (sq === 'empty' || !sq.watered) continue;
    if (sq.stage < T.GROW_STAGES - 1) sq.stage++;
    sq.watered = false;
  }
  if (state.house) {
    if (state.house.pj) { soil(state, 'pyjamas', T); soil(state, 'nightcap', T); }   // slept in them: to the laundry basket (once it is open)
    for (const a of state.house.laundry.airer) a.dry = true;                         // the washing on the airer dries overnight, never by the clock
    state.house.bed = 0; state.house.pj = false; state.house.dark = false;           // slept in: the bed wants making; morning: pyjamas off, the lamp on
  }
  return state.day;
}

// ------------------------------------------------------------------ the boat --
// Islands open by hearts, never by skill or waiting. Hearts are a threshold: the boat spends none, and an
// island once reached stays open (state.reached). Home is always open. open = a grown-up turned on "Open every level"
// for this child (shared/settings.js): every island sails, and still no heart is spent.
export function canSail(state, to, T = TUNING, open = false) {
  if (!ISLANDS[to] || ISLANDS[to].indoor) return false;
  return to === 'home' || open || !!state.reached?.[to] || (to === 'reef' ? risen(state, T) : state.hearts >= (T.ISLAND_HEARTS[to] ?? Infinity));
}

// The action at a dock: sail to island `to`. Refused (false, nothing changed) while it is closed. Otherwise
// the island is marked reached, and the cat steps off at its start point (cat null = the island's START).
export function sailTo(state, to, T = TUNING, open = false) {
  if (!canSail(state, to, T, open)) return false;
  if (to !== 'home') state.reached[to] = true;
  state.island = to;
  if (to !== 'home' && state.visit) state.visit.here = false;   // and goes home when the cat sails off
  state.cat = null;
  return true;
}

// ------------------------------------------------------------------ the save blob (v6) --
// Everything per child lives in one object under profiles.setGameData('village', blob):
//   { v: 6, day, hearts, pocket: [{ k, n }], basket: { kind: n }, trees: { id: 'full' | 'bare' },
//     ground: [{ k, x, z }], island: 'home' | 'stable' | 'house', cat: { x, z } | null,
//     garden: { squareId: 'empty' | { crop, stage, watered } }, reached: { islandId: true },
//     horse: { coat: id | null, bond: 0..bondMax, care: { kind: the day it was last done }, stall: { dirty, piles: [id] }, saddle: id | null,
//       rosettes: n, rosetteDay: the day the last rosette was won (0 = never), bunting: id | null },
//     house: { bed, toys: { toyId: spot }, dishes, meal, pj, dark, done: { chore: day }, muddy, prints: [{ f, x, z }],
//       laundry: { basket: [kind], washer: { items: [kind], washed } | null, airer: [{ k, dry }] } } }
// v2 added the garden (phase 1) and let crops be pocket and basket kinds; v3 added the islands reached by
// boat and the horse (phase 2); v4 the house (phase 3); v5 muddy paws, their prints and the laundry (phase 3b); v6 the stall's muck-out, the saddle and the rosettes from the trail ride (phase 4: a v1 to v5 blob has a clean stall, no saddle, no rosettes, no bunting). A v1 to v4 blob migrates to v4 with empty beds (v1), no
// island reached, a horse with no coat, bond or care (v1, v2), a house with the bed unmade, the toys in their tubs
// and an empty sink (v4: clean paws and no prints), and everything else kept. It will grow for months, so every field is read defensively and
// migrate() is the only door in: it takes any older, missing or damaged blob to a valid v5 and never
// throws. A field that makes no sense falls back to its default (a damaged square is empty soil); the
// rest of the blob is kept. A missing blob is a fresh island.
// v7 (phase 5) adds Critter Village: village: { residents: { castId: { friend, req: { k, n, got, and?: { k, n, got } } | null, doneDay, wish } },
// bag: [furnitureId], placed: [{ id, sq, a }], placedOnce: [furnitureId] } (req.and: a second thing, year 1-2; placed: slice 4);
// a v1 to v6 blob has nobody moved in (the first resident moves in on the first visit).
// v8 (phase 6) adds Games Isle: games: { day: { gameId: the day its first-round heart was paid }, done: { gameId: rounds finished } };
// a v1 to v7 blob has played nothing.
// v9 (phase 7) adds today's jobs and the tally: today: { day: 'YYYY-MM-DD' | '', jobs: [{ k, island, base, done }], boards,
// drawn, opened, gifts: [id], tint: { id: n }, seen: { kind: day } }, tally: { counter: n } (TALLY); a v1 to v8 blob has no board (the
// game draws one at the next load) and an empty tally.
// v10 (phase 8) adds the picture book: book: { bugs: { id: n }, fish: { id: n }, garden: { id: n }, friends: { id: 1 } } (bookIds), bookOpened,
// bookPaid: [page], and the tally's bug-home and bug-stable. A blob with no `book` (v1 to v9) is back-filled once: the Garden page from the
// crop and fruit kinds in the basket and the pocket now, the Friends page from the residents moved in and the horse once its coat is
// chosen, each at 1 and paying nothing; Bugs and Fish start empty. A blob with a `book` is read as it is (never back-filled again).
// v11 adds paid: { day, kinds: [thing] }, the kinds the basket has paid a heart for that day; a v1 to v10 blob has none paid. And
// opened: [placeId], the islands and rooms whose opening has been shown; a v1 to v10 blob has seen every place its hearts already open.
// And rooms: [roomId], the rooms upstairs a v1 to v10 blob had open at the lower numbers of its day: they stay open (roomOpen).
export const SAVE_VERSION = 11;
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const whole = (v, min, max = Infinity) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.floor(v))) : null);
const count = (v) => (typeof v === 'number' && Number.isFinite(v) && v >= 1 ? Math.floor(v) : null);   // a quantity: 1 or more, else not an item
const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

// One saved garden square: 'empty', or a known crop at a stage in range; anything else is empty soil.
// A watered flag only means something on a crop that is still growing.
function squareOf(v, T) {
  if (!isObj(v) || !CROPS.includes(v.crop) || !Number.isInteger(v.stage) || v.stage < 0 || v.stage >= T.GROW_STAGES) return 'empty';
  return { crop: v.crop, stage: v.stage, watered: v.watered === true && v.stage < T.GROW_STAGES - 1 };
}

export function migrate(data, layout = LAYOUT, T = TUNING) {
  const out = newState(layout);
  if (!isObj(data)) return out;                       // undefined, null, a string, an array: a fresh island
  out.day = whole(data.day, 1) ?? 1;
  out.hearts = whole(data.hearts, 0) ?? 0;
  if (Array.isArray(data.pocket)) {
    out.pocket = data.pocket.filter((s) => isObj(s) && ITEMS.includes(s.k) && count(s.n) !== null)
      .map((s) => ({ k: s.k, n: Math.min(T.STACK, count(s.n)) }));
  }
  if (isObj(data.basket)) {
    for (const k of ITEMS) { const n = count(data.basket[k]); if (n !== null) out.basket[k] = n; }
  }
  const older = Number.isInteger(data.v) && data.v < 11, rooms = Array.isArray(data.rooms) ? data.rooms : [];
  out.rooms = Object.keys(ROOMS_V10).filter((id) => (older ? out.hearts >= ROOMS_V10[id] : rooms.includes(id)));
  out.opened = OPENINGS.filter((id) => (Array.isArray(data.opened) ? data.opened : openingsDue(out, T)).includes(id) || out.rooms.includes(id));
  if (isObj(data.paid) && data.paid.day === out.day && Array.isArray(data.paid.kinds)) out.paid = { day: out.day, kinds: ITEMS.filter((k) => data.paid.kinds.includes(k)) };
  if (isObj(data.garden)) for (const id of Object.keys(out.garden)) out.garden[id] = squareOf(data.garden[id], T);   // a v1 blob has none: empty beds
  if (isObj(data.trees)) for (const id of Object.keys(out.trees)) if (data.trees[id] === 'bare') out.trees[id] = 'bare';
  if (Array.isArray(data.ground)) {
    for (const f of data.ground.slice(0, T.GROUND_MAX)) {
      if (!isObj(f) || !FRUITS.includes(f.k) || num(f.x) === null || num(f.z) === null) continue;
      const p = settle(f.x, f.z, layout, T);          // a fruit left where a prop now stands is moved out, never lost
      out.ground.push({ k: f.k, x: p.x, z: p.z });
    }
  }
  if (isObj(data.reached)) for (const id of Object.keys(ISLANDS)) if (id !== 'home' && !ISLANDS[id].indoor && data.reached[id] === true) out.reached[id] = true;
  if (typeof data.island === 'string' && ISLANDS[data.island]) out.island = data.island;
  if (out.island !== 'home' && !ISLANDS[out.island].indoor) out.reached[out.island] = true;   // standing on it is proof enough: never stranded by a damaged field
  if (isObj(data.cat) && num(data.cat.x) !== null && num(data.cat.z) !== null) {
    const isl = ISLANDS[out.island];                 // an island re-laid since the save: the cat is moved onto walkable ground of the island it is on
    out.cat = settle(data.cat.x, data.cat.z, isl.layout, tuningFor(isl));
  }
  if (isObj(data.horse)) {                             // v1 and v2 have no horse: no coat chosen, no bond, no care yet
    const h = data.horse;
    if (COATS.includes(h.coat)) out.horse.coat = h.coat;
    out.horse.bond = whole(h.bond, 0, T.HORSE.BOND_HEARTS * T.HORSE.BOND_PER_HEART) ?? 0;
    // care[kind] = the day it was last done: a whole day, never after today (a later day would read as done on that day)
    if (isObj(h.care)) for (const k of CARES) if (Number.isInteger(h.care[k]) && h.care[k] >= 1 && h.care[k] <= out.day) out.horse.care[k] = h.care[k];
    // the muck-out (v6): dirty piles still to shovel, by id, each once; a clean stall has none (v1 to v5: clean)
    if (isObj(h.stall) && h.stall.dirty === true) {
      const ids = Array.isArray(h.stall.piles) ? h.stall.piles : [];
      out.horse.stall = { dirty: true, piles: [...Array(T.HORSE.MUCK_PILES).keys()].filter((i) => ids.includes(i)) };
    }
    if (SADDLES.includes(h.saddle)) out.horse.saddle = h.saddle;   // the saddle (v6): a known colour, chosen once, kept whatever the bond reads (v1 to v5: none)
    out.horse.rosettes = whole(h.rosettes, 0) ?? 0;   // rosettes from the trail ride (v6; v1 to v5: none). Only ever go up
    if (Number.isInteger(h.rosetteDay) && h.rosetteDay >= 1 && h.rosetteDay <= out.day && out.horse.rosettes > 0) out.horse.rosetteDay = h.rosetteDay;   // the day the last was won: never after today, and none without a rosette
    if (BUNTING.includes(h.bunting)) out.horse.bunting = h.bunting;   // the yard's bunting (v6): a known colour, kept whatever the rosettes read, as the saddle is (v1 to v5: none)
  }
  if (isObj(data.house)) {                             // v1 to v3 have no house: the bed unmade, every toy in its tub, an empty sink
    const h = data.house, H = out.house, HT = T.HOUSE;
    H.bed = whole(h.bed, 0, HT.BED_STEPS) ?? 0;
    if (isObj(h.toys)) {
      for (const toy of HT.TOYS) {                     // a toy on a known floor spot no other toy has; anything else is back in its tub
        const at = h.toys[toy.id];
        if (Number.isInteger(at) && at >= 0 && at < HOUSE.toySpots.length && !Object.values(H.toys).includes(at)) H.toys[toy.id] = at;
      }
    }
    H.dishes = whole(h.dishes, 0, HT.DISH_MAX) ?? 0;
    if (Object.hasOwn(HT.RECIPES, h.meal)) H.meal = h.meal;
    H.pj = h.pj === true;
    H.dark = h.dark === true;
    if (isObj(h.done)) for (const k of CHORES) if (Number.isInteger(h.done[k]) && h.done[k] >= 1 && h.done[k] <= out.day) H.done[k] = h.done[k];
    H.muddy = h.muddy === true;                        // v4 has none: clean paws
    if (Array.isArray(h.prints)) {                     // a print on a known floor, inside its room; at most PRINTS_MAX
      for (const pr of h.prints) {
        if (H.prints.length >= HT.PRINTS_MAX) break;
        if (!isObj(pr) || !PRINT_FLOORS.includes(pr.f) || num(pr.x) === null || num(pr.z) === null) continue;
        const R = ISLANDS[pr.f].shape.ROOM;
        if (pr.x < R.x0 || pr.x > R.x1 || pr.z < R.z0 || pr.z > R.z1) continue;
        H.prints.push({ f: pr.f, x: pr.x, z: pr.z });
      }
    }
    if (isObj(h.laundry)) {                            // v5 saves from before the laundry have none: an empty basket, washer and airer
      const l = h.laundry, L = H.laundry, kind = (k) => HT.LAUNDRY.includes(k) && !inLaundry(L, k);
      if (Array.isArray(l.basket)) for (const k of l.basket) if (kind(k)) L.basket.push(k);
      if (isObj(l.washer) && Array.isArray(l.washer.items)) {
        const items = l.washer.items.filter((k, i, a) => HT.LAUNDRY.includes(k) && a.indexOf(k) === i && !L.basket.includes(k));
        if (items.length) L.washer = { items, washed: l.washer.washed === true };
      }
      if (Array.isArray(l.airer)) for (const a of l.airer) if (isObj(a) && kind(a.k)) L.airer.push({ k: a.k, dry: a.dry === true });
    }
  }
  if (isObj(data.village) && isObj(data.village.residents)) {   // v1 to v6 have none: nobody has moved in yet
    const VT = T.VILLAGE;
    for (const id of VT.RESIDENTS) {                    // a known critter only; its fields read one by one
      const r = data.village.residents[id];
      if (!isObj(r)) continue;
      const res = { friend: whole(r.friend, 0, VT.FRIEND_MAX) ?? 0, req: null, doneDay: 0, wish: whole(r.wish, 0, (VT.WISHES[id] || []).length - 1) ?? 0 };
      const q = r.req;                                  // an open request: a known thing, how many, how many handed in so far (fewer than all)
      if (Number.isInteger(r.asked) && r.asked > 0) res.asked = Math.min(r.asked, 9999);
      const kept = Array.isArray(r.kept) ? r.kept.filter((k) => ITEMS.includes(k)).slice(-VT.KEEP) : [];
      if (kept.length) res.kept = kept;
      if (isObj(q) && (ITEMS.includes(q.k) || VT.ODD[q.k]) && count(q.n) !== null) {
        const n = Math.min(count(q.n), 9), a = q.and;   // a.: a second thing (year 1-2), another kind; the two are never both full
        if (isObj(a) && ITEMS.includes(q.k) && ITEMS.includes(a.k) && a.k !== q.k && count(a.n) !== null) {
          const n2 = Math.min(count(a.n), 9), got = whole(q.got, 0, n) ?? 0;
          res.req = { k: q.k, n, got, and: { k: a.k, n: n2, got: whole(a.got, 0, got >= n ? n2 - 1 : n2) ?? 0 } };
        } else res.req = { k: q.k, n, got: whole(q.got, 0, n - 1) ?? 0 };
      }
      if (Number.isInteger(r.doneDay) && r.doneDay >= 1 && r.doneDay <= out.day) res.doneDay = r.doneDay;   // never after today
      out.village.residents[id] = res;
    }
  }
  if (isObj(data.village) && Array.isArray(data.village.bag)) {   // the furniture bag (slice 2): known pieces, each once
    for (const id of data.village.bag) if (T.VILLAGE.FURNITURE.includes(id) && !out.village.bag.includes(id)) out.village.bag.push(id);
  }
  if (isObj(data.village) && Array.isArray(data.village.placed)) {   // decorating (slice 4): a piece from the bag on a known square, each piece and square once
    const V = out.village, squares = DECOR_SQUARES.map((q) => q.id);
    for (const p of data.village.placed) {
      if (!isObj(p) || !V.bag.includes(p.id) || !squares.includes(p.sq) || V.placed.some((x) => x.id === p.id || x.sq === p.sq)) continue;
      V.placed.push({ id: p.id, sq: p.sq, a: whole(p.a, 0, 3) ?? 0 });
    }
  }
  if (isObj(data.village) && Array.isArray(data.village.placedOnce)) {
    for (const id of data.village.placedOnce) if (out.village.bag.includes(id) && !out.village.placedOnce.includes(id)) out.village.placedOnce.push(id);
  }
  for (const p of out.village.placed) if (!out.village.placedOnce.includes(p.id)) out.village.placedOnce.push(p.id);   // standing in a room = placed once
  if (isObj(data.cafe)) {                              // the café: known things only, each field on its own
    const c = data.cafe, O = out.cafe, CT = T.CAFE, known = (d) => Array.isArray(d) && d.length >= CT.MIN && d.length <= CT.MAX && d.every((k) => ITEMS.includes(k));
    if (Array.isArray(c.pot)) O.pot = c.pot.filter((k) => ITEMS.includes(k)).slice(0, CT.MAX);
    if (known(c.dish)) { O.dish = [...c.dish]; O.pot = []; }
    const past = (d) => (Number.isInteger(d) && d >= 1 && d <= out.day ? d : 0);   // never after today
    O.day = past(c.day);
    if (O.day && isObj(c.wears)) for (const id of ['cat', ...T.VILLAGE.RESIDENTS]) if (known(c.wears[id])) O.wears[id] = [...c.wears[id]];
    if (Array.isArray(c.burps)) O.burps = c.burps.filter(known).slice(-CT.BURPS).map((d) => [...d]);
    O.paid = past(c.paid);
  }
  if (isObj(data.whale)) {                             // the whale: known things, never after today
    const past = (d) => Number.isInteger(d) && d >= 1 && d <= out.day;
    if (T.WHALE.THINGS.includes(data.whale.paw)) out.whale.paw = data.whale.paw;
    if (isObj(data.whale.in)) for (const k of T.WHALE.THINGS) if (past(data.whale.in[k])) out.whale.in[k] = data.whale.in[k];
    if (past(data.whale.paid)) out.whale.paid = data.whale.paid;
  }
  if (isObj(data.press)) {                             // the press house: known things only, each field on its own
    const d = data.press, O = out.press, PT = T.PRESS, pair = (s) => Array.isArray(s) && s.length === PT.BED && s.every((k) => PT.THINGS.includes(k));
    if (pair(d.sheet)) O.sheet = [...d.sheet];
    else if (Array.isArray(d.bed)) { O.bed = d.bed.filter((k) => PT.THINGS.includes(k)).slice(0, PT.BED); if (O.bed.length === PT.BED && Number.isInteger(d.jumps) && d.jumps > 0 && d.jumps < PT.JUMPS) O.jumps = d.jumps; }
    if (isObj(d.on)) for (const k of PT.PLACES) if (pair(d.on[k])) O.on[k] = [...d.on[k]];
    if (Number.isInteger(d.paid) && d.paid >= 1 && d.paid <= out.day) O.paid = d.paid;
  }
  out.visit = readVisit(data.visit, out.day, T);
  out.story = readStory(data.story, out.day, T);
  if (isObj(data.games)) {                             // Games Isle (v8; v1 to v7: nothing played): known games only, each field on its own
    const g = data.games;
    for (const id of GAMES) {
      if (isObj(g.day) && Number.isInteger(g.day[id]) && g.day[id] >= 1 && g.day[id] <= out.day) out.games.day[id] = g.day[id];   // never after today
      const n = isObj(g.done) ? whole(g.done[id], 0) : null;
      if (n) out.games.done[id] = n;
      const z = isObj(g.size) ? whole(g.size[id], 0) : null;
      if (z) out.games.size[id] = Math.min(z, T.GAMES[id.toUpperCase()].SIZES.length - 1);   // how far the game has grown with the child
    }
    for (const id of Object.keys(out.games.day)) if (!out.games.done[id]) out.games.done[id] = 1;   // a heart paid = a round finished
  }
  if (isObj(data.tally)) for (const k of TALLY) { const n = whole(data.tally[k], 0); if (n) out.tally[k] = n; }   // v9: known counters, whole, not negative
  if (isObj(data.today)) {                             // v9 (v1 to v8: no board): each field on its own
    const d = data.today, O = out.today;
    if (typeof d.day === 'string' && DAY_RE.test(d.day) && Array.isArray(d.jobs)) {
      for (const j of d.jobs) {                        // a known kind, once; at most the most a board ever holds
        if (O.jobs.length >= Math.max(...Object.values(T.TODAY.JOBS_BY_LEVEL)) || !isObj(j) || !Object.hasOwn(TODAY_JOBS, j.k) || O.jobs.some((x) => x.k === j.k)) continue;
        O.jobs.push({ k: j.k, island: TODAY_JOBS[j.k].island, base: whole(j.base, 0) ?? 0, done: j.done === true });
      }
      if (O.jobs.length) O.day = d.day;                // a board with no jobs is no board: the next load draws one
    }
    O.boards = whole(d.boards, 0) ?? 0;
    O.drawn = Math.max(whole(d.drawn, 0) ?? 0, O.jobs.length ? 1 : 0);
    O.opened = Math.min(O.boards, whole(d.opened, 0) ?? 0);   // never more presents opened than boards finished
    const G = T.TODAY.GIFTS;
    if (Array.isArray(d.gifts)) for (const g of d.gifts) if (G.includes(g) && !O.gifts.includes(g)) O.gifts.push(g);   // known gifts, once
    if (O.gifts.length > O.opened) O.gifts.length = O.opened;   // never more gifts owned than presents opened (each present gives one)
    if (isObj(d.tint)) for (const g of O.gifts) { const n = whole(d.tint[g], 0); if (n && n < T.TODAY.TINTS) O.tint[g] = n; }
    if (isObj(d.seen)) for (const k of Object.keys(TODAY_JOBS)) if (typeof d.seen[k] === 'string' && DAY_RE.test(d.seen[k])) O.seen[k] = d.seen[k];
  }
  out.reef = readReef(data.reef, out, T);              // after the board and the tally: an older save's reef is made from them
  if (isObj(data.book)) {                              // v10: each page's known ids, found at least once; a friend is met once
    for (const page of T.BOOK.PAGES) {
      const pg = data.book[page];
      if (isObj(pg)) for (const id of bookIds(page, T)) { const n = count(pg[id]); if (n !== null) out.book[page][id] = page === 'friends' ? 1 : n; }
    }
  } else {                                             // v1 to v9: back-filled once from what the island already shows, paying nothing
    for (const k of [...CROPS, ...FRUITS]) if (out.basket[k] || out.pocket.some((s) => s.k === k)) out.book.garden[k] = 1;
    for (const id of T.VILLAGE.RESIDENTS) if (out.village.residents[id]) out.book.friends[id] = 1;
    if (out.horse.coat) out.book.friends.horse = 1;
  }
  out.bookOpened = data.bookOpened === true;
  if (Array.isArray(data.bookPaid)) for (const p of data.bookPaid) if (T.BOOK.PAGES.includes(p) && !out.bookPaid.includes(p)) out.bookPaid.push(p);
  return out;
}
