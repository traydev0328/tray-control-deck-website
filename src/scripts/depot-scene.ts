// @ts-nocheck
/**
 * 크레인 데포 — 홈의 첫 화면을 채우는 3D 무대.
 *
 * 컨테이너 7개가 사이트의 섹션(다운로드·문서·테마·기능·변경 기록·오픈소스·라이브 데모)을 담고 있고,
 * 하나를 누르면 레일 위 크레인이 이동 → 케이블 하강 → 집기 → 들어올리기 → 도어 열림 → 안쪽 카드(CTA).
 *
 * 장면의 목표는 "플래그십 히어로"다.
 *  · 갠트리 레일·볼트·트롤리·케이블·스프레더가 화면 위에서 잘리지 않는다(카메라가 내용 전체를 맞춘다).
 *  · 어두운 장면에도 스튜디오 림 라이트·바닥 그리드·뒤쪽 방사형 글로우가 있어 깊이가 생긴다.
 *  · 문은 5×3 키캡 그리드(베벨·글리프·LED)로 그린 고해상도 캔버스 텍스처다.
 *  · 좁은 화면에서는 상자를 3-2-2 로 쌓은 compact 배치로 바꿔 일곱 개가 모두 화면 안에 들어온다.
 */
import * as THREE from '../vendor/three.module.js';

const DEG = Math.PI / 180;

const ease = {
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  out: (t) => 1 - Math.pow(1 - t, 3),
  outQuad: (t) => 1 - (1 - t) * (1 - t),
  inQuad: (t) => t * t,
};

const LIGHT_SHELLS = ['#1F2E5C', '#E0A93B', '#F2EBDD', '#8FC3E6', '#1F2E5C', '#E0A93B', '#8FC3E6'];
const LIGHT_ACCENTS = ['#F0653F', '#1F2E5C', '#E0A93B', '#2E6FA8', '#F0653F', '#1F2E5C', '#2E6FA8'];

const isLight = () => document.documentElement.dataset.theme === 'light';

function themeOf(item) {
  if (!isLight()) return { shell: item.color, accent: item.accent, ink: item.ink, plate: 'rgba(5, 7, 11, 0.82)' };
  const index = item.index ?? 0;
  return {
    shell: LIGHT_SHELLS[index % LIGHT_SHELLS.length],
    accent: LIGHT_ACCENTS[index % LIGHT_ACCENTS.length],
    ink: '#1F2E5C',
    plate: 'rgba(255, 249, 236, 0.92)',
  };
}

/* ── 배치 ─────────────────────────────────────────────────────────────
 * wide   : 데스크톱. 일곱 상자가 넓게 흩어진 창고 더미.
 * compact: 폰. 3-2-2 로 쌓아 좁은 화면에서도 전부 보이게.
 */
const LAYOUTS = {
  wide: {
    railY: 4.62,
    restCable: 1.16,
    fill: 0.72,
    bias: 0.4,
    hx: 4.95,
    top: 5.2,
    bottom: -0.06,
    shift: 0.09,
    tilt: 1.15,
    pos: {
      downloads: { p: [0, 1.05, 0.65], r: [0, 0.02, 0] },
      docs: { p: [-2.8, 0.95, 0.2], r: [0, 0.34, 0.05] },
      themes: { p: [-1.16, 2.12, 0.02], r: [0, 0.22, 0.04] },
      features: { p: [-1.1, 3.0, -0.02], r: [0, 0.26, 0.03] },
      changelog: { p: [1.78, 1.2, -0.12], r: [0, -0.26, -0.04] },
      'open-source': { p: [2.9, 0.86, 0.34], r: [0, -0.4, -0.05] },
      demo: { p: [3.6, 1.38, 0.7], r: [0, -0.34, -0.03] },
    },
  },
  compact: {
    railY: 3.62,
    restCable: 0.6,
    fill: 0.9,
    bias: 0.44,
    hx: 2.72,
    top: 3.92,
    bottom: -0.08,
    shift: 0,
    tilt: 0.7,
    pos: {
      downloads: { p: [0, 0.72, 0.92], r: [0, 0, 0] },
      docs: { p: [-1.56, 0.56, 0.02], r: [0, 0.42, 0.03] },
      changelog: { p: [1.56, 0.58, 0.02], r: [0, -0.42, -0.03] },
      'open-source': { p: [-1.34, 0.54, -0.9], r: [0, 0.55, 0] },
      demo: { p: [1.34, 0.56, -0.9], r: [0, -0.55, 0] },
      themes: { p: [-1.62, 1.54, 0.06], r: [0, 0.22, 0.02] },
      features: { p: [1.62, 1.56, 0.06], r: [0, -0.2, 0.02] },
    },
  },
};

const SIZES = {
  std: { L: 2.1, H: 0.95, D: 0.95 },
  hero: { L: 3.1, H: 1.25, D: 1.15 },
  cube: { L: 1.15, H: 0.88, D: 1.0 },
};

/* ── 캔버스 텍스처 ─────────────────────────────────────────────────── */

/** 5×3 컨트롤덱 키캡 — 베벨, 글리프, LED 글로우. 문 한 짝의 비율에 맞춰 그린다. */
function keycapTexture(item, aspect = 1.1) {
  const w = 768;
  const h = Math.round(Math.min(1040, Math.max(420, w / Math.max(0.45, aspect))));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const light = isLight();
  const theme = themeOf(item);

  // 바탕 — 금속 판.
  const base = ctx.createLinearGradient(0, 0, w * 0.7, h);
  base.addColorStop(0, light ? shade(theme.shell, 22) : mix(theme.shell, '#1a2130', 0.62));
  base.addColorStop(0.55, light ? theme.shell : mix(theme.shell, '#141a26', 0.78));
  base.addColorStop(1, light ? shade(theme.shell, -6) : '#0c111a');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);

  // 브러시드 메탈 결.
  ctx.save();
  ctx.globalAlpha = light ? 0.05 : 0.07;
  for (let y = 0; y < h; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? '#ffffff' : '#000000';
    ctx.fillRect(0, y, w, 1);
  }
  ctx.restore();

  // 안쪽 테두리.
  ctx.strokeStyle = light ? 'rgba(31,46,92,0.26)' : 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 3;
  ctx.strokeRect(9, 9, w - 18, h - 18);
  ctx.strokeStyle = light ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.5)';
  ctx.lineWidth = 2;
  ctx.strokeRect(12, 12, w - 24, h - 24);

  // 상단 라벨 판.
  const plateH = Math.round(h * 0.14);
  ctx.fillStyle = theme.plate;
  roundRect(ctx, 20, 20, w - 40, plateH, 8);
  ctx.fill();
  ctx.fillStyle = theme.ink;
  ctx.font = `800 ${Math.round(plateH * 0.52)}px Pretendard, system-ui, sans-serif`;
  ctx.textBaseline = 'middle';
  ctx.fillText(item.label, 36, 20 + plateH / 2 + 1);
  ctx.font = `600 ${Math.round(plateH * 0.3)}px ui-monospace, Menlo, monospace`;
  ctx.fillStyle = light ? 'rgba(31,46,92,0.55)' : 'rgba(255,255,255,0.55)';
  ctx.textAlign = 'right';
  ctx.fillText('5×3 · LAN', w - 36, 20 + plateH / 2 + 1);
  ctx.textAlign = 'left';

  // 키캡 15개.
  const cols = 5;
  const rows = 3;
  const pad = 18;
  const top = 20 + plateH + 18;
  const areaW = w - pad * 2;
  const areaH = h - top - pad - 10;
  const kw = (areaW - pad * (cols - 1)) / cols;
  const kh = (areaH - pad * (rows - 1)) / rows;
  const key = Math.min(kw, kh);
  const originX = (w - (key * cols + pad * (cols - 1))) / 2;
  const originY = top + (areaH - (key * rows + pad * (rows - 1))) / 2;

  let seed = 11 + (item.index ?? 0) * 7;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  const glyphs = ['play', 'record', 'mic', 'volume', 'obs', 'macro', 'ppt', 'power', 'chat', 'music', 'gear', 'home', 'lock', 'camera', 'arrow'];
  const accent = theme.accent;

  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const index = row * cols + col;
      const x = originX + col * (key + pad);
      const y = originY + row * (key + pad);
      const lit = rand() > 0.52;
      const radius = key * 0.17;

      // 키캡 바닥(그림자).
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.55)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 4;
      const capGrad = ctx.createLinearGradient(x, y, x, y + key);
      capGrad.addColorStop(0, light ? 'rgba(255,255,255,0.9)' : '#2b3549');
      capGrad.addColorStop(1, light ? 'rgba(236,226,210,0.94)' : '#1b2433');
      ctx.fillStyle = capGrad;
      roundRect(ctx, x, y, key, key, radius);
      ctx.fill();
      ctx.restore();

      // 베벨 — 위 하이라이트, 아래 음영.
      ctx.strokeStyle = light ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.3)';
      ctx.lineWidth = 2;
      roundRect(ctx, x + 1.5, y + 1.5, key - 3, key - 3, radius * 0.9);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.moveTo(x + radius, y + key - 1.5);
      ctx.lineTo(x + key - radius, y + key - 1.5);
      ctx.stroke();

      // 점등 색.
      if (lit) {
        ctx.save();
        ctx.globalAlpha = 0.26;
        ctx.fillStyle = accent;
        roundRect(ctx, x, y, key, key, radius);
        ctx.fill();
        ctx.restore();
      }

      // 글리프.
      drawGlyph(ctx, glyphs[index % glyphs.length], x + key / 2, y + key * 0.44, key * 0.46, lit ? accent : light ? 'rgba(31,46,92,0.46)' : 'rgba(255,255,255,0.52)');

      // 키 라벨.
      ctx.fillStyle = lit ? (light ? shade(accent, -34) : '#ffffff') : light ? 'rgba(31,46,92,0.38)' : 'rgba(255,255,255,0.42)';
      ctx.font = `700 ${Math.round(key * 0.16)}px ui-monospace, Menlo, monospace`;
      ctx.textAlign = 'center';
      ctx.fillText(glyphs[index % glyphs.length].toUpperCase(), x + key / 2, y + key * 0.85);
      ctx.textAlign = 'left';

      // LED.
      const ledX = x + key * 0.82;
      const ledY = y + key * 0.18;
      ctx.beginPath();
      ctx.arc(ledX, ledY, key * 0.045, 0, Math.PI * 2);
      ctx.fillStyle = lit ? accent : 'rgba(0,0,0,0.32)';
      if (lit) {
        ctx.save();
        ctx.shadowColor = accent;
        ctx.shadowBlur = 22;
        ctx.fill();
        ctx.restore();
      } else {
        ctx.fill();
      }
    }
  }

  // 문 가장자리 경첩·볼트.
  ctx.fillStyle = light ? 'rgba(31,46,92,0.35)' : 'rgba(0,0,0,0.42)';
  for (const by of [h * 0.3, h * 0.7]) {
    ctx.beginPath();
    ctx.arc(16, by, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(w - 16, by, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

function drawGlyph(ctx, name, cx, cy, size, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(2, size * 0.09);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const s = size;
  switch (name) {
    case 'play':
      ctx.beginPath();
      ctx.moveTo(cx - s * 0.3, cy - s * 0.4);
      ctx.lineTo(cx + s * 0.42, cy);
      ctx.lineTo(cx - s * 0.3, cy + s * 0.4);
      ctx.closePath();
      ctx.fill();
      break;
    case 'record':
      ctx.beginPath();
      ctx.arc(cx, cy, s * 0.38, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'mic':
      ctx.beginPath();
      ctx.roundRect(cx - s * 0.16, cy - s * 0.44, s * 0.32, s * 0.56, s * 0.16);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy - s * 0.05, s * 0.36, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx, cy + s * 0.3);
      ctx.lineTo(cx, cy + s * 0.45);
      ctx.stroke();
      break;
    case 'volume':
      ctx.beginPath();
      ctx.moveTo(cx - s * 0.4, cy - s * 0.16);
      ctx.lineTo(cx - s * 0.2, cy - s * 0.16);
      ctx.lineTo(cx + s * 0.02, cy - s * 0.38);
      ctx.lineTo(cx + s * 0.02, cy + s * 0.38);
      ctx.lineTo(cx - s * 0.2, cy + s * 0.16);
      ctx.lineTo(cx - s * 0.4, cy + s * 0.16);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx + s * 0.04, cy, s * 0.34, -0.3 * Math.PI, 0.3 * Math.PI);
      ctx.stroke();
      break;
    case 'obs':
      ctx.beginPath();
      ctx.arc(cx, cy, s * 0.34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, s * 0.14, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'macro':
      for (const dx of [-0.22, 0.22]) {
        for (const dy of [-0.22, 0.22]) {
          ctx.beginPath();
          ctx.roundRect(cx + s * dx - s * 0.12, cy + s * dy - s * 0.12, s * 0.24, s * 0.24, s * 0.05);
          ctx.fill();
        }
      }
      break;
    case 'ppt':
      for (const [i, hh] of [0.32, 0.52, 0.72].entries()) {
        ctx.fillRect(cx - s * 0.4 + i * s * 0.3, cy + s * 0.4 - s * hh * 0.8, s * 0.18, s * hh * 0.8);
      }
      break;
    case 'power':
      ctx.beginPath();
      ctx.arc(cx, cy, s * 0.34, -0.35 * Math.PI, 1.35 * Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx, cy - s * 0.46);
      ctx.lineTo(cx, cy - s * 0.02);
      ctx.stroke();
      break;
    case 'chat':
      ctx.beginPath();
      ctx.roundRect(cx - s * 0.42, cy - s * 0.34, s * 0.84, s * 0.56, s * 0.14);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - s * 0.1, cy + s * 0.22);
      ctx.lineTo(cx - s * 0.2, cy + s * 0.44);
      ctx.lineTo(cx + s * 0.08, cy + s * 0.22);
      ctx.stroke();
      break;
    case 'music':
      ctx.beginPath();
      ctx.arc(cx - s * 0.16, cy + s * 0.26, s * 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx + s * 0.3, cy + s * 0.18, s * 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx - s * 0.02, cy + s * 0.26);
      ctx.lineTo(cx - s * 0.02, cy - s * 0.34);
      ctx.lineTo(cx + s * 0.44, cy - s * 0.44);
      ctx.lineTo(cx + s * 0.44, cy + s * 0.18);
      ctx.stroke();
      break;
    case 'gear':
      ctx.beginPath();
      ctx.arc(cx, cy, s * 0.22, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * s * 0.3, cy + Math.sin(a) * s * 0.3);
        ctx.lineTo(cx + Math.cos(a) * s * 0.44, cy + Math.sin(a) * s * 0.44);
        ctx.stroke();
      }
      break;
    case 'home':
      ctx.beginPath();
      ctx.moveTo(cx - s * 0.4, cy - s * 0.02);
      ctx.lineTo(cx, cy - s * 0.4);
      ctx.lineTo(cx + s * 0.4, cy - s * 0.02);
      ctx.stroke();
      ctx.beginPath();
      ctx.rect(cx - s * 0.26, cy - s * 0.04, s * 0.52, s * 0.42);
      ctx.stroke();
      break;
    case 'lock':
      ctx.beginPath();
      ctx.roundRect(cx - s * 0.32, cy - s * 0.08, s * 0.64, s * 0.46, s * 0.08);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy - s * 0.1, s * 0.2, Math.PI, 0);
      ctx.stroke();
      break;
    case 'camera':
      ctx.beginPath();
      ctx.roundRect(cx - s * 0.42, cy - s * 0.26, s * 0.84, s * 0.56, s * 0.1);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy + s * 0.02, s * 0.16, 0, Math.PI * 2);
      ctx.stroke();
      break;
    default:
      ctx.beginPath();
      ctx.moveTo(cx - s * 0.36, cy);
      ctx.lineTo(cx + s * 0.36, cy);
      ctx.moveTo(cx + s * 0.06, cy - s * 0.3);
      ctx.lineTo(cx + s * 0.36, cy);
      ctx.lineTo(cx + s * 0.06, cy + s * 0.3);
      ctx.stroke();
  }
  ctx.restore();
}

function interiorTexture(item) {
  const w = 640;
  const h = 320;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#141b28');
  g.addColorStop(1, '#070a10');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  const glow = ctx.createRadialGradient(w * 0.5, h * 1.15, 10, w * 0.5, h * 1.15, w * 0.75);
  glow.addColorStop(0, `${item.accent}88`);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.055)';
  for (let x = 0; x <= w; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y <= h; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = '800 46px Pretendard, system-ui, sans-serif';
  ctx.fillText(item.label, 40, 92);
  ctx.fillStyle = item.accent;
  ctx.fillRect(40, 112, 76, 5);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.font = '600 20px ui-monospace, Menlo, monospace';
  ctx.fillText(item.eyebrow ?? '', 40, 152);
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  for (let i = 0; i < 3; i += 1) ctx.fillRect(40, 196 + i * 26, w - 80 - i * 60, 8);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function corrugation() {
  const w = 64;
  const h = 4;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const data = ctx.createImageData(w, h);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const nx = Math.cos((x / w) * Math.PI * 2) * 0.62;
      const nz = Math.sqrt(Math.max(0, 1 - nx * nx));
      const index = (y * w + x) * 4;
      data.data[index] = (nx * 0.5 + 0.5) * 255;
      data.data[index + 1] = 0.5 * 255;
      data.data[index + 2] = (nz * 0.5 + 0.5) * 255;
      data.data[index + 3] = 255;
    }
  }
  ctx.putImageData(data, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

/** 스튜디오 환경 — 금속에 부드러운 반사를 준다(하이라이트가 살아난다). */
function studioEnvironment(light) {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, h);
  if (light) {
    g.addColorStop(0, '#fff3df');
    g.addColorStop(0.45, '#e8a183');
    g.addColorStop(1, '#8d3b26');
  } else {
    g.addColorStop(0, '#2b3752');
    g.addColorStop(0.42, '#0d1220');
    g.addColorStop(1, '#030406');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  const blob = (x, y, r, color) => {
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, color);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };
  if (light) {
    blob(w * 0.22, h * 0.16, 130, 'rgba(255,255,255,0.95)');
    blob(w * 0.74, h * 0.1, 150, 'rgba(255,235,205,0.6)');
  } else {
    blob(w * 0.2, h * 0.12, 150, 'rgba(170,205,255,0.85)');
    blob(w * 0.78, h * 0.18, 160, 'rgba(255,210,170,0.4)');
    blob(w * 0.55, h * 0.3, 90, 'rgba(255,255,255,0.42)');
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function radialGlow(color) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, color);
  g.addColorStop(0.45, color.replace(/[\d.]+\)$/, '0.18)'));
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function mix(hex, other, amount) {
  const parse = (value) => {
    const v = value.replace('#', '');
    const num = parseInt(v.length === 3 ? v.split('').map((c) => c + c).join('') : v, 16);
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
  };
  const a = parse(hex);
  const b = parse(other);
  const out = a.map((channel, index) => Math.round(channel * (1 - amount) + b[index] * amount));
  return `rgb(${out[0]}, ${out[1]}, ${out[2]})`;
}

function shade(hex, amount) {
  const value = hex.replace('#', '');
  const num = parseInt(value.length === 3 ? value.split('').map((c) => c + c).join('') : value, 16);
  const r = Math.max(0, Math.min(255, ((num >> 16) & 255) + amount));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 255) + amount));
  const b = Math.max(0, Math.min(255, (num & 255) + amount));
  return `rgb(${r}, ${g}, ${b})`;
}

/* ── 장면 ─────────────────────────────────────────────────────────── */

export function createDepotScene({ host, stage, items, reduce, card, onFocus, onBlur, onOpen }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = isLight() ? 1.05 : 1.26;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:pan-y;';
  host.append(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = null;
  scene.fog = new THREE.Fog(isLight() ? '#e27657' : '#05070b', 18, 42);

  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 90);

  const world = new THREE.Group();
  scene.add(world);

  let layoutName = 'wide';
  let layout = LAYOUTS.wide;
  let RAIL_Y = layout.railY;

  /* 조명 */
  const ambient = new THREE.AmbientLight('#ffffff', isLight() ? 1.25 : 1.1);
  scene.add(ambient);
  const hemi = new THREE.HemisphereLight(isLight() ? '#fff4e2' : '#dfe9ff', isLight() ? '#b3543a' : '#0a0e17', isLight() ? 0.7 : 0.72);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(isLight() ? '#fff6e6' : '#eef4ff', isLight() ? 1.5 : 2.1);
  key.position.set(-7, 10, 7);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.02;
  key.shadow.camera.left = -8;
  key.shadow.camera.right = 8;
  key.shadow.camera.top = 9;
  key.shadow.camera.bottom = -3;
  key.shadow.radius = 6;
  scene.add(key);

  const rim = new THREE.DirectionalLight('#8fb4ff', isLight() ? 0.7 : 2.0);
  rim.position.set(6.5, 6.5, -6);
  scene.add(rim);

  const warm = new THREE.DirectionalLight('#ffb78a', isLight() ? 0.9 : 0.55);
  warm.position.set(-5, 2.4, 7);
  scene.add(warm);

  const top = new THREE.PointLight(isLight() ? '#ffe6c8' : '#bcd2ff', isLight() ? 22 : 34, 22, 2);
  top.position.set(0, 7.4, 1.4);
  scene.add(top);

  // 카메라 쪽에서 문을 비추는 부드러운 정면광 — 키캡이 읽히게.
  const front = new THREE.DirectionalLight(isLight() ? '#fffaf0' : '#dfe8ff', isLight() ? 0.5 : 0.65);
  front.position.set(-1.5, 2.2, 12);
  scene.add(front);

  let environment = studioEnvironment(isLight());
  scene.environment = environment;

  /* 바닥 — 그림자, 방사형 풀, 그리드 */
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 26), new THREE.ShadowMaterial({ opacity: isLight() ? 0.22 : 0.46 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.19;
  floor.receiveShadow = true;
  world.add(floor);

  const poolTex = radialGlow(isLight() ? 'rgba(255,238,215,0.9)' : 'rgba(96,132,210,0.75)');
  const pool = new THREE.Mesh(
    new THREE.CircleGeometry(9.5, 64),
    new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, opacity: isLight() ? 0.35 : 0.4, depthWrite: false }),
  );
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(0, 0.02, 0.6);
  world.add(pool);

  const gridGroup = new THREE.Group();
  world.add(gridGroup);
  let gridMinor;
  let gridMajor;

  function buildGrid() {
    const light = isLight();
    if (gridMinor) {
      gridGroup.remove(gridMinor, gridMajor);
      gridMinor.geometry.dispose();
      gridMinor.material.dispose();
      gridMajor.geometry.dispose();
      gridMajor.material.dispose();
    }
    gridMinor = new THREE.GridHelper(30, 60, light ? '#b95a3f' : '#1b2436', light ? '#c46a4f' : '#111826');
    gridMinor.material.transparent = true;
    gridMinor.material.opacity = light ? 0.24 : 0.34;
    gridMinor.position.y = 0.03;
    gridGroup.add(gridMinor);

    gridMajor = new THREE.GridHelper(30, 12, light ? '#8f3d27' : '#33445f', light ? '#a24c33' : '#2a3a54');
    gridMajor.material.transparent = true;
    gridMajor.material.opacity = light ? 0.2 : 0.3;
    gridMajor.position.y = 0.04;
    gridGroup.add(gridMajor);
  }
  buildGrid();

  /* 뒤쪽 방사형 글로우 — 검은 화면에 공기와 깊이를 준다. */
  const glowTex = radialGlow(isLight() ? 'rgba(255,241,219,0.85)' : 'rgba(118,160,255,0.8)');
  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: glowTex, color: isLight() ? '#fff1d8' : '#b9d0ff', transparent: true, opacity: isLight() ? 0.3 : 0.5, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  glow.scale.set(24, 13, 1);
  glow.position.set(0, 2.3, -4.4);
  world.add(glow);

  // 위에서 내려오는 빛 기둥 — 공기감.
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.5, 7.2, 8.6, 40, 1, true),
    new THREE.MeshBasicMaterial({
      color: isLight() ? '#fff3dc' : '#9fb8ff',
      transparent: true,
      opacity: isLight() ? 0.05 : 0.055,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  beam.position.set(0, 4.6, -0.2);
  world.add(beam);

  const normalMap = corrugation();
  const groups = [];
  const pickables = [];
  const pile = new THREE.Group();
  world.add(pile);

  // 떠다니는 먼지 — 아주 느리게.
  const dustCount = 140;
  const dustPositions = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i += 1) {
    dustPositions[i * 3] = (Math.random() - 0.5) * 12;
    dustPositions[i * 3 + 1] = Math.random() * 5.2;
    dustPositions[i * 3 + 2] = (Math.random() - 0.5) * 4;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  const dust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({ color: isLight() ? '#fff6e6' : '#c6d8ff', size: 0.028, transparent: true, opacity: 0.55, depthWrite: false }),
  );
  world.add(dust);

  /* ── 상자 ── */
  function makeContainer(item, index) {
    const size = SIZES[item.size] ?? SIZES.std;
    const group = new THREE.Group();
    const theme = themeOf(item);
    const shell = new THREE.MeshStandardMaterial({
      color: isLight() ? theme.shell : shade(theme.shell, 26),
      roughness: 0.48,
      metalness: 0.28,
      envMapIntensity: 0.9,
      normalMap,
      normalScale: new THREE.Vector2(0.4, 0.4),
    });
    const inside = new THREE.MeshBasicMaterial({ color: '#05070b' });

    const body = new THREE.Mesh(new THREE.BoxGeometry(size.L, size.H, size.D), [shell, shell, shell, shell, inside, inside]);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // 프레임 바
    const frameMat = new THREE.MeshStandardMaterial({ color: shade(theme.shell, -24), roughness: 0.36, metalness: 0.55, envMapIntensity: 0.8 });
    const F = 0.085;
    const bar = (w, h, d, x, y, z) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), frameMat);
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      group.add(mesh);
    };
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) bar(F, size.H + 0.02, F, (sx * size.L) / 2, 0, (sz * size.D) / 2);
    }
    bar(size.L + 0.02, F, F, 0, size.H / 2, size.D / 2);
    bar(size.L + 0.02, F, F, 0, -size.H / 2, size.D / 2);
    bar(size.L + 0.02, F, F, 0, size.H / 2, -size.D / 2);
    bar(size.L + 0.02, F, F, 0, -size.H / 2, -size.D / 2);

    // 모서리 캐스팅
    const castingMat = new THREE.MeshStandardMaterial({ color: shade(theme.shell, -42), roughness: 0.42, metalness: 0.6 });
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const c = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), castingMat);
          c.position.set((sx * size.L) / 2, (sy * size.H) / 2, (sz * size.D) / 2);
          group.add(c);
        }
      }
    }

    // 문 두 짝 — 5×3 키캡 텍스처
    const doorAspect = (size.L / 2 - F) / (size.H - F * 2);
    const doorMat = new THREE.MeshStandardMaterial({
      map: keycapTexture(item, doorAspect),
      roughness: 0.52,
      metalness: 0.16,
      envMapIntensity: 0.7,
    });
    const doorW = size.L / 2 - F;
    const doorH = size.H - F * 2;
    const doors = [];
    for (const side of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.position.set((side * size.L) / 2 - (side * F) / 2, 0, size.D / 2 + 0.035);
      const panel = new THREE.Mesh(new THREE.BoxGeometry(doorW, doorH, 0.055), doorMat);
      panel.position.x = (-side * doorW) / 2;
      panel.castShadow = true;
      pivot.add(panel);
      group.add(pivot);
      doors.push({ pivot, side });
    }

    // 상단 LED 스트립 — 어두운 장면에서 컨테이너 윤곽을 살린다.
    const stripMat = new THREE.MeshBasicMaterial({ color: theme.accent, transparent: true, opacity: 0.85 });
    const strip = new THREE.Mesh(new THREE.BoxGeometry(size.L * 0.42, 0.022, 0.02), stripMat);
    strip.position.set(0, size.H / 2 - 0.03, size.D / 2 + 0.075);
    group.add(strip);

    // 내부 화면
    const interior = new THREE.Mesh(
      new THREE.PlaneGeometry(size.L - F * 2, size.H - F * 2),
      new THREE.MeshBasicMaterial({ map: interiorTexture(item) }),
    );
    interior.position.z = -size.D / 2 + 0.02;
    group.add(interior);

    group.position.set(item.pos[0], item.pos[1], item.pos[2]);
    group.rotation.set(item.rot[0] * DEG, item.rot[1], item.rot[2]);
    group.userData = {
      ...item,
      size,
      doors,
      index,
      shell,
      frameMat,
      doorMat,
      bodyMesh: body,
      home: { p: group.position.clone(), r: group.rotation.clone() },
    };
    pile.add(group);
    groups.push(group);
    pickables.push(body, ...doors.map((door) => door.pivot.children[0]));
    return group;
  }

  items.forEach(makeContainer);

  /* ── 크레인 ── */
  const steel = new THREE.MeshStandardMaterial({ color: '#e7ecf5', roughness: 0.24, metalness: 0.82, envMapIntensity: 1.3 });
  const darkSteel = new THREE.MeshStandardMaterial({ color: '#6c7689', roughness: 0.32, metalness: 0.75, envMapIntensity: 1.1 });
  const yellow = new THREE.MeshStandardMaterial({ color: '#ffc857', roughness: 0.4, metalness: 0.35, envMapIntensity: 0.9 });

  const crane = new THREE.Group();
  world.add(crane);

  const railLength = 11.0;
  const rail = new THREE.Group();
  const girder = new THREE.Mesh(new THREE.BoxGeometry(railLength, 0.18, 0.3), steel);
  girder.castShadow = true;
  rail.add(girder);
  const girderTop = new THREE.Mesh(new THREE.BoxGeometry(railLength, 0.06, 0.44), darkSteel);
  girderTop.position.y = 0.12;
  rail.add(girderTop);
  const girderBottom = new THREE.Mesh(new THREE.BoxGeometry(railLength, 0.05, 0.44), darkSteel);
  girderBottom.position.y = -0.12;
  rail.add(girderBottom);

  // 볼트 — 레일을 따라 일정 간격.
  const boltGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.05, 8);
  const boltMat = new THREE.MeshStandardMaterial({ color: '#3b4557', roughness: 0.5, metalness: 0.6 });
  for (let i = 0; i <= 26; i += 1) {
    for (const z of [-0.16, 0.16]) {
      const bolt = new THREE.Mesh(boltGeo, boltMat);
      bolt.rotation.x = Math.PI / 2;
      bolt.position.set(-railLength / 2 + (i * railLength) / 26, 0.02, z);
      rail.add(bolt);
    }
  }
  // 끝단 정지판
  for (const x of [-railLength / 2, railLength / 2]) {
    const stop = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.44, 0.52), yellow);
    stop.position.x = x;
    rail.add(stop);
  }
  rail.position.set(0, RAIL_Y, -0.5);

  // 갠트리 기둥 — 레일 양 끝을 바닥에 세워 구조가 공중에 뜬 느낌을 없앤다.
  const columnMat = new THREE.MeshStandardMaterial({ color: '#39424f', roughness: 0.4, metalness: 0.65, envMapIntensity: 0.8 });
  const columns = new THREE.Group();
  for (const x of [-railLength / 2, railLength / 2]) {
    const column = new THREE.Mesh(new THREE.BoxGeometry(0.13, RAIL_Y, 0.13), columnMat);
    column.position.set(x, RAIL_Y / 2, -0.5);
    column.castShadow = true;
    columns.add(column);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.07, 0.56), columnMat);
    base.position.set(x, 0.05, -0.5);
    columns.add(base);
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.34), columnMat);
    bracket.position.set(x, RAIL_Y - 0.22, -0.5);
    columns.add(bracket);
  }
  const railAssembly = new THREE.Group();
  railAssembly.add(rail, columns);
  crane.add(railAssembly);

  const trolley = new THREE.Group();
  const trolleyBody = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.3, 0.44), yellow);
  trolleyBody.castShadow = true;
  trolley.add(trolleyBody);
  const trolleyDeck = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.07, 0.5), darkSteel);
  trolleyDeck.position.y = 0.18;
  trolley.add(trolleyDeck);
  const wheelGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.09, 14);
  for (const x of [-0.28, 0.28]) {
    for (const z of [-0.15, 0.15]) {
      const wheel = new THREE.Mesh(wheelGeo, darkSteel);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(x, 0.19, z);
      trolley.add(wheel);
    }
  }
  trolley.position.set(0, RAIL_Y - 0.14, -0.5);
  crane.add(trolley);

  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 1, 10), darkSteel);
  cable.position.set(0, RAIL_Y - 0.5, -0.5);
  crane.add(cable);

  const spreader = new THREE.Group();
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.22, 0.38), steel);
  plate.castShadow = true;
  spreader.add(plate);
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.14, 12), darkSteel);
  knob.position.y = 0.17;
  spreader.add(knob);
  const spreaderBar = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.07, 0.12), yellow);
  spreaderBar.position.y = -0.14;
  spreader.add(spreaderBar);
  for (const x of [-0.45, 0.45]) {
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.14, 8), darkSteel);
    pin.position.set(x, -0.24, 0);
    spreader.add(pin);
  }
  crane.add(spreader);

  /* ── 상태 ── */
  let openGroup = null;
  let busy = false;
  let queued = null;
  let running = false;
  let frame = 0;
  let hovered = null;
  let last = performance.now();

  const tweens = [];
  const waits = [];

  function anim(duration, fn, easing = (t) => t) {
    if (reduce) {
      fn(1);
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      tweens.push({ start: performance.now(), duration: duration * 1000, fn, easing, resolve });
    });
  }

  const wait = (seconds) =>
    reduce ? Promise.resolve() : new Promise((resolve) => waits.push({ at: performance.now() + seconds * 1000, resolve }));

  function setCable(fromY, toY, x = trolley.position.x) {
    const length = Math.max(0.2, fromY - toY);
    cable.scale.y = length;
    cable.position.set(x, (fromY + toY) / 2, -0.5);
  }

  function restSpreader(x = 0) {
    trolley.position.x = x;
    trolley.position.y = RAIL_Y - 0.14;
    const y = RAIL_Y - 0.14 - layout.restCable;
    spreader.position.set(x, y, -0.5);
    spreader.rotation.z = 0;
    setCable(RAIL_Y - 0.14, y + 0.14, x);
  }

  function attachPoint(group) {
    const box = new THREE.Box3().setFromObject(group);
    return new THREE.Vector3((box.min.x + box.max.x) / 2, box.max.y, (box.min.z + box.max.z) / 2);
  }

  /* ── 카드 ── */
  function cardLayout(group) {
    if (!card) return null;
    const u = group.userData;
    const size = u.size;
    const corners = [];
    const worldPoint = new THREE.Vector3();
    const rect = renderer.domElement.getBoundingClientRect();
    const stageRect = stage.getBoundingClientRect();
    const offsetX = rect.left - stageRect.left;
    const offsetY = rect.top - stageRect.top;
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        worldPoint.set(sx * (size.L / 2 - 0.09), sy * (size.H / 2 - 0.09), size.D / 2 - 0.02);
        const placed = group.localToWorld(worldPoint.clone());
        const v = placed.project(camera);
        corners.push({
          x: (v.x * 0.5 + 0.5) * rect.width + offsetX,
          y: (-v.y * 0.5 + 0.5) * rect.height + offsetY,
        });
      }
    }
    const xs = corners.map((c) => c.x);
    const ys = corners.map((c) => c.y);
    const left = Math.min(...xs);
    const right = Math.max(...xs);
    const top = Math.min(...ys);
    const bottom = Math.max(...ys);
    return { left, top, width: right - left, height: bottom - top };
  }

  function placeCard(group) {
    if (!card) return;
    const layoutRect = cardLayout(group);
    if (!layoutRect) return;
    const scale = Math.min(layoutRect.height / 218, layoutRect.width / 560);
    card.style.setProperty('--c', `${Math.max(0.5, scale)}px`);
    card.style.left = `${Math.max(4, layoutRect.left)}px`;
    card.style.top = `${Math.max(4, layoutRect.top)}px`;
    card.style.width = `${Math.max(120, layoutRect.width)}px`;
    card.style.height = `${Math.max(90, layoutRect.height)}px`;
    card.classList.toggle('is-tight', layoutRect.height < 160);
    card.classList.toggle('is-tiny', layoutRect.height < 118 || layoutRect.width < 190);
    card.classList.add('is-on');
    host.dataset.cardRect = `${Math.round(layoutRect.width)}x${Math.round(layoutRect.height)}`;
  }

  function fillCard(group) {
    if (!card) return;
    const u = group.userData;
    card.querySelector('[data-crane-eyebrow]').textContent = u.eyebrow;
    card.querySelector('[data-crane-title]').textContent = u.title;
    card.querySelector('[data-crane-body]').textContent = u.body;
    const chips = card.querySelector('[data-crane-chips]');
    chips.textContent = '';
    for (const chip of u.chips) {
      const node = document.createElement('span');
      node.className = 'crane-chip';
      node.textContent = chip;
      chips.append(node);
    }
    const link = card.querySelector('[data-crane-link]');
    link.href = u.href;
    const cta = card.querySelector('[data-crane-cta]');
    if (cta) cta.textContent = u.cta;
    card.dataset.accent = u.accent;
    card.style.setProperty('--card-accent', u.accent);
  }

  /* ── 카메라 맞춤 ── */
  let viewWidth = 14;
  let viewHeight = 8;

  function resize() {
    const width = stage.clientWidth || 1;
    const height = stage.clientHeight || 1;
    renderer.setSize(width, height, false);

    const aspect = width / height;
    const nextLayout = width < 760 ? 'compact' : 'wide';
    if (nextLayout !== layoutName) {
      layoutName = nextLayout;
      layout = LAYOUTS[layoutName];
      RAIL_Y = layout.railY;
      rail.position.y = RAIL_Y;
      railAssembly.scale.x = layoutName === 'compact' ? 0.5 : 1;
      applyLayout();
    }
    if (!busy && !openGroup) restSpreader(trolley.position.x);

    const tan = Math.tan((camera.fov * DEG) / 2);
    const span = layout.top - layout.bottom;
    const center = (layout.top + layout.bottom) / 2;
    const distanceForWidth = layout.hx / (tan * aspect);
    const distanceForHeight = span / layout.fill / (2 * tan);
    const distance = Math.max(distanceForWidth, distanceForHeight) * 1.02;

    // 내용의 중심을 화면의 bias 위치에 둔다(아래쪽은 워드·문구 자리로 비워 둔다).
    const shift = Math.max(0, 0.5 - layout.bias) * 2 * distance * tan;
    camera.aspect = aspect;
    viewHeight = 2 * distance * tan;
    viewWidth = viewHeight * aspect;
    // 왼쪽에 제목·CTA 자리를 비우려고 무대를 오른쪽으로 조금 민다.
    const camX = -(layout.shift ?? 0) * viewWidth;
    camera.position.set(camX, center - shift + layout.tilt, distance + 0.7);
    camera.lookAt(camX, center - shift, 0);
    camera.updateProjectionMatrix();
    top.position.set(0, layout.top + 1.6, 1.2);
    glow.position.set(0, center + 0.1, -4.4);
    glow.scale.set(Math.min(26, viewWidth * 1.5), Math.min(15, viewHeight * 1.35), 1);
    if (openGroup) placeCard(openGroup);
  }

  function applyLayout() {
    for (const group of groups) {
      const targetPos = layout.pos[group.userData.id] ?? layout.pos.downloads;
      group.position.set(targetPos.p[0], targetPos.p[1], targetPos.p[2]);
      group.rotation.set(targetPos.r[0] * DEG, targetPos.r[1], targetPos.r[2]);
      group.userData.home = { p: group.position.clone(), r: group.rotation.clone() };
      group.scale.setScalar(1);
      for (const door of group.userData.doors) door.pivot.rotation.y = 0;
    }
    pile.position.y = 0;
  }

  /* ── 열기/닫기 ── */
  function hangTarget(group) {
    const u = group.userData;
    const size = u.size;
    const compact = layoutName === 'compact';
    const maxW = viewWidth * (compact ? 0.62 : 0.42);
    const maxH = viewHeight * (compact ? 0.36 : 0.3);
    const scale = Math.min(maxW / size.L, maxH / size.H);
    const y = Math.min(
      RAIL_Y - 1.08 - (size.H * scale) / 2,
      (layout.top + layout.bottom) / 2 - viewHeight * 0.02,
    );
    return { x: 0, y, z: 1.25, scale };
  }

  async function open(group) {
    if (busy) {
      queued = group;
      return;
    }
    busy = true;
    const u = group.userData;
    if (openGroup && openGroup !== group) await close(openGroup, false);
    openGroup = group;
    onFocus(u.index);

    const attach = attachPoint(group);
    const hang = hangTarget(group);
    const travel = 0.24 + Math.abs(trolley.position.x - attach.x) / 3.2;

    const startX = trolley.position.x;
    await anim(travel, (t) => {
      const x = startX + (attach.x - startX) * t;
      trolley.position.x = x;
      spreader.position.x = x;
      cable.position.x = x;
    }, ease.inOut);

    const fromY = spreader.position.y;
    const toY = attach.y + 0.26;
    await anim(0.38, (t) => {
      const y = fromY + (toY - fromY) * ease.outQuad(t);
      spreader.position.y = y;
      setCable(RAIL_Y - 0.14, y + 0.16, spreader.position.x);
    });
    await wait(0.08);

    // 무대 뒤쪽 상자들은 한 걸음 물러난다 — 들어 올린 상자가 앞에 서고 겹침이 사라진다.
    pile.userData.homeZ = pile.userData.homeZ ?? 0;
    await anim(0.3, (t) => {
      pile.position.z = -0.55 * t;
    });

    const from = { p: group.position.clone(), r: group.rotation.clone() };
    group.traverse((node) => {
      if (node.isMesh) node.castShadow = false;
    });
    await anim(0.6, (t) => {
      const k = ease.outQuad(t);
      group.position.set(
        from.p.x + (hang.x - from.p.x) * k,
        from.p.y + (hang.y - from.p.y) * k,
        from.p.z + (hang.z - from.p.z) * k,
      );
      group.rotation.set(from.r.x * (1 - k), from.r.y * (1 - k), from.r.z * (1 - k));
      group.scale.setScalar(1 + (hang.scale - 1) * k);
      const a = attachPoint(group);
      trolley.position.x = a.x;
      spreader.position.set(a.x, a.y + 0.26, -0.5);
      setCable(RAIL_Y - 0.14, a.y + 0.4, a.x);
    });

    await anim(0.7, (t) => {
      group.rotation.z += 0.026 * Math.sin(3 * Math.PI * t) * (1 - t);
    });

    fillCard(group);
    placeCard(group);
    await wait(0.05);

    const theta = (104 * Math.PI) / 180;
    const doors = u.doors;
    await anim(0.44, (t) => {
      const k = ease.out(t);
      doors[0].pivot.rotation.y = theta * k;
      doors[1].pivot.rotation.y = -theta * k;
    });

    placeCard(group);
    busy = false;
    if (queued) {
      const next = queued;
      queued = null;
      void open(next);
    }
  }

  async function close(group, announce = true) {
    if (!group) return;
    busy = true;
    card?.classList.remove('is-on');
    const u = group.userData;
    const theta = (104 * Math.PI) / 180;
    await anim(0.18, (t) => {
      const k = 1 - ease.inQuad(t);
      u.doors[0].pivot.rotation.y = theta * k;
      u.doors[1].pivot.rotation.y = -theta * k;
    });
    await wait(0.06);
    const from = { p: group.position.clone(), r: group.rotation.clone(), s: group.scale.x };
    await anim(0.46, (t) => {
      const k = ease.inOut(t);
      group.position.set(
        from.p.x + (u.home.p.x - from.p.x) * k,
        from.p.y + (u.home.p.y - from.p.y) * k,
        from.p.z + (u.home.p.z - from.p.z) * k,
      );
      group.rotation.set(
        from.r.x + (u.home.r.x - from.r.x) * k,
        from.r.y + (u.home.r.y - from.r.y) * k,
        from.r.z + (u.home.r.z - from.r.z) * k,
      );
      group.scale.setScalar(from.s + (1 - from.s) * k);
    });
    group.traverse((node) => {
      if (node.isMesh) node.castShadow = true;
    });
    await anim(0.3, (t) => {
      pile.position.z = -0.55 * (1 - t);
    });
    openGroup = null;
    onBlur();
    await anim(0.32, (t) => {
      const targetY = RAIL_Y - 0.14 - layout.restCable;
      const y = spreader.position.y + (targetY - spreader.position.y) * t;
      spreader.position.set(trolley.position.x, y, -0.5);
      setCable(RAIL_Y - 0.14, y + 0.14, trolley.position.x);
    });
    busy = false;
    if (announce && queued) {
      const next = queued;
      queued = null;
      void open(next);
    }
  }

  /* ── 입력 ── */
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  function pick(event) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(pickables, true)[0];
    if (!hit) return null;
    let node = hit.object;
    while (node && !groups.includes(node)) node = node.parent;
    return node ?? null;
  }

  function setHovered(group) {
    if (hovered === group) return;
    if (hovered) {
      hovered.userData.doorMat.emissive?.set('#000000');
      hovered.userData.doorMat.emissiveIntensity = 0;
    }
    hovered = group;
    if (hovered) {
      hovered.userData.doorMat.emissive?.set(hovered.userData.accent);
      hovered.userData.doorMat.emissiveIntensity = 0.14;
    }
  }

  renderer.domElement.addEventListener('pointermove', (event) => {
    const group = pick(event);
    renderer.domElement.style.cursor = group ? 'pointer' : 'default';
    setHovered(group);
  });
  renderer.domElement.addEventListener('pointerleave', () => setHovered(null));

  renderer.domElement.addEventListener('click', (event) => {
    const group = pick(event);
    if (!group) return;
    if (group === openGroup) void close(group);
    else void open(group);
  });

  /* ── 테마 ── */
  function applyTheme() {
    const light = isLight();
    scene.fog.color.set(light ? '#e27657' : '#05070b');
    ambient.intensity = light ? 1.25 : 1.1;
    hemi.color.set(light ? '#fff4e2' : '#dfe9ff');
    hemi.groundColor.set(light ? '#b3543a' : '#080b12');
    key.color.set(light ? '#fff6e6' : '#eef4ff');
    key.intensity = light ? 1.5 : 2.1;
    rim.color.set(light ? '#ffd9bd' : '#8fb4ff');
    rim.intensity = light ? 0.7 : 2.0;
    warm.intensity = light ? 0.9 : 0.55;
    renderer.toneMappingExposure = light ? 1.05 : 1.26;
    beam.material.color.set(light ? '#fff3dc' : '#9fb8ff');
    beam.material.opacity = light ? 0.05 : 0.055;
    dust.material.color.set(light ? '#fff6e6' : '#c6d8ff');

    for (const group of groups) {
      const u = group.userData;
      const theme = themeOf(u);
      u.shell.color.set(theme.shell);
      u.frameMat.color.set(shade(theme.shell, -24));
      u.doorMat.map?.dispose();
      u.doorMat.map = keycapTexture(u, (u.size.L / 2 - 0.085) / (u.size.H - 0.17));
      u.doorMat.needsUpdate = true;
      u.bodyMesh.material.forEach?.(() => {});
    }

    environment?.dispose();
    environment = studioEnvironment(light);
    scene.environment = environment;
    scene.remove(glow);
    glow.material.map?.dispose();
    glow.material.map = radialGlow(light ? 'rgba(255,241,219,0.85)' : 'rgba(118,160,255,0.8)');
    glow.material.color.set(light ? '#fff1d8' : '#b9d0ff');
    glow.material.opacity = light ? 0.3 : 0.5;
    scene.add(glow);
    world.add(glow);
    pool.material.map?.dispose();
    pool.material.map = radialGlow(light ? 'rgba(255,238,215,0.9)' : 'rgba(96,132,210,0.75)');
    pool.material.opacity = light ? 0.35 : 0.4;
    buildGrid();
    if (stage) stage.dataset.craneTheme = light ? 'light' : 'dark';
  }

  new MutationObserver(() => applyTheme()).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });

  /* ── 루프 ── */
  let clockMs = 0;

  function tick(now) {
    frame = 0;
    if (!running) return;
    const delta = Math.min(80, now - last);
    last = now;
    clockMs += delta;

    for (let i = tweens.length - 1; i >= 0; i -= 1) {
      const tween = tweens[i];
      const t = Math.min(1, (now - tween.start) / tween.duration);
      tween.fn(tween.easing(t));
      if (t >= 1) {
        tweens.splice(i, 1);
        tween.resolve();
      }
    }
    for (let i = waits.length - 1; i >= 0; i -= 1) {
      if (now >= waits[i].at) {
        const item = waits[i];
        waits.splice(i, 1);
        item.resolve();
      }
    }

    // 대기 중 트롤리가 천천히 오가고 스프레더가 살짝 흔들린다 — 장면이 살아 있게.
    if (!busy && !openGroup && !reduce) {
      const t = clockMs * 0.00022;
      const x = Math.sin(t) * (layoutName === 'compact' ? 0.55 : 1.25);
      trolley.position.x = x;
      trolley.position.y = RAIL_Y - 0.14;
      const restY = RAIL_Y - 0.14 - layout.restCable;
      spreader.position.set(x, restY + Math.sin(t * 1.7) * 0.015, -0.5);
      spreader.rotation.z = Math.sin(t * 1.3) * 0.018;
      setCable(RAIL_Y - 0.14, restY + 0.14, x);
    }

    // 먼지가 천천히 떠오른다.
    const arr = dustGeo.attributes.position.array;
    for (let i = 0; i < dustCount; i += 1) {
      arr[i * 3 + 1] += delta * 0.00006;
      arr[i * 3] += Math.sin((clockMs + i * 800) * 0.0002) * delta * 0.00002;
      if (arr[i * 3 + 1] > 5.4) arr[i * 3 + 1] = 0.05;
    }
    dustGeo.attributes.position.needsUpdate = true;

    if (openGroup && card?.classList.contains('is-on')) placeCard(openGroup);

    renderer.render(scene, camera);
    frame = requestAnimationFrame(tick);
  }

  function start() {
    running = true;
    last = performance.now();
    if (!frame) frame = requestAnimationFrame(tick);
  }
  function pause() {
    running = false;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  }

  resize();
  restSpreader(0);
  const observer = new IntersectionObserver(
    (entries) => {
      if (entries[0]?.isIntersecting) start();
      else pause();
    },
    { threshold: 0.02 },
  );
  observer.observe(stage);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
    else start();
  });
  new ResizeObserver(() => resize()).observe(stage);
  start();

  return {
    pause,
    resume: start,
    openIndex: (index) => {
      const group = groups.find((candidate) => candidate.userData.index === index);
      if (!group) return;
      if (group === openGroup) void close(group);
      else void open(group);
    },
    close: () => openGroup && close(openGroup),
    isOpen: () => Boolean(openGroup),
  };
}
