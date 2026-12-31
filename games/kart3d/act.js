// kart3d acting: what a driver does with its body in a race (docs/kart3d/PROJECT-PLAN.md, "Islands wake up", W2). It leans
// into a bend and looks where it is going, flattens its ears in a boost, throws its front paws up in the air, squashes as
// it lands, blinks, and shakes its head when a Bonk hits it. Rivals do all of it too. Looks only: nothing here is read by
// the race. Runs after animateDriver, on a kart baked by rig.js (its ears and eyes are pivots made there).
// still (reduced motion): no squash, no shake and no bounce; the lean, the ears and the paws stay, as they follow the driving.
import * as THREE from '../../vendor/three.module.js';
import { KART } from './kart-model.js';

export const ACT = {
  ease: 9,                                  // how fast a pose is taken up (1/s)
  lean: 0.3, look: 0.45,                    // full steer: the body tips this far, the head turns this far (rad)
  ears: -1.05, tail: -0.7,                  // a boost: the ears lie back, the tail streams out (rad)
  paws: -2.7, pawsOut: 0.75, pawsY: 1.25, wing: 1.1, // in the air: the front paws up beside the ears (rad; m), wings up (rad)
  airMin: 0.12,                             // seconds off the road before a leap counts (a bump in the road does not)
  squash: { kick: 0.55, most: 5, stiff: 260, damp: 15, max: 0.3 }, // a landing: a spring, pushed by the fall speed (m/s)
  blink: { every: 3.4, shut: 0.12, to: 0.08 },
  shake: { hz: 5, turn: 0.55 },             // hit by a Bonk
  rim: { batman: 0.55, other: 0.22, power: 2.4, colour: '#cfe4ff' },
};

const mix = (a, b, f) => a + (b - a) * f;

// A light edge round a driver, so the black cat reads against a dark road. One material per strength.
const rims = new Map();
function rimmed(src, strength) {
  const key = src.uuid + strength;
  if (rims.has(key)) return rims.get(key);
  const m = src.clone();
  m.onBeforeCompile = (sh) => {
    sh.uniforms.rimColour = { value: new THREE.Color(ACT.rim.colour) };
    sh.uniforms.rimStrength = { value: strength };
    sh.fragmentShader = 'uniform vec3 rimColour; uniform float rimStrength;\n' + sh.fragmentShader.replace('#include <dithering_fragment>',
      `float rimF = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), ${ACT.rim.power.toFixed(2)});\n`
      + 'gl_FragColor.rgb += rimColour * rimF * rimStrength;\n#include <dithering_fragment>');
  };
  m.customProgramCacheKey = () => 'kart3d-rim';
  rims.set(key, m);
  return m;
}
export function rimLight(kart) {
  const k = kart.driver.userData.driver === 'batman' ? ACT.rim.batman : ACT.rim.other;
  kart.driver.traverse((o) => { if (o.isMesh && o.material.isMeshLambertMaterial && !o.material.transparent) o.material = rimmed(o.material, k); });
}

// One actor per kart. n: its place in the race's list, so four drivers never blink together.
export function createActor(kart, n = 0) {
  const d = kart.driver, u = d.userData, size = d.scale.clone();
  const a = { lean: 0, boost: 0, up: 0, air: 0, vy: 0, sq: 0, vq: 0 };
  const headTicks = u.critter === 'emu'; // its own tick turns its head each frame; every other head is ours to set
  return {
    state: a,
    clear() { for (const key of Object.keys(a)) a[key] = 0; d.scale.copy(size); d.rotation.z = 0; },
    // k: the sim's kart; t: the clock; still: reduced motion; cheering: the player's cat over the line, whose arms and
    // head belong to cheerDriver.
    update(k, t, dt, still = false, cheering = false) {
      const f = 1 - Math.exp(-ACT.ease * dt), S = ACT.squash, B = ACT.blink, hit = k.wobble > 0;
      a.air = k.air ? a.air + dt : 0;
      if (k.air) a.vy = k.vy; // the fall speed it lands with
      else if (a.vy) { if (!still && a.vy < -2) a.vq += Math.min(S.most, -a.vy * S.kick); a.vy = 0; }
      a.lean = mix(a.lean, cheering ? 0 : k.steer * Math.min(1, Math.abs(k.speed) / 8), f);
      a.boost = mix(a.boost, k.boost > 0 && !cheering ? 1 : 0, f);
      a.up = mix(a.up, a.air > ACT.airMin && !cheering ? 1 : 0, f);
      if (still) a.sq = a.vq = 0;
      else { // the spring in small steps, so a slow frame never blows it up
        const steps = Math.max(1, Math.ceil(dt / 0.008)), h = dt / steps;
        for (let i = 0; i < steps; i++) { a.vq += (-S.stiff * a.sq - S.damp * a.vq) * h; a.sq += a.vq * h; }
        a.sq = Math.max(-S.max, Math.min(S.max, a.sq));
      }
      d.scale.set(size.x * (1 + a.sq * 0.6), size.y * (1 - a.sq), size.z * (1 + a.sq * 0.6));
      d.rotation.z = a.lean * ACT.lean; // + steer is right, and + here tips the top to the right
      const shake = hit && !still ? Math.sin(t * ACT.shake.hz * Math.PI * 2) * ACT.shake.turn : 0;
      if (!cheering) u.head.rotation.y = (headTicks ? u.head.rotation.y : 0) - a.lean * ACT.look + shake;
      if (u.eyes) u.eyes.scale.y = hit || (t + n * 0.83) % B.every < B.shut ? B.to : 1;
      if (u.ears) for (const e of u.ears) e.rotation.x = ACT.ears * Math.max(a.boost, hit ? 0.7 : 0);
      if (u.legs) {
        u.tail.rotation.x = ACT.tail * a.boost;
        if (!still) u.tail.rotation.z += Math.sin(t * 22) * 0.16 * a.boost;
        if (!cheering) for (const [i, s] of [[0, -1], [1, 1]]) { // from the hip as it sits, to the shoulder with the paw up
          const leg = u.legs[i], rest = leg.userData.rest || (leg.userData.rest = leg.position.clone());
          leg.position.set(mix(rest.x, s * KART.paws.x, a.up), mix(rest.y, ACT.pawsY, a.up), rest.z);
          leg.rotation.x = ACT.paws * a.up; leg.rotation.z = s * ACT.pawsOut * a.up;
        }
      }
      if (u.wings) { u.wings[0].rotation.z -= ACT.wing * a.up; u.wings[1].rotation.z += ACT.wing * a.up; }
      if (u.neck) u.neck.rotation.x += 0.5 * a.boost - 0.35 * a.up; // the emu stretches forward in a boost, back in the air
      if (u.critter === 'quokka') u.head.rotation.x = 0.15 * a.boost - 0.35 * a.up;
    },
  };
}
