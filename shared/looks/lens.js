// A miniature-photo lens for the two looks: the picture is drawn once, blurred at a quarter of its size, and the blur
// is let in above and below the cat, as a close-up photo of a small model has it. Tone, vignette and grain go on last.
import * as THREE from '../../vendor/three.module.js';

const VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
export class Lens {
  constructor(renderer, { near = 0.2, far = 0.62, vignette = 0.28, tint = '#3a2a1c', max = 1 } = {}) {
    this.r = renderer;
    const opt = { type: THREE.HalfFloatType, depthBuffer: false };
    this.full = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
    this.a = new THREE.WebGLRenderTarget(4, 4, opt); this.b = new THREE.WebGLRenderTarget(4, 4, opt);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false;
    this.scene = new THREE.Scene(); this.scene.add(this.quad); this.cam = new THREE.Camera();
    this.blur = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false, toneMapped: false, uniforms: { t: { value: null }, d: { value: new THREE.Vector2() } }, vertexShader: VS,
      fragmentShader: `varying vec2 vUv; uniform sampler2D t; uniform vec2 d;
        void main() { vec4 c = texture2D(t, vUv) * 0.204;
          c += (texture2D(t, vUv + d * 1.41) + texture2D(t, vUv - d * 1.41)) * 0.304;
          c += (texture2D(t, vUv + d * 3.29) + texture2D(t, vUv - d * 3.29)) * 0.094; gl_FragColor = c; }`,
    });
    this.out = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false, vertexShader: VS,
      uniforms: { t: { value: null }, s: { value: null }, focus: { value: 0.5 }, band: { value: new THREE.Vector3(near, far, max) }, vig: { value: vignette }, tint: { value: new THREE.Color(tint) }, asp: { value: 1 } },
      fragmentShader: `varying vec2 vUv; uniform sampler2D t, s; uniform float focus, vig, asp; uniform vec3 band, tint;
        void main() { float k = smoothstep(band.x, band.y, abs(vUv.y - focus)) * band.z;
          vec3 c = mix(texture2D(t, vUv).rgb, texture2D(s, vUv).rgb, k);
          vec2 q = vUv - 0.5; q.x *= min(asp, 1.4); c = mix(c, c * tint, smoothstep(0.35, 1.0, length(q)) * vig);
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.012; }`,
    });
  }

  size(w, h) {
    const a = Math.ceil(w / 4), b = Math.ceil(h / 4);
    this.full.setSize(w, h); this.a.setSize(a, b); this.b.setSize(a, b); this.out.uniforms.asp.value = w / h;
  }

  pass(mat, to) { this.quad.material = mat; this.r.setRenderTarget(to); this.r.render(this.scene, this.cam); }

  draw(scene, camera, focus) {
    const r = this.r, u = this.blur.uniforms, w = this.a.width, h = this.a.height, o = this.out.uniforms;
    r.setRenderTarget(this.full); r.render(scene, camera);
    const seen = { calls: r.info.render.calls, tris: r.info.render.triangles };
    for (const [from, to, x, y] of [[this.full, this.a, 1, 0], [this.a, this.b, 0, 1], [this.b, this.a, 1.8, 0], [this.a, this.b, 0, 1.8]]) { u.t.value = from.texture; u.d.value.set(x / w, y / h); this.pass(this.blur, to); }
    o.t.value = this.full.texture; o.s.value = this.b.texture; o.focus.value = focus;
    this.pass(this.out, null);
    return seen;
  }
}
