// Obloha: plynulý přechod od obzoru k nadhlavníku, slunce s halo a mraky, které plují po větru.
// Barvy jdou stejnou cestou jako zbytek scény (tónová křivka i sRGB), takže mlha u obzoru do oblohy přesně zapadne.
const Sky = (function () {
  // bezešvý šum: R = velké tvary, G = drobné okraje, B = řasy vysoko
  function noiseTexture() {
    const N = 256, data = new Uint8Array(N * N * 4), rnd = seededRandom(97);
    const field = function (base, octaves) {
      const out = new Float32Array(N * N);
      let amp = 1;
      for (let o = 0, cells = base; o < octaves; o++, cells *= 2) {
        const g = new Float32Array(cells * cells);
        for (let i = 0; i < g.length; i++) g[i] = rnd();
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
          const fx = x / N * cells, fy = y / N * cells, ix = Math.floor(fx), iy = Math.floor(fy);
          let tx = fx - ix, ty = fy - iy;
          tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
          const a = g[iy * cells + ix], b = g[iy * cells + (ix + 1) % cells], c = g[(iy + 1) % cells * cells + ix], d = g[(iy + 1) % cells * cells + (ix + 1) % cells];
          out[y * N + x] += amp * ((a * (1 - tx) + b * tx) * (1 - ty) + (c * (1 - tx) + d * tx) * ty);
        }
        amp *= 0.55;
      }
      let lo = 1e9, hi = -1e9;
      for (let i = 0; i < out.length; i++) { lo = Math.min(lo, out[i]); hi = Math.max(hi, out[i]); }
      for (let i = 0; i < out.length; i++) out[i] = (out[i] - lo) / (hi - lo);
      return out;
    };
    const big = field(4, 6), small = field(16, 4), high = field(3, 5);
    for (let i = 0; i < N * N; i++) { data[i * 4] = big[i] * 255; data[i * 4 + 1] = small[i] * 255; data[i * 4 + 2] = high[i] * 255; data[i * 4 + 3] = 255; }
    const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.needsUpdate = true;
    return t;
  }

  function create(scene, sunDir) {
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTop: { value: new THREE.Color(0.10, 0.28, 0.62) }, uHorizon: { value: new THREE.Color(0.6, 0.7, 0.8) }, uSunDir: { value: sunDir },
        uSunColor: { value: new THREE.Color(1, 0.9, 0.7) }, uGlow: { value: 1 }, uDisc: { value: 1 },
        uCloud: { value: new THREE.Color(1, 1, 1) }, uShade: { value: new THREE.Color(0.5, 0.55, 0.62) },
        uCover: { value: 0.3 }, uSoft: { value: 0.2 }, uHigh: { value: 0.3 }, uHaze: { value: 0.3 }, uFall: { value: 7 }, uDrift: { value: new THREE.Vector2() }, uNoise: { value: noiseTexture() }
      },
      vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: [
        'uniform vec3 uTop, uHorizon, uSunDir, uSunColor, uCloud, uShade;',
        'uniform float uGlow, uDisc, uCover, uSoft, uHigh, uHaze, uFall; uniform vec2 uDrift; uniform sampler2D uNoise;',
        'varying vec3 vDir;',
        'float dens(vec2 p) { vec4 a = texture2D(uNoise, p); float b = texture2D(uNoise, p * 3.7 + 0.37).g; return a.r * 0.76 + b * 0.24; }',
        'void main() {',
        '  vec3 d = normalize(vDir); float h = max(d.y, 0.0);',
        '  vec3 col = mix(uHorizon, uTop, 1.0 - exp(-h * 4.2));',
        '  float s = max(dot(d, uSunDir), 0.0);',
        '  col += uSunColor * uGlow * (pow(s, 6.0) * 0.10 + pow(s, 48.0) * 0.30);',
        '  float veil = 0.0;',
        '  if (d.y > 0.015) {',
        '    vec2 p = d.xz / (d.y + 0.16);',
        '    float ci = texture2D(uNoise, p * vec2(0.055, 0.19) + uDrift * 0.4).b;',      // řasy
        '    float ch = smoothstep(0.52, 0.95, ci) * uHigh * smoothstep(0.05, 0.35, h);',
        '    col = mix(col, uCloud, ch * 0.55);',
        '    vec2 q = p * 0.105 + uDrift;',
        '    float n = dens(q), edge = 1.0 - uCover;',
        '    float a = smoothstep(edge - uSoft * 0.5, edge + uSoft, n) * smoothstep(0.015, 0.13, h);',
        '    float lit = clamp(0.5 + (n - dens(q + uSunDir.xz * 0.022)) * 5.0, 0.0, 1.0);',
        '    float thick = smoothstep(edge, edge + 0.42, n);',
        '    vec3 cl = mix(uShade, uCloud, clamp(lit * 0.75 + 0.42 - thick * 0.42, 0.0, 1.0));',
        '    cl += uSunColor * uGlow * pow(s, 10.0) * (1.0 - thick) * 0.55;',             // prosvícené okraje proti slunci
        '    cl = mix(uHorizon, cl, smoothstep(0.02, 0.30, h));',
        '    col = mix(col, cl, a * 0.96); veil = a;',
        '  }',
        '  col += uSunColor * uDisc * (smoothstep(0.99945, 0.9998, s) * 9.0 + pow(s, 900.0) * 1.4) * (1.0 - veil * 0.97);',
        '  col = mix(col, uHorizon, uHaze * exp(-h * uFall));',
        '  gl_FragColor = vec4(col, 1.0);',
        '  #include <tonemapping_fragment>',
        '  #include <encodings_fragment>',
        '}'
      ].join('\n'),
      side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false
    });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), mat);
    dome.renderOrder = -10;
    dome.frustumCulled = false;
    dome.onBeforeRender = function (r, s, camera) { dome.position.setFromMatrixPosition(camera.matrixWorld); dome.updateMatrixWorld(); dome.modelViewMatrix.multiplyMatrices(camera.matrixWorldInverse, dome.matrixWorld); };
    scene.add(dome);
    return mat;
  }
  return { create: create };
})();
