/* ==========================================================================
   CurvedLensCarousel — MOBILE COPY for /m and /m/partner
   Adapted from /curved-lens.js (desktop file is unchanged):
   - root-absolute image paths (phone-sized WebP in /m/img/ed1, JPEG fallback)
   - NO page-scroll syncing: swipe / flick on the canvas + arrow buttons + keys
   - canvas keeps touch-action: pan-y so vertical page scrolling still works
   - returns true when WebGL started, false so the caller can show a swipe strip
   - draws only while on screen (IntersectionObserver), one WebGL context
   - photos download only when the gallery is near; one warm-up frame at init
   ========================================================================== */

const VERT =
  'attribute vec2 aPos;' +
  'uniform vec2 uRes;uniform vec2 uSize;uniform float uX;uniform float uBend;uniform float uVel;uniform float uIntro;uniform float uLift;' +
  'varying vec2 vUv;varying float vX;' +
  'void main(){' +
  'vec2 p=vec2(uX+(aPos.x-.5)*uSize.x,(aPos.y-.5)*uSize.y);' +
  'p.y-=(1.-uIntro)*uSize.y*.9;' +
  'vec2 n=p/(uRes*.5);' +
  'float x=clamp(n.x,-1.4,1.4);' +
  'n.y*=1.+uBend*x*x;' +
  'n.y+=uVel*.05*sin(aPos.x*3.14159)*(aPos.y-.5);' +
  'n.x*=1.-.06*uBend*x*x;n.y+=uLift;' +
  'vUv=aPos;vX=x;' +
  'gl_Position=vec4(n,0.,1.);}';

const FRAG =
  'precision highp float;' +
  'uniform sampler2D uTex;uniform vec2 uSize;uniform float uAspect;uniform float uVel;uniform float uIntro;uniform float uShift;uniform float uReady;' +
  'varying vec2 vUv;varying float vX;' +
  'float box(vec2 q,vec2 b,float r){vec2 d=abs(q)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}' +
  'void main(){' +
  'float a=uSize.x/uSize.y;vec2 uv=vUv-.5;' +
  'if(uAspect>a)uv.x*=a/uAspect;else uv.y*=uAspect/a;' +
  'uv=uv/1.12+.5;uv.x+=uShift;' +
  'float ca=(.0012+.0045*vX*vX)*(1.+abs(uVel)*1.2);' +
  'vec3 c=vec3(texture2D(uTex,uv+vec2(ca,0.)).r,texture2D(uTex,uv).g,texture2D(uTex,uv-vec2(ca,0.)).b);' +
  'c=mix(vec3(.22,.02,.05),c,uReady);' +
  'c*=1.-.42*min(1.,vX*vX);' +
  'float d=box((vUv-.5)*uSize,uSize*.5,14.);' +
  'float rim=smoothstep(-5.,0.,d);' +
  'c+=rim*.10;' +
  'c+=.07*smoothstep(.55,1.,vUv.y)*(1.-abs(vX));' +
  'float al=smoothstep(.75,-.75,d)*uIntro;' +
  'gl_FragColor=vec4(c*al,al);}';

const wrap = (i, n) => (n > 0 ? ((i % n) + n) % n : 0);
const offsetOf = (i, pos, n) => (n <= 0 ? 0 : wrap(i - pos + n / 2, n) - n / 2);
const restFor = (pos, velocity, max = 3) =>
  Math.round(pos + Math.max(-max, Math.min(max, velocity * 0.18)));

function springStep(pos, vel, target, dt, omega = 11) {
  const a = (target - pos) * omega * omega - vel * 2 * omega;
  const v = vel + a * dt;
  return [pos + v * dt, v];
}

function cardSize(w, h) {
  const baseCw = Math.min(w < 640 ? w * 0.56 : w * 0.24, h * 0.36);
  return [Math.round(baseCw * 1.25), Math.round(baseCw * 1.25)];
}

const pad2 = (n) => (n < 10 ? '0' + n : String(n));

function compileShader(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  return s;
}

function createGrid(segX, segY) {
  const out = [];
  for (let y = 0; y < segY; y++) {
    for (let x = 0; x < segX; x++) {
      const x0 = x / segX;
      const x1 = (x + 1) / segX;
      const y0 = y / segY;
      const y1 = (y + 1) / segY;
      out.push(x0, y0, x1, y0, x0, y1, x0, y1, x1, y0, x1, y1);
    }
  }
  return new Float32Array(out);
}

export function initCurvedLensGallery(sectionSelector = '#gallery') {
  const section = document.querySelector(sectionSelector);
  const root = section ? section.querySelector('.clc-root') : null;
  const canvas = root ? root.querySelector('.clc-canvas') : null;
  if (!section || !root || !canvas) return false;

  const img = (name) => ({ webp: `/m/img/gallery/${name}.webp`, jpg: `/assets/edition1/${name}.jpg` });
  const slides = [
    {
      title: 'The Finalists',
      kicker: 'Only Founders · Edition 1',
      caption: 'Top builders from 10+ colleges on the VIT Chennai Grand Finale stage.',
      image: img('ed1-finalists'),
    },
    {
      title: 'MG Auditorium',
      kicker: 'Only Founders · Edition 1',
      caption: '300 finalists packed MG Auditorium for the flagship entrepreneurship showdown.',
      image: img('ed1-venue'),
    },
    {
      title: 'Crowned on Stage',
      kicker: 'Only Founders · Edition 1',
      caption: 'Winners taking the stage after building, marketing, and pitching live.',
      image: img('ed1-winners'),
    },
    {
      title: 'Founder Sessions',
      kicker: 'Only Founders · Edition 1',
      caption: 'Industry founders and VCs sharing candid feedback during the finale.',
      image: img('ed1-session'),
    },
    {
      title: 'Packed House',
      kicker: 'Only Founders · Edition 1',
      caption: 'Faculty, judges, and student founders filling the auditorium.',
      image: img('ed1-crowd'),
    },
    {
      title: 'Hackathrone',
      kicker: 'MIC Flagship · Grand Finale',
      caption: 'MIC’s high-energy overnight sprint inside MG Auditorium.',
      image: img('mic-hackathrone'),
    },
    {
      title: 'Live Demos',
      kicker: 'MIC Flagship · Builders',
      caption: 'Teams pitching and demoing live products to mentors.',
      image: img('mic-recursion'),
    },
    {
      title: 'Jury Review',
      kicker: 'MIC Flagship · Judging',
      caption: 'Judging panel evaluating live technical builds.',
      image: img('mic-howhackers'),
    },
  ];

  const n = slides.length;
  const copyEl = root.querySelector('.clc-copy');
  const kickerEl = root.querySelector('.clc-kicker');
  const titleLineEl = root.querySelector('.clc-line');
  const capEl = root.querySelector('.clc-cap');
  const countEl = root.querySelector('.clc-count');
  const barFill = root.querySelector('.clc-bar > span');
  const prevBtn = root.querySelector('[data-clc-prev]');
  const nextBtn = root.querySelector('[data-clc-next]');

  const renderCopy = (idx) => {
    const s = slides[idx] || slides[0];
    if (kickerEl) kickerEl.textContent = s.kicker || '';
    if (capEl) capEl.textContent = s.caption || '';
    if (titleLineEl) {
      titleLineEl.innerHTML = '';
      const words = s.title.split(' ');
      let charOffset = 0;
      words.forEach((word, w) => {
        const wordSpan = document.createElement('span');
        wordSpan.style.display = 'inline-block';
        wordSpan.style.whiteSpace = 'nowrap';
        for (const ch of word) {
          const chSpan = document.createElement('span');
          chSpan.className = 'clc-ch';
          chSpan.style.transitionDelay = `${60 + charOffset * 24}ms`;
          chSpan.textContent = ch;
          wordSpan.appendChild(chSpan);
          charOffset++;
        }
        titleLineEl.appendChild(wordSpan);
        if (w < words.length - 1) {
          titleLineEl.appendChild(document.createTextNode(' '));
          charOffset++;
        }
      });
    }
    if (copyEl) {
      copyEl.classList.remove('clc-in');
      requestAnimationFrame(() => requestAnimationFrame(() => copyEl.classList.add('clc-in')));
    }
    if (countEl) {
      countEl.innerHTML = `${pad2(idx + 1)} <i>/ ${pad2(n)}</i>`;
    }
    if (barFill) {
      barFill.style.transform = `scaleX(${((idx + 1) / n).toFixed(4)})`;
    }
  };

  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, antialias: false, alpha: true, powerPreference: 'low-power' });
  if (!gl) {
    renderCopy(0);
    return false;
  }

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const prog = gl.createProgram();
  gl.attachShader(prog, compileShader(gl, gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, compileShader(gl, gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    renderCopy(0);
    return false;
  }

  gl.useProgram(prog);
  const mesh = createGrid(36, 12);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, mesh, gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const u = {};
  for (const k of ['uRes', 'uSize', 'uX', 'uBend', 'uVel', 'uIntro', 'uTex', 'uAspect', 'uShift', 'uReady', 'uLift']) {
    u[k] = gl.getUniformLocation(prog, k);
  }
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

  const bend = 0.55;
  let W = 1, H = 1, dpr = 1, cw = 1, ch = 1, gap = 1;
  let pos = 0, vel = 0, target = 0;
  let intro = reduced.matches ? 1 : 0;
  let introStart = -1;
  let dragging = false, dragX = 0, dragPos = 0, lastX = 0, lastT = 0, flick = 0;
  let raf = 0, last = 0, visible = false, current = -1;

  const draw = () => {
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(u.uRes, W, H);
    gl.uniform2f(u.uSize, cw, ch);
    gl.uniform1f(u.uBend, bend);
    gl.uniform1f(u.uVel, reduced.matches ? 0 : Math.max(-1, Math.min(1, vel * 0.12)));
    gl.uniform1f(u.uLift, 0);
    const step = cw + gap;
    for (let i = 0; i < n; i++) {
      const d = offsetOf(i, pos, n);
      const x = d * step;
      if (Math.abs(x) > W * 0.5 + step * 1.5) continue;
      const order = Math.abs(d);
      const t = Math.max(0, Math.min(1, (intro - order * 0.12) / 0.6));
      const e = 1 - Math.pow(1 - t, 3);
      gl.bindTexture(gl.TEXTURE_2D, tex[i].t);
      gl.uniform1f(u.uX, x);
      gl.uniform1f(u.uIntro, e);
      gl.uniform1f(u.uAspect, tex[i].aspect);
      gl.uniform1f(u.uReady, tex[i].ready ? 1 : 0);
      gl.uniform1f(u.uShift, Math.max(-0.05, Math.min(0.05, -d * 0.035)));
      gl.drawArrays(gl.TRIANGLES, 0, mesh.length / 2);
    }
  };

  const frame = (now) => {
    raf = 0;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    last = now;
    if (intro < 1) {
      if (introStart < 0) introStart = now;
      intro = Math.min(1.5, (now - introStart) / 1100);
      if (intro >= 1.5) intro = 1;
    }
    if (!dragging) {
      if (reduced.matches) {
        pos = target;
        vel = 0;
      } else {
        [pos, vel] = springStep(pos, vel, target, dt);
      }
    }
    const idx = wrap(Math.round(pos), n);
    if (idx !== current) {
      current = idx;
      renderCopy(idx);
    }
    draw();
    const settled = !dragging && Math.abs(target - pos) < 0.0005 && Math.abs(vel) < 0.001 && (intro >= 1 || reduced.matches);
    if (settled) {
      pos = target;
      draw();
      last = 0;
    } else if (visible) {
      raf = requestAnimationFrame(frame);
    }
  };

  function kick() {
    if (!raf && visible) raf = requestAnimationFrame(frame);
  }

  const tex = slides.map((s) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([56, 2, 9, 255]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const entry = { t, aspect: 1.33, ready: false };
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      entry.aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
      entry.ready = true;
      kick();
    };
    img.onerror = () => {
      if (img.src.indexOf('.webp') !== -1) img.src = s.image.jpg;
    };
    entry.load = () => { if (!img.src) img.src = s.image.webp; };
    return entry;
  });
  // Photos download only once the gallery is near the viewport
  let photosRequested = false;
  const requestPhotos = () => {
    if (photosRequested) return;
    photosRequested = true;
    tex.forEach((e) => e.load());
  };

  const resize = (w, h) => {
    W = Math.max(1, w);
    H = Math.max(1, h);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    [cw, ch] = cardSize(W, H);
    gap = cw * 0.14;
    gl.viewport(0, 0, canvas.width, canvas.height);
    kick();
  };

  const go = (dir) => {
    target = Math.max(0, Math.min(n - 1, Math.round(target) + dir));
    kick();
  };

  prevBtn?.addEventListener('click', () => go(-1));
  nextBtn?.addEventListener('click', () => go(1));

  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    dragging = true;
    dragX = lastX = e.clientX;
    lastT = e.timeStamp;
    dragPos = pos;
    flick = 0;
    canvas.setPointerCapture(e.pointerId);
    kick();
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const step = cw + gap;
    const p = dragPos - (e.clientX - dragX) / step;
    const dts = Math.max(1, e.timeStamp - lastT) / 1000;
    flick = flick * 0.6 + (-(e.clientX - lastX) / step / dts) * 0.4;
    vel = flick;
    lastX = e.clientX;
    lastT = e.timeStamp;
    pos = p;
    kick();
  });

  const endDrag = () => {
    if (!dragging) return;
    dragging = false;
    target = Math.max(0, Math.min(n - 1, restFor(pos, flick)));
    vel = flick;
    kick();
  };

  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  root.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') go(1);
    else if (e.key === 'ArrowLeft') go(-1);
    else return;
    e.preventDefault();
  });

  if (reduced.addEventListener) reduced.addEventListener('change', kick);

  const ro = new ResizeObserver((entries) => {
    const r = entries[0]?.contentRect;
    if (r) resize(r.width, r.height);
  });
  ro.observe(root);

  const io = new IntersectionObserver((entries) => {
    visible = entries[0]?.isIntersecting ?? false;
    if (visible) kick();
  }, { rootMargin: '120px' });
  io.observe(root);
  const near = new IntersectionObserver((entries) => {
    if (entries[0] && entries[0].isIntersecting) { near.disconnect(); requestPhotos(); }
  }, { rootMargin: '900px 0px' });
  near.observe(root);

  // Warm-up: one hidden frame now, so the GPU builds its shader pipeline while
  // the page is idle instead of when the gallery scrolls into view.
  W = Math.max(1, root.clientWidth);
  H = Math.max(1, root.clientHeight);
  dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  [cw, ch] = cardSize(W, H);
  gap = cw * 0.14;
  gl.viewport(0, 0, canvas.width, canvas.height);
  draw();

  renderCopy(0);
  return true;
}
