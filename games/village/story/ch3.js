// Pebble Isle - chapter 3, "The Queen is cold": data only (docs/village/STORY-PLAN.md). The rules are storysim.js.
// She gives everybody a hat made of her own wool, so she is small and cold and will not say so. Everyone keeps their hat: each friend
// gives back one tuft. She is puffy again, and at once makes the cat a hat out of it. So the cat warms her from the inside, with a
// dish the child cooks. A party, then she comes home with the cat, and Home Isle is felt until the next sleep.
//
// beats, in order. A beat is done when all its jobs are; `any` = its jobs go in any order, otherwise one after another.
// lines: what is said at each moment, at the four reading levels (storysim.js linesFor fills {it} and {name} by whom it is about).
//   The owner picked them on 28 December 2026: change none without asking (30 December: the letter at Read says "She says", so it is her claim, not a fact). No words at a level = the pictures say it.
//   job: { id, on: the island it is done on, needs: 'dish' (a dish in the cat's paw), pick: [ids] (the child chooses one) }
export const CH3 = {
  id: 'queen', n: 3, maker: 'queen', look: 'felt', home: 'village',   // home: where its Maker stays
  opens: { reached: 'village', resident: 'quokka' },                  // the letter comes once the child has been there and met somebody
  beats: [
    { id: 'letter', jobs: [{ id: 'read', on: 'home' }] },
    { id: 'meet', jobs: [{ id: 'hello', on: 'village' }] },
    { id: 'tufts', any: true, jobs: [{ id: 'quokka', on: 'village' }, { id: 'teapot', on: 'village' }, { id: 'stall', on: 'village' }] },
    { id: 'warm', jobs: [{ id: 'dish', on: 'village', needs: 'dish' }] },
    { id: 'party', jobs: [{ id: 'hat', on: 'village', pick: ['bucket', 'cake'] }] },
    { id: 'gift', jobs: [{ id: 'sail', on: 'village' }, { id: 'drop', on: 'home' }] },
  ],
  lines: {
    letter: { who: 'story', pic: '✉️', listen: ['The Queen!'], sound: ['The Queen is here.'], read: ['The Queen is here. Brrr.', 'She says she is not cold.'],
      story: ['The Queen of Feltland has come to stay.', 'She says she is not cold at all. Brrr.'] },
    meet: { who: 'queen', listen: ['Brrr!'], sound: ['We are not cold.'], read: ['We are not cold.', 'We just like to wobble.'],
      story: ['We are not cold. Queens are never cold.', 'We gave our wool to make all the hats.'] },
    hat: { who: 'story', pic: '🧶', about: { teapot: { it: 'pot', name: 'teapot' }, quokka: { it: 'quokka', name: 'quokka' }, stall: { it: 'stall', name: 'stall' } },
      listen: ['Hat!'], sound: ['A hat on a {it}.'], read: ['The {it} has a hat on.', 'It gave a bit back.'],
      story: ['The {name} is wearing a woolly hat.', 'It gives one tuft of wool back.'] },
    grow: { who: 'queen', listen: ['Puff!'], sound: ['We did not get big.'], read: ['We did not get big.', 'You got small.'],
      story: ['We are the same size as ever.', 'Everything else got smaller.'] },
    catHat: { who: 'queen', listen: ['For you!'], sound: ['This hat is for you.'], read: ['We made you a big hat.', 'Now we are not cold. Brrr.'],
      story: ['We used all our wool to make you a hat.', 'We are still not cold. Brrr.'] },
    ask: { who: 'queen', listen: ['Hot!'], sound: ['Get me a hot dish.'], read: ['A hot dish will help.', 'Cook it in the teapot.'],
      story: ['Something hot would be nice.', 'Not because we are cold.'] },
    ate: { who: 'queen', listen: ['Burp!'], sound: ['Burp! That was not us.'], read: ['That was a good dish.', 'Burp. That was not us.'],
      story: ['That was lovely and hot.', 'That burp was not us, of course.'] },
    choose: { who: 'queen', listen: [], sound: ['The bucket or the cake?'], read: ['Pick a hat for us.', 'The bucket or the cake?'],
      story: ['We need a hat for the party.', 'Shall we wear the bucket or the cake?'] },
    wear: { who: 'queen', about: { bucket: { it: 'bucket' }, cake: { it: 'cake' } }, listen: ['Hat!'], sound: ['We like this hat.'],
      read: ['We like this hat.', 'It is a {it}.'], story: ['We like this hat very much.', 'It is a {it}.'] },
    house: { who: 'queen', listen: ['Home!'], sound: ['This is a big hat.'], read: ['We like this hat.', 'It is your home.'],
      story: ['What a fine hat, with a door in it.', 'It is your home.'] },
    // the gift's two lines come apart: the first while the bed is big, the second once the sea has shrunk it
    gift: { who: 'queen', listen: [], sound: [], read: ['We made you a big bed.'], story: ['We made you a very big blanket.'] },
    shrunk: { who: 'queen', listen: ['Plop!'], sound: ['It got wet. It shrank.'], read: ['Oh. It is a small bed.'], story: ['It got wet, and now it is a small one.'] },
    question: { who: 'story', pic: '🫧', listen: ['Bubbles!'], sound: ['What is in the sea?'], read: ['Look at the bubbles.', 'What is under the boat?'],
      story: ['There are more bubbles than before.', 'What is down there, under the boat?'] },
  },
};
