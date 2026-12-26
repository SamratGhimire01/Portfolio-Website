// Gives a flat portrait depth, so it turns a little with the mouse.
// Needs two files: the picture and its depth file. No libraries.
// <div class="p3d" data-depth="portrait-depth.json"><img src="portrait.webp" ...></div>
(() => {
  const PAD = 0.08;                 // room around the picture for the turn
  const YAW = 9, PITCH = 5;         // largest turn, in degrees, with a mouse
  const SWAY = 3.2;                 // slow drift on a phone or when the mouse rests
  const FADE = [0.7, 0.97];         // the picture fades out at the bottom; the CSS mask does the same for the still one

  const VERT = `
    attribute vec4 p;               // x, y, depth, how much it follows the head
    attribute vec3 n;
    uniform vec2 size, pivot, turn;
    uniform float s;
    varying vec2 uv; varying float light;
    vec3 rot(vec3 v, vec2 a) {
      vec2 c = cos(a), d = sin(a);
      v = vec3(v.x * c.x - v.z * d.x, v.y, v.x * d.x + v.z * c.x);
      return vec3(v.x, v.y * c.y - v.z * d.y, v.y * d.y + v.z * c.y);
    }
    void main() {
      uv = p.xy;
      float far = 2600. * s;        // distance of the eye
      float z = p.z * s;
      vec2 mid = pivot * size;
      vec3 o = vec3((p.xy * size - mid) * (far + z) / far, z - 330. * s);
      vec2 a = turn * mix(.22, 1., p.w);
      vec3 q = rot(o, a);
      float w = (far + q.z + 330. * s) / far;
      vec2 at = (q.xy / w + mid) / size;
      vec3 L = normalize(vec3(-.45, -.6, -.7));
      light = 1. + .3 * (dot(rot(n, a), L) - dot(n, L));   // exactly 1 when it faces you
      at = (at + ${PAD}) / (1. + 2. * ${PAD}) * 2. - 1.;
      gl_Position = vec4(at.x * w, -at.y * w, (q.z / (1500. * s)) * w, w);
    }`;
  const FRAG = `
    precision mediump float;
    uniform sampler2D pic; varying vec2 uv; varying float light;
    void main() {
      vec4 c = texture2D(pic, uv, -.6);
      if (c.a < .02) discard;
      float fade = 1. - smoothstep(${FADE[0]}, ${FADE[1]}, uv.y);
      gl_FragColor = vec4(min(c.rgb * light, vec3(c.a)), c.a) * fade;
    }`;

  const bytes = b => Uint8Array.from(atob(b), c => c.charCodeAt(0));

  async function start(box) {
    const img = box.querySelector('img');
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;   // still picture stays
    const [d] = await Promise.all([fetch(box.dataset.depth).then(r => r.json()), img.decode()]);

    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = `position:absolute;left:${-PAD * 100}%;top:${-PAD * 100}%;width:${100 + PAD * 200}%;height:${100 + PAD * 200}%;pointer-events:none`;
    const gl = canvas.getContext('webgl', { alpha: true, antialias: false, powerPreference: 'low-power' });
    if (!gl) return;

    // the mesh
    const { nx, ny, w, h, s } = d, zb = bytes(d.z), tb = bytes(d.t);
    const z = new Float32Array(nx * ny).map((_, i) => (zb[2 * i] + 256 * zb[2 * i + 1]) / 65535 * 700);
    const v = new Float32Array(nx * ny * 7), at = (i, j) => z[Math.min(ny - 1, Math.max(0, j)) * nx + Math.min(nx - 1, Math.max(0, i))] * s;
    const gx = w / (nx - 1), gy = h / (ny - 1);
    for (let j = 0, k = 0; j < ny; j++) for (let i = 0; i < nx; i++, k += 7) {
      const a = (at(i + 1, j) - at(i - 1, j)) / (2 * gx), b = (at(i, j + 1) - at(i, j - 1)) / (2 * gy), l = Math.hypot(a, b, 1);
      v.set([i / (nx - 1), j / (ny - 1), z[j * nx + i], tb[j * nx + i] / 255, a / l, b / l, -1 / l], k);
    }
    const f = new Uint16Array((nx - 1) * (ny - 1) * 6);
    for (let j = 0, k = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++, k += 6) {
      const a = j * nx + i; f.set([a, a + 1, a + nx, a + 1, a + nx + 1, a + nx], k);
    }

    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
      const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh); gl.attachShader(prog, sh);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;            // still picture stays
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, f, gl.STATIC_DRAW);
    for (const [name, n, off] of [['p', 4, 0], ['n', 3, 16]]) {
      const a = gl.getAttribLocation(prog, name); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, n, gl.FLOAT, false, 28, off);
    }
    const U = n => gl.getUniformLocation(prog, n), turn = U('turn');
    gl.uniform2f(U('size'), w, h); gl.uniform2f(U('pivot'), ...d.pivot); gl.uniform1f(U('s'), s);

    // the picture, on a 1024 square so that it stays sharp when shown small
    const sq = document.createElement('canvas'); sq.width = sq.height = 1024;
    const ctx = sq.getContext('2d'); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(img, 0, 0, 1024, 1024);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sq);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);

    const draw = (yaw, pitch) => {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform2f(turn, yaw * Math.PI / 180, pitch * Math.PI / 180);
      gl.drawElements(gl.TRIANGLES, f.length, gl.UNSIGNED_SHORT, 0);
    };
    let x = 0, y = 0;
    const size = () => {
      const r = Math.min(devicePixelRatio || 1, 2), W = box.clientWidth * (1 + 2 * PAD), H = box.clientHeight * (1 + 2 * PAD);
      canvas.width = Math.round(W * r); canvas.height = Math.round(H * r); draw(x, y);
    };
    box.append(canvas); size(); img.style.opacity = 0;
    new ResizeObserver(size).observe(box);

    // the movement
    let tx = 0, ty = 0, last = -1e9, prev = 0, id = 0, seen = true, t0 = 0;
    const lead = e => {
      const r = box.getBoundingClientRect(), c = n => Math.max(-1, Math.min(1, n));
      tx = YAW * c((e.clientX - r.left - r.width / 2) / (innerWidth / 2));
      ty = PITCH * c((e.clientY - r.top - r.height * .45) / (innerHeight / 2));
      last = performance.now();
    };
    addEventListener('pointermove', lead, { passive: true });
    const step = now => {
      id = requestAnimationFrame(step);
      const idle = now - last > 2500;
      if (idle && now - prev < 30) return;            // the slow drift needs no more than 30 frames a second
      const dt = Math.min(.1, (now - prev) / 1000); prev = now;
      t0 += dt;
      if (idle) { tx = SWAY * Math.sin(t0 * .75); ty = SWAY * .4 * Math.sin(t0 * .5); }
      const k = 1 - Math.exp(-dt * (idle ? 1.6 : 6));
      x += (tx - x) * k; y += (ty - y) * k;
      draw(x, y);
    };
    const run = () => { const on = seen && !document.hidden; if (on && !id) { prev = performance.now(); id = requestAnimationFrame(step); } if (!on && id) { cancelAnimationFrame(id); id = 0; } };
    new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; run(); }).observe(box);
    document.addEventListener('visibilitychange', run);
    canvas.addEventListener('webglcontextlost', () => { seen = false; run(); canvas.remove(); img.style.opacity = 1; });
    run();
    return { draw, canvas, gl };
  }
  window.portrait3d = start;
  document.querySelectorAll('.p3d').forEach(b => start(b).catch(() => {}));  // on any trouble the still picture stays
})();
