// ALL hero-specific abilities live here; the cats' art is in shared/cats.js.
// Game code only calls: HEROES, airJump(), airControl(), drawHero(), drawBuddy(), drawCollectible().
import { CATS, CAT_IDS, drawCat2D } from '../../shared/cats.js';
//
// drawHero(ctx, id, s): s = {x, y (feet, centre), facing (1|-1), t, vx, vy, onGround, gliding}
// Hitbox in game.js is 22 x 28 px; art is drawn about that size (feet at y = 0).

// The heroes are the family cats (shared/cats.js): Batman double-jumps, Roxy floats.
export const HEROES = Object.fromEntries(CAT_IDS.map((id) => [id, {
  id,
  label: CATS[id].name,
  collectible: 'fish',
  maxJumps: CATS[id].jump === 'double' ? 2 : 1, // ground jump + one extra jump in the air
  glide: CATS[id].jump === 'float',
}]));

// Every gameplay number lives here, so retuning never means hunting through logic.
export const TUNING = {
  tile: 32,             // world px per tile
  gravity: 1500,
  maxFall: 640,
  run: 215,
  jumpV: -585,
  airJumpV: -530,       // Batman's second jump
  coyote: 0.1,          // seconds you can still jump after leaving a ledge
  buffer: 0.12,         // seconds a jump press is remembered before landing
  heroW: 22, heroH: 28,
  hearts: 3,
  lives: 5,             // lives per run of the map; out of lives = back to the map, lives refill
  glideFall: 55,        // Roxy: target fall speed while jump is held
  glideRate: 24,        // Roxy: how quickly the fall eases to that speed (per second)
  blobSpeed: 45, pineSpeed: 75,
  beeDriftX: 26, beeDriftY: 30,
  springV: -800,
  goldR: 14,           // gold coin pick-up half-size in px (gumnuts use 11)
  stompV: -430, stompHeldV: -560,
  platformW: 96,
  platformRangeH: 160, platformRangeV: 96,
  platformSpeed: 0.9,   // moving-platform angular speed (before the difficulty ramp)
  // Difficulty ramp (wave 3 step 4): each level has a diff 1-5 in levels.js; index = diff - 1.
  diffCritter: [1, 1.1, 1.25, 1.4, 1.55],   // blob and pinecone walk speed x
  diffBee: [1, 1.15, 1.3, 1.45, 1.6],       // bee drift distance x (the drift period stays, so it also moves faster)
  diffPlat: [1, 1.07, 1.14, 1.22, 1.3],     // moving-platform speed x
  // Swinging log (wave 3 step 5, log.js): two equal ropes from a branch, so the log stays level as it swings.
  logRope: 150,         // px from the branch to the log's top; at the bottom of the swing the log is at the cat's head
  logW: 96, logH: 22,   // log hit box
  logAmp: 0.95,         // rad: the furthest the ropes swing out (the log is high and clear there)
  logSwing: 1.8,        // rad/s: swing speed before the ramp (one full swing about 3.5 s)
  logTopDepth: 14,      // px: landing this deep on the log's top is a bounce, not a hurt
  diffLog: [1, 1.07, 1.14, 1.22, 1.3],      // swing speed x
  // Crumbly ledges (wave 3 step 6, crumble.js): shake once landed on, drop, then come back.
  crumbleDelay: 0.55,   // s from landing on a tile to it dropping (running across, the cat is on a tile 0.24 s)
  crumbleBack: 4,       // s before a dropped tile comes back
  diffCrumble: [1, 0.95, 0.9, 0.85, 0.8],   // crumbleDelay x (falling sooner on harder levels)
  // Roo trampoline (wave 3 step 7): sunk level with the ground, 3 tiles wide; running onto it bounces the cat.
  trampTiles: 3,
  trampV: -980,         // bounce speed: about 10 tiles high (the spring flower reaches about 6)
  trampCool: 0.3,       // s before the same trampoline bounces again
  rooHop: 34,           // px the roo on the trampoline hops (looks only, it never touches the cat)
  rooHopRate: 3.2,      // rad/s of the roo's hop cycle (one hop about 1 s)
  // Rope swing (wave 3 step 8, rope.js): tied to a gum branch over an 8-tile pit; it swings on its own.
  ropeLen: 160,         // px from the branch to the handle; at the bottom the hanging cat's feet are just above ground level
  ropeAmp: 0.85,        // rad: the furthest the rope swings out (the handle stays over the pit)
  ropeSwing: 2.0,       // rad/s: swing speed before the ramp (one full swing about 3.1 s)
  diffRope: [1, 1.07, 1.14, 1.22, 1.3],     // swing speed x
  ropeGrabW: 40, ropeGrabH: 38,             // the handle's catch box at the tip
  ropeHangY: 4,         // px the cat's top hangs above the tip (paws round the handle)
  ropeJumpV: -450,      // the hop up when letting go (added to the rope's own upward swing)
  ropeRegrab: 0.4,      // s before the same rope can catch the cat again
  // Kangaroo coin (wave 3 step 9, roo.js): the cat dresses as a kangaroo until hurt.
  rooJumpV: -800,       // ground jump as a kangaroo: about 213 px (6.5 tiles); a plain jump is about 114 px
  rooCoinR: 15,         // pick-up half-size in px
  // Opal (wave 3 step 9, opal.js): the super item. Nothing hurts, critters touched are knocked out.
  opalS: 10,            // seconds lit
  opalRun: 1.5,         // run speed x while lit
  opalRescueDepth: 40,  // px below the ground line a lit cat falls before the rescue jump throws it out
  opalRescueV: -900,    // rescue jump speed: about 270 px, from the rescue point to well above the ground
  opalR: 15,            // pick-up half-size in px
  // Boomerang (wave 3 step 9, boomerang.js): out in a low arc, back to the cat.
  boomRange: 230,       // px ahead at the far end of the throw
  boomArc: 96,          // px it rises at the middle of the way out: reaches a bee 3 tiles up at the top of its drift
  boomOutS: 0.5,        // s on the way out
  boomBackV: 470,       // px/s on the way back (faster than the cat runs, so it always catches up)
  boomCatch: 20,        // px from the cat's middle that counts as caught
  boomMaxS: 4,          // s: a flight this long ends in the cat's paws, whatever happened
  boomR: 16,            // px: its hit radius (forgiving: a bee drifting near the arc is hit)
  boomSpin: 18,         // rad/s it spins (looks only)
  boomItemR: 15,        // pick-up half-size in px
  // Swooping magpies + bike helmet (wave 3 step 9, magpie.js). A moving cat is missed; a still one is hit.
  magRange: 120,        // px either side of its post where the cat sets a magpie off
  magReachY: 260,       // px below the post the cat can be and still set it off
  magWarnS: 0.7,        // s of flapping and calling before the swoop (a running cat is past the post by then)
  magSwoopS: 1.0,       // s from the post, down through the aim point and up the far side
  magBackV: 240,        // px/s flying home to the post
  magCool: 1.6,         // s on the post before it can swoop again
  magR: 13,             // px: its hit radius while swooping
  diffMag: [1, 1.07, 1.14, 1.22, 1.3],      // warning and swoop speed x
  helmetR: 15,          // helmet pick-up half-size in px
  // Kookaburra (wave 3 step 10, kooka.js): laughs and drops gumnuts in front of the cat. Friendly.
  kookaRange: 230,      // px either side of the bird where the cat sets it off
  kookaDrops: 3,        // gumnuts it drops in all
  kookaGap: 0.6,        // s between drops
  kookaSpread: [-60, -20, 20], // px from the bird where each drop starts (towards the cat coming from the left)
  kookaLaughS: 1.1,     // s it laughs (head back, beak open) after each drop
  kookaNutG: 1100,      // gravity on a dropped gumnut
  kookaBounce: 0.35,    // its one bounce, as a share of the landing speed
  kookaNutR: 11,        // a gumnut's half-size (the pick-up box, as in game.js)
  // Billabong swim (wave 3 step 10, swim.js): hold jump to swim up, let go to sink; up at the surface, leap out.
  swimRun: 0.62,        // swim speed, as a share of the run speed
  swimUp: 190,          // px/s up while jump is held
  swimSink: 75,         // px/s down while it is not
  swimEase: 5,          // how fast the swim speed follows the button (1/s)
  swimEnterV: 120,      // px/s: the most a splash lets the cat keep falling
  swimDipS: 0.35,       // s after a splash before the button counts: the cat plunges under, then swims
  swimLeapDepth: 4,     // px: the cat's head this close under the surface, rising with jump held, leaps out
  swimLeapV: -560,      // leap speed: about 3 tiles, clears a bank 1 tile above the water
  airS: 10,             // s a cat can stay with its head under water; then a heart (or suit) goes and it pops up
  airHeadPx: 2,         // px under the surface the cat's head must be for the breath clock to run
  // Glow-worm night level (wave 3 step 10, glow.js): the dark covers the ground and clouds, never the cat,
  // gumnuts or critters; glow-worms under the clouds light the way.
  glowRange: 260,       // px either side where the cat wakes a colony (a running jump covers about 168)
  glowReachY: 300,      // px above or below the colony the cat can be and still wake it
  glowRise: 4,          // brightness per s while lighting up (asleep to full in about 0.2 s)
  glowFade: 0.6,        // brightness per s while dimming once the cat has gone by
  glowRest: 0.25,       // asleep: a faint glow, so the child sees something is there
  glowStay: 0.6,        // woken and left behind: stays this bright, the way back stays lit
  glowLightR: 140,      // px: the light circle of a fully lit colony
  nightDark: 0.66,      // how dark the night makes the ground and clouds (1 = black; a third always shows)
  nightCatR: 120,       // px: the soft light around the cat itself
  // Kings Park (park.js): the giant boab's hollow hides a 1-up until the cat comes close.
  boabRevealR: 80,      // px from the hollow's middle where its dark cover starts to lift
  boabOpen: 3,          // how fast the cover lifts (share per s; fully open in about 1/3 s)
  boabClose: 0.8,       // how fast it settles back once the cat walks on
  boabPeek: 0.18,       // cover never fully lifts or closes below this: a faint twinkle hints at the secret
  // Rottnest Island (rottnest.js): the ferry, the quokkas and the salt lake.
  ferryTiles: 4,        // deck length in tiles
  ferryDwellS: 1.7,     // s the ferry waits at each jetty (2.2 felt a little long in play)
  ferrySailS: 4.2,      // s one crossing takes (before the difficulty ramp)
  ferryGateGap: 18,     // px a cat held by the shut jetty gate stops short of it (room for its face, drawn past its box)
  // Fremantle port (fremantle.js): the crane container.
  craneTiles: 3,        // container length in tiles (the cat rides on its roof)
  craneCarryS: 2.6,     // s the crane takes to swing a riding cat across
  craneOffS: 0.6,       // s the cat must be off the container at the far side before it swings back
  craneBackS: 2.2,      // s the empty container takes to swing back to the near side
  quokkaW: 26, quokkaH: 28, // px: its size (looks only; it never blocks or hurts)
  quokkaHopS: 1.1,      // s per hop (half in the air, half sitting)
  quokkaHopH: 10,       // px: hop height
  quokkaHopPx: 20,      // px moved per hop
  quokkaRange: 60,      // px either side of its spot it hops about in
  quokkaMeetR: 34,      // px between the cat's middle and the quokka's middle for the selfie
  quokkaSmileS: 1.4,    // s it stands and smiles after the selfie
  saltFloatDepth: 6,    // px: the floating cat's middle sits this far under the surface
  saltBob: 2.5,         // px: the gentle bob while floating
  saltPull: 9,          // how hard the salt water lifts the cat back to floating (1/s)
  saltEase: 8,          // how fast the float speed follows (1/s)
  saltJumpBand: 10,     // px from the float line where a jump press jumps out
  saltJumpV: -600,      // jump out of the salt lake: a bit more than a plain jump (no ground to push off)
  // Cottesloe Beach (cottesloe.js): the swim rings, the sharks along the net and the dolphin.
  ringTiles: 2,         // ring width in tiles
  ringLift: 4,          // px the ring's top sits above the water
  ringBob: 3,           // px up and down on the swell
  ringBobRate: 2.2,     // rad/s of the bob
  ringDrift: 24,        // px a drifting ring ('I', the mix section) sways either side; neighbours sway opposite ways,
                        // so a 2-tile hop opens to 3.5 tiles and closes to half a tile
  ringDriftRate: 0.9,   // rad/s of that sway (about 7 s to and fro)
  sharkW: 58, sharkH: 20, // px: its body (the fin above the water is looks only)
  sharkDepth: 15,       // px under the water's top where its body's top cruises (a ring's cat stands 4 px above it)
  sharkSway: 4,         // px it drifts up and down along the net (its back stays 11 px or more under the water)
  sharkSwayRate: 0.9,   // rad/s of that drift
  sharkSpeed: 62,       // px/s cruising (before the difficulty ramp)
  sharkTurnS: 0.7,      // s it pauses to turn at each end of the net
  leapRestS: 2.2,       // s a leaping shark ('j') waits under its gap: the time to hop across
  leapS: 1.1,           // s one leap out across the gap and back under
  leapH: 90,            // px its middle rises above the water at the top of the leap (a hop across meets it there)
  leapSpan: 8,          // px its middle travels either side of the gap's middle
  leapBoxW: 24, leapBoxH: 20, // px: the part that touches (its middle only: a cat with its middle on a ring is clear)
  dolJumpV: -720,       // ground jump as a dolphin: about 173 px (5.4 tiles), a backflip
  dolLeapV: -700,       // leap out of the water as a dolphin: about 163 px
  dolFlipS: 0.62,       // s one backflip takes
  dolSwimRun: 1.25,     // swim speed as a dolphin, as a share of the run speed (a plain cat swims at swimRun)
  dolCoinR: 16,         // pick-up half-size in px
  // Cottesloe Terraces (terraces.js): grass tiers on limestone walls, climbed by ladders, crossed by drain tunnels.
  climbV: 150,          // px/s up or down a ladder (a 4-tile wall in about 0.85 s)
  climbIn: 6,           // px: the cat's middle must be this far inside the ladder's column to hold on
  climbSnap: 14,        // how fast the cat is pulled to the ladder's middle (1/s)
  drainS: 0.7,          // s the cat is out of sight in a drain tunnel, from the mouth to the exit
  drainOutV: 140,       // px/s it pops out of the exit, moving on
  irisS: 0.35,          // s the dark circle takes to close on the cat (and again to open) going into or out of a cave
  rootSnapS: 1.2,       // s a grey root holds the cat before it snaps (cave.js): one swing, then jump. Half a swing at diff 3
                        // takes 1.38 s, so a cat that catches it low still reaches the far side (the plan's 0.8 s did not)
  reelV: 70,            // px/s a reeling root pulls the cat up to the hole in the cave roof
  reelAmp: 0.12,        // rad: a reeling root only sways a little, so it is easy to catch
  batherH: 16,          // px: a sunbather lying on a towel (a hop clears it)
  batherSitS: 1.3,      // s a bumped sunbather sits up and grumbles before lying back down
  nudgeV: 230,          // px/s a bump nudges the cat back (a sunbather, a beach ball); never a heart
  nudgeHopV: -230,      // the little hop that goes with it
  nudgeStunS: 0.3,      // s the nudge holds before the cat can walk again
  batherBounceV: -420,  // landing on a sunbather bounces the cat off
  basketH: 32,          // px: a picnic basket, one solid tile (= tile); the cat stands on its top
  sandwichPopV: -380,   // px/s the sandwich pops up out of an opened basket
  sandwichRest: 30,     // px above the basket's lid where the sandwich comes to rest
  chipsThrowV: 260,     // px/s a thrown bag of chips flies forward
  chipsThrowVy: -320,   // and up (it lands about 4 tiles ahead)
  quokkaWaveR: 170,     // px: a cat this near gets a wave from a quokka that still has its gumnut to give
  rooGiveR: 170,        // px: the trampoline kangaroo gives its heart to a cat this near
  rooStayS: 0.5,        // s it stays on after the heart has arrived
  rooLeaveV: 300,       // px/s it bounces away to the right
  rooLeaveUp: -1000,    // px/s up off the mat: over the 6-tile cliff
  rooLeaveHop: -430,    // px/s up in each hop after that
  giftS: 0.7,           // s a friend's present takes to fly over to the cat (gift.js)
  giftArc: 54,          // px the present rises over the straight line on its way
  chipsPickS: 0.35,     // s a picked-up bag takes to fly into the cat's paw
  chipsS: 4,            // s the chips lie on the lawn before the gulls have eaten them all
  gullDecoyRange: 480,  // px from the chips a gull's post can be and still fly down to them (about a screen)
  gullDiveV: 300,       // px/s a gull flies down to the chips
  ballEveryS: 2.6,      // s between beach balls rolling out of a spawner
  ballV: 120,           // px/s a beach ball rolls left (the run is 215: easy to outpace or hop)
  ballR: 12,            // px radius
  ballBounceK: 0.55,    // share of its fall speed a ball keeps when it bounces off a lower tier
  ballMinBounce: 80,    // px/s: a slower landing just rolls on
  ballBounceV: -480,    // landing on a ball bounces the cat off it
  ballHitS: 0.5,        // s after a nudge before the same ball nudges again
  umbV: -820,           // umbrella trampoline bounce: about 7 tiles up off the canopy (a plain jump is about 3.5)
  umbDrop: 6,           // px the canopy top sits below the top of its tile
  umbCool: 0.25,        // s before the same umbrella bounces again
  // Pirate Ship (pirate.js): the playground ship at the Dutch Inn beach, Cottesloe, its wavy slide and the mermaid.
  slideS: 1.1,          // s from the top of the slide to its foot
  slideWaves: 3,        // humps in the wavy tube between its top and its foot
  slideAmp: 7,          // px each hump rises or dips off the straight line
  slideOutV: 330,       // px/s the cat shoots out of the foot, forward (run is 215)
  slideOutVy: -170,     // and a little hop up as it leaves
  mermaidW: 30, mermaidH: 30, // px: the part of her out of the rock pool (looks only; she never blocks or hurts)
  mermaidMeetR: 40,     // px between the cat's middle and hers for her wave and the seaweed flower
  mermaidSmileS: 1.6,   // s she smiles and waves after giving it
  // Polish round (2026-11-18, docs/SKYHOP-PLAN.md "Polish round")
  introS: 3,            // s the level name sign shows while the camera peeks ahead to the flag and back (a press skips)
  introHold: 0.5,       // s of that the camera rests at the far end before it comes back
  slowK: 0.8,           // Slow: the whole game runs at this share of normal speed (speed.js scales the simulation step)
  speedLineMin: 0.08,   // share over normal speed (run speed, or a plain jump's rise) before speed lines show
  speedLineFull: 0.6,   // share over normal speed where speed lines are at full strength
  landMinDrop: 40,      // px from the top of the jump or fall down to the landing for a dust puff (a 1-tile step is 32)
  landBigDrop: 96,      // px below the take-off point (3 tiles) for the bigger puff
  landSqS: 0.1,         // s the cat squashes on landing
  // Zoom pad (zoom.js, 'z'): a glowing pad on the ground that shoots the cat forward over a gap a plain jump cannot clear
  zoomTiles: 2,         // pad width in tiles
  zoomV: 560,           // px/s forward while the zoom lasts (run is 215)
  zoomS: 0.8,           // s the zoom holds that speed (it then eases back to a run)
  zoomHopV: -520,       // the little hop the pad gives, even with no jump pressed (about 90 px)
  zoomCool: 0.4,        // s before the same pad fires again
  opalWarnS: 2,        // the last seconds: the shimmer flickers so the child knows it is ending
  maxFailS: 30,      // longest replay a fall may cost: start/checkpoint to the next checkpoint or flag, at run speed
  // Buddy cat (buddy.js): always with the hero, doing the same move a step behind; points the way when the hero stands still.
  buddyLag: 0.18,       // s the buddy is behind the hero: it does each move (a jump, a rope, a log, a ladder) this much later
  buddyBehind: 40,      // px behind the hero when standing (on the same floor or the same log; a ladder: below)
  buddyFollow: 8,       // how quickly the buddy steps to that place (per second)
  buddyRopeUp: 38,      // px up the rope from the hero's paws the buddy holds on (its feet about at the hero's head)
  buddyEase: 12,        // how quickly a jump in its place, stepping on or off a log or rope, is smoothed out (per second)
  buddyCut: 96,         // px moved in one step that counts as a teleport (a drain's exit): the buddy goes straight there
  buddyHintS: 4,        // seconds standing still before the buddy points the way
  buddyHintAhead: 70,   // px the buddy runs ahead to point
};
const AIR_JUMP_V = TUNING.airJumpV;
const GLIDE_FALL = TUNING.glideFall;

// Called when jump is pressed in the air (after coyote time). Returns true if used.
export function airJump(id, p) {
  const h = HEROES[id];
  if (p.jumpsUsed < h.maxJumps) {
    p.vy = Math.min(p.vy, AIR_JUMP_V); // never slows a faster rise (a trampoline or spring bounce)
    p.jumpsUsed++;
    return true;
  }
  return false;
}

// Called every step. Roxy slows their fall while jump is held.
export function airControl(id, p, jumpHeld, dt) {
  if (HEROES[id].glide && jumpHeld && p.vy > 0 && !p.onGround) {
    // ease towards GLIDE_FALL. At the 60 Hz step this is exactly the old dt * glideRate (0.4); at any other step
    // (Slow, speed.js) it keeps the same steady glide speed, so Roxy's glide reaches as far on Slow as on Fast
    const x = dt * TUNING.glideRate;
    p.vy += (GLIDE_FALL - p.vy) * Math.min(1, x / (x + 1 - TUNING.glideRate / 60));
    p.gliding = true;
  } else {
    p.gliding = false;
  }
}

// ---------- drawing helpers ----------
function ell(ctx, x, y, rx, ry, fill, stroke, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
}
function poly(ctx, pts, fill, stroke) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
}
function star(ctx, x, y, r, fill, stroke, rot = 0) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = rot + (i * Math.PI) / 4;
    const rr = i % 2 === 0 ? r : r * 0.4;
    const px = x + Math.cos(a) * rr;
    const py = y + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
}

export function drawHero(ctx, id, s) {
  ctx.save();
  ctx.translate(s.x, s.y);
  const k = s.scale || 1.25;
  if (s.flip) { ctx.translate(0, -18 * k); ctx.rotate(s.flip); ctx.translate(0, 18 * k); } // dolphin backflip, round its middle
  const squash = s.onGround || s.flip ? 1 : 1 + Math.min(Math.abs(s.vy) / 3000, 0.12);
  ctx.scale(k / squash, k * squash);
  if (s.land > 0) ctx.scale(1 + 0.28 * s.land, 1 - 0.24 * s.land); // landing squash (s.land 1 to 0), round the feet
  if (s.roo) drawRooSuit(ctx, id, s, 'back');
  if (s.dolphin) drawDolphinSuit(ctx, id, s, 'back');
  drawCat2D(ctx, id, { ...s, scale: 1 });
  if (s.roo) drawRooSuit(ctx, id, s, 'front');
  if (s.dolphin) drawDolphinSuit(ctx, id, s, 'front');
  if (s.helmet) drawHelmetOn(ctx, id, s);
  ctx.restore();
}

// Bike helmet (magpie.js): a bright shell over the top of the head with vents, a strap under the chin,
// and cable ties sticking up from it. Same frame as drawCat2D (feet at y = 0, facing right).
function drawHelmetOn(ctx, id, s) {
  const cat = CATS[id] || CATS.batman;
  ctx.save();
  ctx.scale((s.facing || 1) * cat.size, cat.size);
  drawHelmetShape(ctx, 7, -29);
  ctx.restore();
}

// The helmet itself, centred on the middle of its rim (x, y). Also used for the pick-up (game.js).
export function drawHelmetShape(ctx, x, y, item = false) {
  ctx.save();
  ctx.translate(x, y);
  if (item) { // the pick-up: a soft glow behind it like the other power-ups, no strap (it read as a critter's leg)
    const g = ctx.createRadialGradient(0, -4, 2, 0, -4, 22);
    g.addColorStop(0, 'rgba(255,246,170,.95)'); g.addColorStop(1, 'rgba(255,246,170,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -4, 22, 0, Math.PI * 2); ctx.fill();
  }
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  // cable ties first, so the shell sits over their roots
  ctx.lineWidth = 1.8; ctx.strokeStyle = '#1d1d1d';
  for (const [tx, a] of [[-8, -0.5], [-3, -0.18], [2, 0.12], [7, 0.45]]) {
    const r0 = 8, r1 = 15.5;
    ctx.beginPath(); ctx.moveTo(tx + Math.sin(a) * r0, -Math.cos(a) * r0 + 2); ctx.lineTo(tx + Math.sin(a) * r1, -Math.cos(a) * r1 + 2); ctx.stroke();
  }
  if (!item) { // strap under the chin
    ctx.strokeStyle = '#2b2b2b'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(-9, 0); ctx.quadraticCurveTo(-6, 11, 3, 12); ctx.stroke();
  }
  // shell
  ctx.beginPath(); ctx.moveTo(-12, 1); ctx.quadraticCurveTo(-12, -11, 0, -11); ctx.quadraticCurveTo(12, -11, 13, 1); ctx.closePath();
  ctx.fillStyle = '#ff5a3c'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#8a1f0c'; ctx.stroke();
  // vents and a peak
  ctx.fillStyle = '#8a1f0c';
  for (const vx of [-5, 0, 5]) { ctx.beginPath(); ctx.ellipse(vx, -6, 1.6, 3, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(17, 1.5); ctx.lineTo(12, 3); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.ellipse(-6, -7, 2.2, 1.4, -0.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// Kangaroo suit (roo.js): a thick tail behind the cat, tall ears, big feet and a pouch in front.
// Same frame as drawCat2D (feet at y = 0, facing right, scaled by the cat's size).
function drawRooSuit(ctx, id, s, layer) {
  const cat = CATS[id] || CATS.batman;
  const fur = '#c9864a', furD = '#7a4a22', belly = '#f1d2a8';
  ctx.save();
  ctx.scale((s.facing || 1) * cat.size, cat.size);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (layer === 'back') {
    const w = s.onGround ? 0 : -5;
    ctx.beginPath(); ctx.moveTo(-6, -8); ctx.quadraticCurveTo(-24, -5 + w, -31, 1 + w);
    ctx.lineWidth = 10; ctx.strokeStyle = furD; ctx.stroke();
    ctx.lineWidth = 6.5; ctx.strokeStyle = fur; ctx.stroke();
  } else {
    ctx.lineWidth = 2;
    for (const [ex, rot] of [[0, -0.6], [15, 0.6]]) { // short, wide, splayed: a roo's ears, not a bunny's
      ell(ctx, ex, -36, 5, 7.5, fur, furD, rot);
      ell(ctx, ex, -35.5, 2.4, 4.6, belly, null, rot);
    }
    for (const fx of [-4, 8]) ell(ctx, fx, -2, 7.5, 3.4, fur, furD);
    ctx.beginPath(); ctx.arc(4, -11, 5, 0.15, Math.PI - 0.15); ctx.fillStyle = belly; ctx.fill(); ctx.strokeStyle = furD; ctx.stroke();
  }
  ctx.restore();
}

// Dolphin suit (cottesloe.js): a smooth grey-blue tail with flukes behind the cat, a curved dorsal fin on its back,
// a little fin on its head, flippers at its sides and a pale belly. Same frame as drawCat2D.
function drawDolphinSuit(ctx, id, s, layer) {
  const cat = CATS[id] || CATS.batman;
  const skin = '#6f9ec0', skinD = '#2f5d7a', belly = '#e6f4fa';
  ctx.save();
  ctx.scale((s.facing || 1) * cat.size, cat.size);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (layer === 'back') {
    const w = Math.sin((s.t || 0) * 8) * (s.onGround ? 1 : 3);
    ctx.beginPath(); ctx.moveTo(-6, -10); ctx.quadraticCurveTo(-20, -9 + w, -27, -4 + w);
    ctx.lineWidth = 9; ctx.strokeStyle = skinD; ctx.stroke();
    ctx.lineWidth = 5.5; ctx.strokeStyle = skin; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-27, -4 + w); ctx.lineTo(-35, -12 + w); ctx.quadraticCurveTo(-31, -4 + w, -36, 3 + w); ctx.closePath(); // flukes
    ctx.fillStyle = skin; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = skinD; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-8, -18); ctx.quadraticCurveTo(-12, -31, -2, -34); ctx.quadraticCurveTo(-4, -26, 2, -19); ctx.closePath(); // dorsal fin
    ctx.fillStyle = skin; ctx.fill(); ctx.stroke();
  } else {
    ctx.lineWidth = 2; ctx.strokeStyle = skinD;
    ctx.beginPath(); ctx.moveTo(4, -37); ctx.quadraticCurveTo(6, -46, 12, -47); ctx.quadraticCurveTo(10, -42, 11, -37); ctx.closePath(); // head fin
    ctx.fillStyle = skin; ctx.fill(); ctx.stroke();
    ell(ctx, 5, -9, 5.5, 6, belly, null);
    for (const [fx, rot] of [[-5, 0.7], [13, -0.5]]) ell(ctx, fx, -12, 6.5, 2.8, skin, skinD, rot); // flippers
  }
  ctx.restore();
}

// The buddy's state and how it follows: buddy.js. The buddy wears what the hero wears: the kangaroo or dolphin suit and the bike helmet (a
// child playing the buddy wants to turn into the dolphin too). Returns 'on' when the buddy just put a suit
// on, 'off' when it just took one off, '' when nothing changed, so game.js can puff stars round it.
export const BUDDY_WEARS = ['roo', 'dolphin', 'helmet'];
export function dressBuddy(b, p) {
  let on = false, off = false;
  for (const k of BUDDY_WEARS) {
    const v = !!p[k];
    if (v === !!b[k]) continue;
    b[k] = v;
    if (v) on = true; else off = true;
  }
  return on ? 'on' : off ? 'off' : '';
}
export function drawBuddy(ctx, id, b) {
  if (b.hidden) return; // in a drain tunnel behind the hero: out of sight
  drawHero(ctx, id, { x: b.x, y: b.y, facing: b.facing, t: b.t, vx: Math.abs(b.vx) > 30 ? b.vx : 0, vy: b.vy, onGround: b.onGround, gliding: b.gliding, flip: b.flip, scale: 1.0, roo: b.roo, dolphin: b.dolphin, helmet: b.helmet });
  if (!b.hint) return;
  // a big bouncing arrow over the buddy, pointing at the flag
  ctx.save();
  ctx.translate(b.x, b.y - 66 + Math.sin(b.t * 6) * 4);
  ctx.scale(b.facing, 1);
  ctx.beginPath();
  ctx.moveTo(-16, -7); ctx.lineTo(4, -7); ctx.lineTo(4, -16); ctx.lineTo(20, 0);
  ctx.lineTo(4, 16); ctx.lineTo(4, 7); ctx.lineTo(-16, 7); ctx.closePath();
  ctx.fillStyle = '#ffd21f'; ctx.fill();
  ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.strokeStyle = '#5a2d0c'; ctx.stroke();
  ctx.restore();
}

// Collectible drawn centred on (x, y). size = approx radius.
export function drawCollectible(ctx, id, x, y, t, size = 12) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  if (id === 'gumnut') {
    // gumnut: a woody cup with a dark rim and a little stem
    ctx.rotate(Math.sin(t * 3) * 0.15);
    ctx.scale(size / 12, size / 12);
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-9, -4); ctx.quadraticCurveTo(-10, 10, 0, 11); ctx.quadraticCurveTo(10, 10, 9, -4); ctx.closePath();
    ctx.fillStyle = '#a8743f'; ctx.fill(); ctx.strokeStyle = '#5a3216'; ctx.stroke();
    ell(ctx, 0, -4, 9, 3.6, '#6b4220', '#5a3216');
    ell(ctx, 0, -4, 4.5, 1.6, '#3a2210', null);
    ctx.strokeStyle = '#5a3216'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 11); ctx.lineTo(1, 15); ctx.stroke();
    ell(ctx, -4, 3, 1.8, 3.2, 'rgba(255,255,255,.45)', null);
  } else if (id === 'gold') {
    // big gold coin: turns slowly, raised rim, a shine
    ctx.scale((size / 12) * Math.max(0.3, Math.abs(Math.cos(t * 1.6))), size / 12);
    ctx.lineWidth = 2;
    ell(ctx, 0, 0, 12, 12, '#ffcf33', '#8a5a00');
    ell(ctx, 0, 0, 8, 8, '#ffe27a', '#c48a10');
    ell(ctx, -3, -4, 2.2, 3.6, 'rgba(255,255,255,.75)', null);
  } else {
    // fish
    ctx.rotate(Math.sin(t * 4) * 0.18);
    ctx.scale(size / 12, size / 12);
    ctx.lineWidth = 2;
    poly(ctx, [[-6, 0], [-15, -7], [-15, 7]], '#ff7a5a', '#b23a1f');
    ell(ctx, 1, 0, 11, 7.5, '#4cc9f0', '#1a6fa8');
    ell(ctx, 3, 3, 7, 3.5, '#bdeeff', null);
    poly(ctx, [[-2, -6], [3, -11], [6, -6]], '#ff7a5a', '#b23a1f');
    ell(ctx, 6, -2, 2.3, 2.3, '#fff', '#1a6fa8');
    ell(ctx, 6.6, -2, 1, 1, '#13324a', null);
    ctx.strokeStyle = '#1a6fa8'; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.arc(-3, 0, 3.5, -0.8, 0.8); ctx.stroke();
  }
  ctx.restore();
}
