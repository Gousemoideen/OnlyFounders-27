/* ==========================================================================
   WebGL2 Mesh Text Hover — Vanilla JS Port
   Uses #F7B638 and #780115 chromatic split fringe with force = 20
   ========================================================================== */

const GRID_W = 96;
const GRID_H = 40;
const DRAG = 1.0; // force: 10 / 10 (half of 20)
const SPRING_K = 0.08;
const DAMPING = 0.9;
const DT = 0.1;
const CHROMA = 0.005;

const VERT_SRC = `#version 300 es
in vec2 aPos;
in vec2 aUv;
in vec2 aDisp;
out vec2 vUv;
out float vMag;
void main() {
    gl_Position = vec4(aPos + aDisp, 0.0, 1.0);
    vUv = aUv;
    vMag = length(aDisp);
}`;

const FRAG_SRC = `#version 300 es
precision highp float;
in vec2 vUv;
in float vMag;
out vec4 outColor;
uniform sampler2D uTex;
uniform float uChroma;
uniform vec3 uColorA;
uniform vec3 uColorB;
void main() {
    vec4 base = texture(uTex, vUv);
    if (uChroma > 0.0) {
        float o = uChroma * ${CHROMA.toFixed(5)} * clamp(vMag * 8.0, 0.0, 1.0);
        float aOff = texture(uTex, vUv + vec2(o, 0.0)).a;
        float bOff = texture(uTex, vUv - vec2(o, 0.0)).a;
        vec3 col = base.rgb * base.a;
        col += uColorA * max(0.0, aOff - base.a);
        col += uColorB * max(0.0, bOff - base.a);
        float aMax = max(base.a, max(aOff, bOff));
        outColor = vec4(col, aMax);
    } else {
        outColor = base;
    }
}`;

function compileShader(gl, type, src) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    console.error('MeshText shader error:', gl.getShaderInfoLog(sh));
    gl.deleteShader(sh);
    return null;
  }
  return sh;
}

function linkProgram(gl, vs, fs) {
  const p = gl.createProgram();
  gl.attachShader(p, vs);
  gl.attachShader(p, fs);
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    console.error('MeshText link error:', gl.getProgramInfoLog(p));
    gl.deleteProgram(p);
    return null;
  }
  return p;
}

function getLines(el) {
  // Split by <br> tags while preserving clean text per line
  const html = el.innerHTML;
  return html
    .split(/<br\s*\/?>/i)
    .map((chunk) => {
      const tmp = document.createElement('div');
      tmp.innerHTML = chunk;
      return tmp.textContent.replace(/\s+/g, ' ').trim();
    })
    .filter(Boolean);
}

function renderLinesToCanvas(el, canvasWidth, canvasHeight, padX, padY) {
  const cs = getComputedStyle(el);
  const dpr = window.devicePixelRatio || 1;
  const fontSize = parseFloat(cs.fontSize) * dpr;
  const lineHeightRaw = parseFloat(cs.lineHeight);
  const lineHeight = Number.isFinite(lineHeightRaw) ? lineHeightRaw * dpr : fontSize * 1.05;
  const fontWeight = cs.fontWeight || '800';
  const fontStyle = cs.fontStyle || 'normal';
  const fontFamily = cs.fontFamily || 'Plus Jakarta Sans, sans-serif';
  const textAlign = cs.textAlign || 'left';
  const letterSpacing = parseFloat(cs.letterSpacing);
  const color = cs.color || '#ffffff';

  const lines = getLines(el);
  const c = document.createElement('canvas');
  c.width = canvasWidth;
  c.height = canvasHeight;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, canvasWidth, canvasHeight);
  ctx.fillStyle = color;
  ctx.font = `${fontStyle} ${fontWeight} ${fontSize}px ${fontFamily}`;
  if ('letterSpacing' in ctx && Number.isFinite(letterSpacing)) {
    ctx.letterSpacing = `${letterSpacing * dpr}px`;
  }
  ctx.textBaseline = 'middle';

  let drawX = padX * dpr;
  if (textAlign === 'center') {
    ctx.textAlign = 'center';
    drawX = canvasWidth / 2;
  } else if (textAlign === 'right' || textAlign === 'end') {
    ctx.textAlign = 'right';
    drawX = canvasWidth - padX * dpr;
  } else {
    ctx.textAlign = 'left';
  }

  const innerH = canvasHeight - 2 * padY * dpr;
  const totalTextH = lines.length * lineHeight;
  const startY = padY * dpr + (innerH - totalTextH) / 2 + lineHeight / 2;

  lines.forEach((line, i) => {
    ctx.fillText(line, drawX, startY + i * lineHeight);
  });

  return c;
}

function createMeshInstance(el, pointerState) {
  const cs = getComputedStyle(el);
  if (cs.position === 'static') {
    el.style.position = 'relative';
  }

  const canvas = document.createElement('canvas');
  canvas.className = 'mesh-text-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  el.appendChild(canvas);

  const gl = canvas.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: true,
  });
  if (!gl) {
    canvas.remove();
    return null;
  }

  // Hide original text visually without losing layout box or screen-reader access
  el.classList.add('mesh-text-active');

  const vertCount = (GRID_W + 1) * (GRID_H + 1);
  const positions = new Float32Array(vertCount * 2);
  const uvs = new Float32Array(vertCount * 2);
  for (let y = 0; y <= GRID_H; y++) {
    for (let x = 0; x <= GRID_W; x++) {
      const i = y * (GRID_W + 1) + x;
      const u = x / GRID_W;
      const v = y / GRID_H;
      positions[i * 2] = u * 2 - 1;
      positions[i * 2 + 1] = 1 - v * 2;
      uvs[i * 2] = u;
      uvs[i * 2 + 1] = v;
    }
  }

  const indexCount = GRID_W * GRID_H * 6;
  const indices = new Uint32Array(indexCount);
  let idx = 0;
  for (let y = 0; y < GRID_H; y++) {
    for (let x = 0; x < GRID_W; x++) {
      const a = y * (GRID_W + 1) + x;
      const b = a + 1;
      const c = a + (GRID_W + 1);
      const d = c + 1;
      indices[idx++] = a;
      indices[idx++] = c;
      indices[idx++] = b;
      indices[idx++] = b;
      indices[idx++] = c;
      indices[idx++] = d;
    }
  }

  const disp = new Float32Array(vertCount * 2);
  const vel = new Float32Array(vertCount * 2);

  const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
  if (!vs || !fs) return null;
  const program = linkProgram(gl, vs, fs);
  if (!program) return null;

  const aPos = gl.getAttribLocation(program, 'aPos');
  const aUv = gl.getAttribLocation(program, 'aUv');
  const aDisp = gl.getAttribLocation(program, 'aDisp');
  const uTex = gl.getUniformLocation(program, 'uTex');
  const uChroma = gl.getUniformLocation(program, 'uChroma');
  const uColorA = gl.getUniformLocation(program, 'uColorA');
  const uColorB = gl.getUniformLocation(program, 'uColorB');

  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);

  const posBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
  gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const uvBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
  gl.bufferData(gl.ARRAY_BUFFER, uvs, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(aUv);
  gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 0, 0);

  const dispBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, dispBuf);
  gl.bufferData(gl.ARRAY_BUFFER, disp, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(aDisp);
  gl.vertexAttribPointer(aDisp, 2, gl.FLOAT, false, 0, 0);

  const idxBuf = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);

  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

  const padX = 28;
  const padY = 24;
  canvas.style.inset = `-${padY}px -${padX}px`;
  canvas.style.width = `calc(100% + ${padX * 2}px)`;
  canvas.style.height = `calc(100% + ${padY * 2}px)`;

  const rebuildTex = async () => {
    const w = Math.max(2, canvas.width);
    const h = Math.max(2, canvas.height);
    try {
      if (document.fonts?.ready) {
        await document.fonts.ready;
      }
    } catch {
      // ignore
    }
    const c2 = renderLinesToCanvas(el, w, h, padX, padY);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c2);
  };

  const resize = () => {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(2, Math.round(rect.width * dpr));
    const h = Math.max(2, Math.round(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
      rebuildTex();
    }
  };

  const ro = new ResizeObserver(resize);
  ro.observe(el);
  resize();
  rebuildTex();

  const cursor = { x: 99, y: 99, px: 99, py: 99, vx: 0, vy: 0, inside: false };
  let isVisible = true;

  const io = new IntersectionObserver(
    (entries) => {
      isVisible = entries[0]?.isIntersecting ?? true;
    },
    { rootMargin: '150px' }
  );
  io.observe(el);

  const tick = (now) => {
    if (!isVisible) return;

    const rect = canvas.getBoundingClientRect();
    if (
      pointerState.active &&
      pointerState.clientX >= rect.left &&
      pointerState.clientX <= rect.right &&
      pointerState.clientY >= rect.top &&
      pointerState.clientY <= rect.bottom
    ) {
      const nx = (pointerState.clientX - rect.left) / rect.width;
      const ny = (pointerState.clientY - rect.top) / rect.height;
      const x = nx * 2 - 1;
      const y = 1 - ny * 2;
      if (!cursor.inside) {
        cursor.px = x;
        cursor.py = y;
        cursor.inside = true;
      }
      cursor.x = x;
      cursor.y = y;
    } else if (cursor.inside) {
      cursor.inside = false;
      cursor.x = 99;
      cursor.y = 99;
      cursor.vx = 0;
      cursor.vy = 0;
    }

    cursor.vx = cursor.x - cursor.px;
    cursor.vy = cursor.y - cursor.py;
    if (Math.hypot(cursor.vx, cursor.vy) > 0.3) {
      cursor.vx = 0;
      cursor.vy = 0;
    }
    cursor.px = cursor.x;
    cursor.py = cursor.y;

    for (let i = 0; i < vertCount; i++) {
      const i2 = i * 2;
      const px = positions[i2];
      const py = positions[i2 + 1];
      const dx = disp[i2];
      const dy = disp[i2 + 1];

      const cx = cursor.x - (px + dx);
      const cy = cursor.y - (py + dy);
      const cd = Math.hypot(cx, cy);
      const proximity = Math.max(0, 1 / (1 + cd / 0.05) - 0.1);

      let vx = vel[i2];
      let vy = vel[i2 + 1];

      vx += cursor.vx * DRAG * proximity;
      vy += cursor.vy * DRAG * proximity;

      vx -= dx * SPRING_K;
      vy -= dy * SPRING_K;

      vx *= DAMPING;
      vy *= DAMPING;

      vel[i2] = vx;
      vel[i2 + 1] = vy;

      disp[i2] = Math.max(-1, Math.min(1, dx + vx * DT));
      disp[i2 + 1] = Math.max(-1, Math.min(1, dy + vy * DT));
    }

    gl.bindBuffer(gl.ARRAY_BUFFER, dispBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, disp);

    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    gl.useProgram(program);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(uTex, 0);
    gl.uniform1f(uChroma, 0.0);
    gl.uniform3f(uColorA, 1, 1, 1);
    gl.uniform3f(uColorB, 1, 1, 1);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    gl.bindVertexArray(vao);
    gl.drawElements(gl.TRIANGLES, indexCount, gl.UNSIGNED_INT, 0);
  };

  return { tick, rebuildTex };
}

export function initMeshTextAll(selector) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const pointerState = { clientX: 0, clientY: 0, active: false };
  window.addEventListener(
    'pointermove',
    (e) => {
      pointerState.clientX = e.clientX;
      pointerState.clientY = e.clientY;
      pointerState.active = true;
    },
    { passive: true }
  );
  window.addEventListener('pointerleave', () => {
    pointerState.active = false;
  });

  const targets = document.querySelectorAll(selector);
  const instances = [];
  targets.forEach((el) => {
    const inst = createMeshInstance(el, pointerState);
    if (inst) instances.push(inst);
  });

  if (!instances.length) return;

  // Re-render textures once fonts finish loading
  document.fonts?.ready.then(() => {
    instances.forEach((inst) => inst.rebuildTex());
  });

  const loop = (now) => {
    for (const inst of instances) {
      inst.tick(now);
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

