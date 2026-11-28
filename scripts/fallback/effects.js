/**
 * TRAY Control Deck 사이트 이펙트 엔진 — 폴백 구현
 * (본체 themes/runtime/themefx.js 가 아직 전달되지 않았을 때 사용된다.
 *  sync-runtime.mjs 가 본체 파일을 찾으면 이 모듈 대신 어댑터를 생성한다.)
 *
 * 규칙: canvas 는 DPR 최대 2, 저사양이면 입자 수 절반, 화면 밖/탭 숨김이면 정지,
 *       prefers-reduced-motion: reduce 면 정적 프레임 1장만 그린다.
 */

const reduceMedia =
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;

export function prefersReducedMotion() {
  return Boolean(reduceMedia && reduceMedia.matches);
}

function isLowEndDevice() {
  const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency : undefined;
  return typeof cores === 'number' && cores > 0 && cores <= 4;
}

/* ------------------------------------------------------------
   하나의 rAF 루프로 모든 캔버스를 그린다.
   ------------------------------------------------------------ */

const running = new Set();
let rafId = 0;
let lastTime = 0;
let pauseDepth = 0;

function loop(now) {
  const seconds = now / 1000;
  const dt = lastTime ? Math.min(64, now - lastTime) : 16.7;
  lastTime = now;

  for (const instance of running) {
    instance.update(dt);
    instance.draw(seconds);
  }

  if (running.size > 0 && pauseDepth === 0) {
    rafId = requestAnimationFrame(loop);
  } else {
    rafId = 0;
    lastTime = 0;
  }
}

function ensureLoop() {
  if (!rafId && running.size > 0 && pauseDepth === 0) {
    rafId = requestAnimationFrame(loop);
  }
}

function pauseAll() {
  pauseDepth += 1;
  if (rafId) {
    cancelAnimationFrame(rafId);
    rafId = 0;
  }
  lastTime = 0;
}

function resumeAll() {
  pauseDepth = Math.max(0, pauseDepth - 1);
  ensureLoop();
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pauseAll();
    else resumeAll();
  });
}

/* ------------------------------------------------------------
   캔버스 준비
   ------------------------------------------------------------ */

function prepare(canvas, resolution) {
  const rect = canvas.getBoundingClientRect();
  const cssWidth = Math.max(1, Math.round(rect.width || canvas.clientWidth || 320));
  const cssHeight = Math.max(1, Math.round(rect.height || canvas.clientHeight || 200));
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const scale = dpr * resolution;
  const width = Math.max(2, Math.round(cssWidth * scale));
  const height = Math.max(2, Math.round(cssHeight * scale));

  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const ctx = canvas.getContext('2d', { alpha: true });
  return { ctx, width, height, cssWidth, cssHeight };
}

/* ------------------------------------------------------------
   그리기 루틴
   ------------------------------------------------------------ */

function drawAurora(ctx, width, height, time, colors, count) {
  ctx.clearRect(0, 0, width, height);
  ctx.globalCompositeOperation = 'lighter';

  const blobs = count;
  for (let i = 0; i < blobs; i += 1) {
    const phase = time * 0.18 + i * 2.1;
    const cx = width * (0.5 + 0.34 * Math.sin(phase * 0.7 + i));
    const cy = height * (0.5 + 0.3 * Math.cos(phase * 0.53 + i * 1.7));
    const radius = Math.max(width, height) * (0.42 + 0.1 * Math.sin(phase));
    const color = colors[i % colors.length];
    const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
    gradient.addColorStop(0, hexToRgba(color, 0.55));
    gradient.addColorStop(0.55, hexToRgba(color, 0.16));
    gradient.addColorStop(1, hexToRgba(color, 0));
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.globalCompositeOperation = 'source-over';
}

function drawWave(ctx, width, height, time, colors) {
  ctx.clearRect(0, 0, width, height);
  const lines = 9;
  for (let i = 0; i < lines; i += 1) {
    const progress = i / (lines - 1);
    const yBase = height * (0.2 + progress * 0.72);
    const amplitude = height * (0.09 + progress * 0.06);
    const color = colors[i % colors.length];
    ctx.beginPath();
    for (let x = 0; x <= width; x += 6) {
      const nx = x / width;
      const y =
        yBase +
        Math.sin(nx * 5.2 + time * (0.7 + progress * 0.5) + i) * amplitude * (0.5 + nx * 0.6);
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = hexToRgba(color, 0.16 + progress * 0.4);
    ctx.lineWidth = Math.max(1, (width / 320) * 1.6);
    ctx.stroke();
  }
}

function makeParticles(count, width, height) {
  const particles = [];
  for (let i = 0; i < count; i += 1) {
    particles.push({
      x: Math.random() * width,
      y: Math.random() * height,
      r: (0.6 + Math.random() * 1.8) * (width / 320),
      vy: 0.15 + Math.random() * 0.55,
      drift: (Math.random() - 0.5) * 0.25,
      hue: Math.random(),
    });
  }
  return particles;
}

function stepParticles(particles, dt, width, height, time) {
  for (const p of particles) {
    p.y -= p.vy * (dt / 16.7);
    p.x += Math.sin(time * 0.8 + p.hue * 8) * p.drift * (dt / 16.7);
    if (p.y < -6) {
      p.y = height + 6;
      p.x = Math.random() * width;
    }
  }
}

function drawParticles(ctx, width, height, particles, colors, additive) {
  ctx.clearRect(0, 0, width, height);
  if (additive) ctx.globalCompositeOperation = 'lighter';
  for (const p of particles) {
    const color = colors[Math.floor(p.hue * colors.length) % colors.length];
    ctx.fillStyle = hexToRgba(color, 0.35 + p.hue * 0.5);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
}

function drawGrid(ctx, width, height, time, colors) {
  ctx.clearRect(0, 0, width, height);
  ctx.lineWidth = Math.max(1, width / 420);

  const horizon = height * 0.42;
  const cols = 10;
  for (let i = 0; i <= cols; i += 1) {
    const nx = i / cols;
    const color = colors[i % colors.length];
    ctx.strokeStyle = hexToRgba(color, 0.22);
    ctx.beginPath();
    ctx.moveTo(width * nx, height);
    ctx.lineTo(width * (0.5 + (nx - 0.5) * 0.25), horizon);
    ctx.stroke();
  }

  const rows = 7;
  for (let i = 0; i < rows; i += 1) {
    const t = ((i / rows + (time * 0.12) % (1 / rows)) % 1) ** 2.2;
    const y = horizon + (height - horizon) * t;
    ctx.strokeStyle = hexToRgba(colors[i % colors.length], 0.1 + t * 0.32);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
}

function hexToRgba(hex, alpha) {
  const value = hex.replace('#', '').trim();
  const full =
    value.length === 3
      ? value
          .split('')
          .map((c) => c + c)
          .join('')
      : value;
  const int = Number.parseInt(full || '5b8cff', 16);
  const r = (int >> 16) & 255;
  const g = (int >> 8) & 255;
  const b = int & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/* ------------------------------------------------------------
   공개 API
   ------------------------------------------------------------ */

/**
 * @param {HTMLCanvasElement} canvas
 * @param {{effect?: string, colors?: string[]}} preset
 * @param {{resolution?: number, particleScale?: number, additive?: boolean}} [options]
 */
export function createEffect(canvas, preset = {}, options = {}) {
  if (!canvas || typeof canvas.getContext !== 'function') {
    return { start() {}, stop() {}, destroy() {} };
  }

  const effect = preset.effect || 'aurora';
  const colors = (preset.colors && preset.colors.length ? preset.colors : ['#5b8cff', '#b26bff', '#3fd6e0']);
  const resolution = options.resolution ?? 0.4;
  const particleScale = options.particleScale ?? 1;

  const surface = prepare(canvas, resolution);
  const lowEnd = isLowEndDevice();
  let particleCount = Math.round((lowEnd ? 26 : 52) * particleScale);
  let particles = effect === 'embers' ? makeParticles(particleCount, surface.width, surface.height) : null;

  let started = false;
  let elapsed = 0;
  let sampledMs = 0;
  let sampledFrames = 0;
  let downgraded = false;

  const instance = {
    update(dt) {
      elapsed += dt;

      if (!downgraded && dt > 0) {
        sampledMs += dt;
        sampledFrames += 1;
        if (sampledMs >= 2000) {
          const fps = (sampledFrames * 1000) / sampledMs;
          if (fps < 45 && particles) {
            particles = particles.slice(0, Math.max(8, Math.floor(particles.length / 2)));
            downgraded = true;
          }
          sampledMs = 0;
          sampledFrames = 0;
        }
      }

      if (particles) stepParticles(particles, dt, surface.width, surface.height, elapsed / 1000);
    },
    draw(seconds) {
      switch (effect) {
        case 'wave':
          drawWave(surface.ctx, surface.width, surface.height, seconds, colors);
          break;
        case 'embers':
          drawParticles(surface.ctx, surface.width, surface.height, particles || [], colors, true);
          break;
        case 'grid':
          drawGrid(surface.ctx, surface.width, surface.height, seconds, colors);
          break;
        case 'particles':
          drawParticles(surface.ctx, surface.width, surface.height, particles || [], colors, false);
          break;
        case 'aurora':
        default:
          drawAurora(surface.ctx, surface.width, surface.height, seconds, colors, lowEnd ? 3 : 4);
          break;
      }
    },
  };

  function drawStatic() {
    instance.draw(0.8);
  }

  function start() {
    if (started) return;
    started = true;
    if (prefersReducedMotion()) {
      drawStatic();
      return;
    }
    running.add(instance);
    ensureLoop();
  }

  function stop() {
    if (!started) return;
    started = false;
    running.delete(instance);
  }

  function destroy() {
    stop();
    const ctx = surface.ctx;
    ctx.clearRect(0, 0, surface.width, surface.height);
  }

  // 첫 정적 프레임을 먼저 그려 빈 카드가 보이지 않게 한다.
  drawStatic();

  if (typeof ResizeObserver !== 'undefined') {
    let resizeTimer = 0;
    const observer = new ResizeObserver(() => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        const next = prepare(canvas, resolution);
        surface.ctx = next.ctx;
        surface.width = next.width;
        surface.height = next.height;
        surface.cssWidth = next.cssWidth;
        surface.cssHeight = next.cssHeight;
        if (effect === 'embers') particles = makeParticles(particleCount, surface.width, surface.height);
        drawStatic();
      }, 120);
    });
    observer.observe(canvas);
  }

  return { start, stop, destroy };
}

/** 히어로/섹션 배경용: 아우라 한 겹. */
export function createAurora(canvas, options = {}) {
  return createEffect(
    canvas,
    { effect: 'aurora', colors: options.colors ?? ['#3557ff', '#a35bff', '#1fd0c8'] },
    { resolution: options.resolution ?? 0.3 },
  );
}
