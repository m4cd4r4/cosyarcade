// Sticker catalogue: every sticker a child can earn, in shelf order. Drawn as emoji (font glyphs,
// offline), so no image files.
// name = what the voice calls it (docs/VOICE-SCRIPT.md, sticker names). A game awards one with world.levelDone({ sticker: id }).
export const STICKERS = [
  { id: 'kart-sunny', name: 'the sunshine', game: 'kart', art: '🌞' },     // finish Sunny Loop
  { id: 'kart-zigzag', name: 'the swirl', game: 'kart', art: '🌀' },    // finish the second track
  { id: 'kart-cottesloe', name: 'the beach', game: 'kart', art: '🏖️' }, // finish Cottesloe
  { id: 'kart-win', name: 'the gold cup', game: 'kart', art: '🏆' },       // come first in any race
  { id: 'skyhop-1', name: 'the daisy', game: 'platformer', art: '🌼' }, // one per Sky Hop level
  { id: 'skyhop-2', name: 'the bee', game: 'platformer', art: '🐝' },
  { id: 'skyhop-3', name: 'the sunset', game: 'platformer', art: '🌅' },
  { id: 'skyhop-4', name: 'the rainbow', game: 'platformer', art: '🌈' },
  { id: 'skyhop-5', name: 'the feather', game: 'platformer', art: '🪶' },
  { id: 'skyhop-6', name: 'the cloud', game: 'platformer', art: '☁️' },
  { id: 'skyhop-7', name: 'the kite', game: 'platformer', art: '🪁' },
  { id: 'skyhop-8', name: 'the balloon', game: 'platformer', art: '🎈' },
  { id: 'skyhop-9', name: 'the shooting star', game: 'platformer', art: '🌠' },
  { id: 'skyhop-10', name: 'the crown', game: 'platformer', art: '👑' },
  { id: 'skyhop-11', name: 'the swan', game: 'platformer', art: '🦢' }, // Kings Park (Perth)
  { id: 'skyhop-12', name: 'the bicycle', game: 'platformer', art: '🚲' }, // Rottnest Island
  { id: 'skyhop-13', name: 'the dolphin', game: 'platformer', art: '🐬' }, // Cottesloe Beach
  { id: 'skyhop-14', name: 'the umbrella', game: 'platformer', art: '⛱️' }, // Cottesloe Terraces
  { id: 'skyhop-15', name: 'the anchor', game: 'platformer', art: '⚓' }, // Pirate Ship (Perth)
  { id: 'skyhop-16', name: 'the ship', game: 'platformer', art: '🚢' }, // Fremantle
  { id: 'skyhop-17', name: 'the party popper', game: 'platformer', art: '🎉' }, // the Black Swan
  { id: 'ramp-hill', name: 'the tree', game: 'ramp-crash', art: '🌳' }, // one per ramp
  { id: 'ramp-drop', name: 'the city', game: 'ramp-crash', art: '🏙️' },
  { id: 'ramp-mega', name: 'the rocket', game: 'ramp-crash', art: '🚀' },
  { id: 'ramp-smash', name: 'the kaboom', game: 'ramp-crash', art: '💥' }, // a mega smash on any ramp
  { id: 'chess-rook', name: 'the castle', game: 'chess', art: '🏰' },   // one per chess piece: finish its last star hunt
  { id: 'chess-bishop', name: 'the top hat', game: 'chess', art: '🎩' },
  { id: 'chess-queen', name: 'the jewel', game: 'chess', art: '💎' },
  { id: 'chess-king', name: 'the lion', game: 'chess', art: '🦁' },
  { id: 'chess-knight', name: 'the horse', game: 'chess', art: '🐴' },
  { id: 'chess-pawn', name: 'the sprout', game: 'chess', art: '🌱' },
  { id: 'chess-snack', name: 'the cookie', game: 'chess', art: '🍪' }, // finish the last Snack time level
  { id: 'chess-race', name: 'the medal', game: 'chess', art: '🏅' },  // win the last pawn race
  { id: 'chess-battle', name: 'the shield', game: 'chess', art: '🛡️' }, // win the last small battle
  { id: 'chess-check', name: 'the bell', game: 'chess', art: '🔔' },   // the last Catch the king level
  { id: 'chess-special', name: 'the key', game: 'chess', art: '🔑' },  // the last Special moves level
  { id: 'chess-game', name: 'the fireworks', game: 'chess', art: '🎆' }, // win the fair full game (the last rung)
  { id: 'chess-pair', name: 'the handshake', game: 'chess', art: '🤝' }, // win a two-player game against a grown-up
  { id: 'village-quokka', name: 'the smile', game: 'village', art: '😊' },  // Pebble Isle: the quokka's friendship meter fills
  { id: 'village-kooka', name: 'the bird', game: 'village', art: '🐦' },    // the kookaburra's
  { id: 'village-emu', name: 'the egg', game: 'village', art: '🥚' },       // the emu's (an emu lays a big egg)
  { id: 'village-roo', name: 'the kangaroo', game: 'village', art: '🦘' },   // the kangaroo's
  { id: 'village-magpie', name: 'the feather', game: 'village', art: '🪶' }, // the magpie's
  { id: 'village-goanna', name: 'the lizard', game: 'village', art: '🦎' },  // the goanna's
  { id: 'village-swan', name: 'the swan', game: 'village', art: '🦢' },      // the swan's
  { id: 'games-pairs', name: 'the cards', game: 'village', art: '🃏' },     // Games Isle: the first round of pairs
  { id: 'games-sort', name: 'the baskets', game: 'village', art: '🧺' },    // Games Isle: the first round of sorting
  { id: 'games-pattern', name: 'the pebbles', game: 'village', art: '🔵' }, // Games Isle: the first round of pattern copy
  { id: 'games-fish', name: 'the fish', game: 'village', art: '🐟' },       // Games Isle: the first round of fishing
  { id: 'book-first-bug', name: 'the butterfly', game: 'village', art: '🦋' }, // Pebble Isle's picture book: the first bug ever caught with the net
  { id: 'book-bugs', name: 'the ladybird', game: 'village', art: '🐞' },     // the picture book: every bug found (a whole page)
  { id: 'book-fish', name: 'the tropical fish', game: 'village', art: '🐠' }, // every fish found
  { id: 'book-garden', name: 'the carrot', game: 'village', art: '🥕' },      // every crop and fruit found
  { id: 'book-friends', name: 'the hedgehog', game: 'village', art: '🦔' },   // every friend met
];
export const byId = (id) => STICKERS.find((s) => s.id === id) || null;
// The sticker shelf on the home page: every sticker but those of a game not on the home page (Ramp Crash). Those stay in
// the catalogue above, so a sticker already earned is kept, and come back to the shelf if the game does.
export const OFF_SHELF = ['ramp-crash'];
export const SHELF = STICKERS.filter((s) => !OFF_SHELF.includes(s.game));
export const onShelf = (ids) => ids.filter((id) => SHELF.some((s) => s.id === id));
