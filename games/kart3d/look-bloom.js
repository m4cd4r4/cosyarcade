// kart3d: the bloom rows' composer (docs/kart3d/PROJECT-PLAN.md, "P1b in detail"), split out of look-apply.js. It never
// draws on its own: look-apply.js makes it the first time a bloom row is applied and draws through it in drawFrame, so
// the one look path holds (tests/kart3d-look-path.test.mjs).
import * as THREE from '../../vendor/three.module.js';
import { EffectComposer } from '../../vendor/postprocessing/EffectComposer.js';
import { RenderPass } from '../../vendor/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '../../vendor/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '../../vendor/postprocessing/OutputPass.js';
import { GLOW } from './look.js';

const _buf = new THREE.Vector2();
// LuminosityHighPassShader's fragment shader (r170) with max(r, g, b) in place of luminance.
const BRIGHT_MAX = `
uniform sampler2D tDiffuse;
uniform vec3 defaultColor;
uniform float defaultOpacity;
uniform float luminosityThreshold;
uniform float smoothWidth;
varying vec2 vUv;
void main() {
  vec4 texel = texture2D( tDiffuse, vUv );
  float v = max( texel.r, max( texel.g, texel.b ) );
  vec4 outputColor = vec4( defaultColor.rgb, defaultOpacity );
  float alpha = smoothstep( luminosityThreshold, luminosityThreshold + smoothWidth, v );
  gl_FragColor = mix( outputColor, texel, alpha );
}`;
// The composer for the bloom rows (plan, "P1b in detail"): its own half-float target with 4 samples, so the bloom rows
// keep the renderer's edge smoothing; the scene, the bloom pass, then OutputPass last (Neutral tone mapping and sRGB,
// read from the renderer). Its size follows the drawing buffer, checked every frame. Throws, naming what failed, when
// the browser will not make the target, so the check stops with a message instead of drawing less (K0's rule).
export function makeComposer(renderer) {
  renderer.getDrawingBufferSize(_buf);
  const rt = new THREE.WebGLRenderTarget(_buf.x, _buf.y, { type: THREE.HalfFloatType, samples: GLOW.samples });
  rt.texture.name = 'kart3d.bloom.rt1';
  const composer = new EffectComposer(renderer, rt);
  composer.setPixelRatio(1);
  const render = new RenderPass(null, null);
  const bloom = new UnrealBloomPass(_buf.clone(), GLOW.strength, GLOW.radius, GLOW.threshold);
  bloom.highPassUniforms.smoothWidth.value = GLOW.smooth;
  // Brightness for the threshold is the largest of R, G and B, not luminance: the set is blue (pickups) and orange
  // (flames), whose luminance is low, so a luminance threshold above the lit scene could only be passed by washing
  // them out to white. The vendored shader is left as copied; this pass's own material gets the one-line change.
  bloom.materialHighPassFilter.fragmentShader = BRIGHT_MAX;
  bloom.materialHighPassFilter.needsUpdate = true;
  const output = new OutputPass();
  composer.addPass(render); composer.addPass(bloom); composer.addPass(output);
  const c = {
    composer, render, bloom, output,
    sync() {
      renderer.getDrawingBufferSize(_buf);
      if (composer.renderTarget1.width !== _buf.x || composer.renderTarget1.height !== _buf.y) composer.setSize(_buf.x, _buf.y);
    },
    draw(scene, camera) { c.sync(); render.scene = scene; render.camera = camera; composer.render(); },
  };
  // Prove the targets now: draw nothing through the composer twice (OutputPass swaps the two targets each frame, so
  // the scene is drawn into each in turn) and read back their framebuffers and samples.
  const empty = new THREE.Scene(), cam = new THREE.PerspectiveCamera();
  c.draw(empty, cam); c.draw(empty, cam);
  const p = post(renderer, c);
  if (p.complete !== true) throw new Error(`the bloom rows' drawing target could not be made (${p.complete})`);
  if (p.samples !== GLOW.samples) throw new Error(`the bloom rows' drawing target has ${p.samples} samples, not ${GLOW.samples}`);
  return c;
}
// What the composer is, read from the live objects: the samples the browser gave (the target's own renderbuffer, not
// the setting), whether its framebuffer is complete, the last pass, the tone mapping and the sizes.
export function post(renderer, c) {
  // The scene is drawn into the composer's two targets in turn (OutputPass swaps them each frame), so both are read:
  // the samples are the fewer of the two, and complete only when both are.
  const gl = renderer.getContext(), rt = c.composer.renderTarget1;
  const one = (t) => {
    const props = renderer.properties.get(t);
    let samples = null, complete = 'not made';
    const rb = props.__webglColorRenderbuffer && props.__webglColorRenderbuffer[0];
    if (rb) {
      const was = gl.getParameter(gl.RENDERBUFFER_BINDING);
      gl.bindRenderbuffer(gl.RENDERBUFFER, rb); samples = gl.getRenderbufferParameter(gl.RENDERBUFFER, gl.RENDERBUFFER_SAMPLES);
      gl.bindRenderbuffer(gl.RENDERBUFFER, was);
    } else if (props.__useRenderToTexture) samples = t.samples; // EXT_multisampled_render_to_texture: no renderbuffer to read
    const fb = props.__webglMultisampledFramebuffer || props.__webglFramebuffer;
    if (fb) {
      const was = gl.getParameter(gl.FRAMEBUFFER_BINDING);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      const s = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
      gl.bindFramebuffer(gl.FRAMEBUFFER, was);
      complete = s === gl.FRAMEBUFFER_COMPLETE ? true : `framebuffer status 0x${s.toString(16)}`;
    }
    return { samples, complete };
  };
  const a = one(c.composer.renderTarget1), b = one(c.composer.renderTarget2);
  const samples = a.samples === null || b.samples === null ? null : Math.min(a.samples, b.samples);
  const complete = a.complete === true && b.complete === true ? true : a.complete !== true ? a.complete : b.complete;
  renderer.getDrawingBufferSize(_buf);
  const passes = c.composer.passes, last = passes[passes.length - 1];
  return {
    samples, complete, last: last && last.isOutputPass ? 'OutputPass' : last ? last.constructor.name : null,
    toneMapping: renderer.toneMapping === THREE.NeutralToneMapping ? 'Neutral' : String(renderer.toneMapping),
    size: [rt.width, rt.height], buffer: [_buf.x, _buf.y], bloomOn: c.bloom.enabled, threshold: c.bloom.threshold,
  };
}
