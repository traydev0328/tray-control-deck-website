// @ts-nocheck
/**
 * 곡선 갤러리 3D 씬 — three.js (src/vendor/three.module.js, 자체 호스팅).
 *
 * 기하·카메라 모델은 요청받은 레퍼런스(링 복도)를 그대로 따르고, 팔레트만 TRAY 로 바꿨다.
 *  - 링: 바깥 벽 r 18, 안쪽 기둥 r 12.2, 높이 6.2 (복도 폭 5.8m)
 *  - 걸이: 바깥 36, 안쪽 24 (9개 빌드가 4·2.67 바퀴 반복)
 *  - 포즈: (th, r, yaw, y, pitch) — 앞으로 걷는 것은 th 감소
 *  - 클릭: 레이캐스트 → 0.95초 활공(th 제곱4, yaw 제곱2, 나머지 세제곱 이징)
 */
import * as THREE from '../vendor/three.module.js';

const R = 18;
const RIN = 12.2;
const H = 6.2;
const PY = 1.95;
const PW = 1.36;
const PH = 1.83;
const OUTER = 36;
const INNER = 24;
const STEP = (Math.PI * 2) / OUTER;
const STEP_IN = (Math.PI * 2) / INNER;

const ACCENTS = ['#8fb0ff', '#b79dff', '#67e8f9', '#7cf7b0', '#ffd479', '#ff9bd2', '#9bb0ff', '#6ee7b7', '#c4b5fd'];

const easeOut4 = (t) => 1 - Math.pow(1 - t, 4);
const easeOut2 = (t) => 1 - Math.pow(1 - t, 2);
const easeOut3 = (t) => 1 - Math.pow(1 - t, 3);
const lerp = (a, b, t) => a + (b - a) * t;

function gradientTexture(stops, w = 4, h = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, 0, h);
  for (const [offset, color] of stops) gradient.addColorStop(offset, color);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function radialTexture(size, inner) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, inner);
  gradient.addColorStop(0.35, inner);
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function floorTexture(size = 1024) {
  const pal = currentPalette();
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const inner = (size / 2) * (RIN / R);
  const gradient = ctx.createRadialGradient(size / 2, size / 2, inner, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, pal.floor[0]);
  gradient.addColorStop(0.55, pal.floor[1]);
  gradient.addColorStop(1, pal.floor[2]);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

const PALETTES = {
  dark: {
    bg: '#050607',
    wall: [[0, '#141924'], [0.2, '#1d2434'], [0.6, '#181e2b'], [0.86, '#11151f'], [1, '#0d1018']],
    inner: [[0, '#202736'], [0.3, '#181e2a'], [0.8, '#131822'], [1, '#0e121b']],
    floor: ['#1b2231', '#131926', '#0c1018'],
    ceiling: '#090c12',
    frame: '#2b3140',
    ink: '#e9eefc',
    dim: 'rgba(197, 210, 235, 0.72)',
    halo: 'rgba(143,176,255,0.30)',
    shadow: 'rgba(0,0,0,0.55)',
    edge: 0.55,
  },
  light: {
    bg: '#FFF9EC',
    wall: [[0, '#F5EBD8'], [0.2, '#FBF3E3'], [0.6, '#FBF3E3'], [0.86, '#F8EDD9'], [1, '#EFDFC4']],
    inner: [[0, '#F7EEDD'], [0.3, '#FFFAF0'], [0.8, '#FDF5E6'], [1, '#F1E1C6']],
    floor: ['#EDD6B0', '#F3E1C3', '#EFDAB8'],
    ceiling: '#FAF1E0',
    frame: '#D3AA72',
    ink: '#3A3550',
    dim: 'rgba(58, 53, 80, 0.62)',
    halo: 'rgba(255,255,255,0.95)',
    shadow: 'rgba(120,90,50,0.28)',
    edge: 0.5,
  },
};

function currentPalette() {
  return document.documentElement.dataset.theme === 'light' ? PALETTES.light : PALETTES.dark;
}

function labelTexture(item, accent, pal) {
  const w = 640;
  const h = 260;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  ctx.fillStyle = accent;
  ctx.font = '600 30px Pretendard, system-ui, sans-serif';
  ctx.fillText((item.platform || '').toUpperCase(), 30, 74);

  ctx.fillStyle = pal.ink;
  ctx.font = '700 58px Pretendard, system-ui, sans-serif';
  ctx.fillText(item.short.toUpperCase(), 30, 152);

  ctx.fillStyle = pal.dim;
  ctx.font = '400 30px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(item.meta, 30, 214);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function posterTexture(item, accent) {
  const w = 512;
  const h = 680;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  const gradient = ctx.createLinearGradient(0, 0, w, h);
  gradient.addColorStop(0, '#0d1119');
  gradient.addColorStop(0.55, '#0a0d14');
  gradient.addColorStop(1, '#07080c');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);

  const glow = ctx.createRadialGradient(w * 0.78, h * 0.16, 8, w * 0.78, h * 0.16, w * 0.9);
  glow.addColorStop(0, accent);
  glow.addColorStop(0.55, 'rgba(0,0,0,0)');
  ctx.globalAlpha = 0.32;
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = 1;

  ctx.strokeStyle = 'rgba(255,255,255,0.10)';
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, w - 36, h - 36);

  ctx.fillStyle = accent;
  ctx.font = '600 22px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('TRAY CONTROL DECK', 40, 62);

  // 제목 — 단어 단위로 줄바꿈
  const words = String(item.short).split(' ');
  ctx.fillStyle = '#eef2fb';
  ctx.font = '800 54px Pretendard, system-ui, sans-serif';
  let line = '';
  let y = 180;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > w - 80 && line) {
      ctx.fillText(line, 40, y);
      line = word;
      y += 58;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, 40, y);

  ctx.fillStyle = 'rgba(197,210,235,0.7)';
  ctx.font = '400 24px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(String(item.meta), 40, h - 56);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function createGalleryScene({ host, stage, veil, items, reduce, copy, onFocusItem, onBlurItem, onOpenItem }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;';
  host.append(renderer.domElement);

  const pal0 = currentPalette();
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(pal0.bg);
  scene.fog = new THREE.Fog(pal0.bg, 10, 44);

  const camera = new THREE.PerspectiveCamera(56, 1, 0.05, 100);

  /* ── 벽·바닥·천장 ── */
  const outerMat = new THREE.MeshBasicMaterial({ side: THREE.BackSide, map: gradientTexture(pal0.wall) });
  const outerWall = new THREE.Mesh(new THREE.CylinderGeometry(R, R, H, 120, 1, true), outerMat);
  outerWall.position.y = H / 2;
  scene.add(outerWall);

  const innerMat = new THREE.MeshBasicMaterial({ side: THREE.FrontSide, map: gradientTexture(pal0.inner) });
  const innerPillar = new THREE.Mesh(new THREE.CylinderGeometry(RIN, RIN, H, 96, 1, true), innerMat);
  innerPillar.position.y = H / 2;
  scene.add(innerPillar);

  const floorMat = new THREE.MeshBasicMaterial({ map: floorTexture() });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(R, 120), floorMat);
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  const ceilingMat = new THREE.MeshBasicMaterial({ color: pal0.ceiling, side: THREE.DoubleSide });
  const ceiling = new THREE.Mesh(new THREE.CircleGeometry(R, 120), ceilingMat);
  ceiling.rotation.x = -Math.PI / 2;
  ceiling.position.y = H;
  scene.add(ceiling);

  /* ── 공용 지오·재질 ── */
  const geo = {
    print: new THREE.PlaneGeometry(1, 1),
    halo: new THREE.PlaneGeometry(1, 1),
    shadow: new THREE.PlaneGeometry(1, 1),
    label: new THREE.PlaneGeometry(1, 1),
    frame: new THREE.BoxGeometry(1, 1, 1),
    edge: new THREE.BoxGeometry(1, 1, 1),
  };

  let haloTexture = radialTexture(256, pal0.halo);
  let shadowTexture = radialTexture(256, pal0.shadow);

  const frameMat = new THREE.MeshBasicMaterial({ color: pal0.frame });

  const loader = new THREE.TextureLoader();
  const accents = items.map((item, index) => item.accent || ACCENTS[index % ACCENTS.length]);
  const printMats = items.map((item, index) => {
    if (!item.image) {
      return new THREE.MeshBasicMaterial({ map: posterTexture(item, accents[index]) });
    }
    const material = new THREE.MeshBasicMaterial({ color: '#0b0e14' });
    loader.load(
      item.image,
      (texture) => {
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
        texture.minFilter = THREE.LinearFilter;
        material.map = texture;
        material.color.set('#ffffff');
        material.needsUpdate = true;
      },
      undefined,
      () => {
        /* 이미지가 없으면 어두운 판으로 남는다 */
      },
    );
    return material;
  });

  const labelTextures = items.map((item, index) => labelTexture(item, accents[index], pal0));
  const labelMats = labelTextures.map(
    (texture) => new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }),
  );

  const accentMats = items.map(
    (_, index) => new THREE.MeshBasicMaterial({ color: accents[index], transparent: true, opacity: 0.55 }),
  );

  const haloMats = items.map(
    (_, index) =>
      new THREE.MeshBasicMaterial({
        map: haloTexture,
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
        color: accents[index],
        blending: THREE.AdditiveBlending,
      }),
  );

  const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTexture, transparent: true, opacity: 0.55, depthWrite: false });

  const printMeshes = [];

  function buildGroup(index, slotAngle, radius, facing, accentIndex) {
    const group = new THREE.Group();
    const x = radius * Math.cos(slotAngle);
    const z = radius * Math.sin(slotAngle);
    group.position.set(x, 0, z);
    if (facing === 'in') group.lookAt(0, 0, 0);
    else group.lookAt(x * 2, 0, z * 2);

    const halo = new THREE.Mesh(geo.halo, haloMats[accentIndex]);
    halo.scale.set(PW * 2.1, PH * 1.75, 1);
    halo.position.set(0, PY + 0.05, 0.005);
    group.add(halo);

    const shadow = new THREE.Mesh(geo.shadow, shadowMat);
    shadow.scale.set(PW * 1.25, PH * 1.18, 1);
    shadow.position.set(0.05, PY - 0.06, 0.01);
    group.add(shadow);

    const frame = new THREE.Mesh(geo.frame, frameMat);
    frame.scale.set(PW + 0.07, PH + 0.07, 0.06);
    frame.position.set(0, PY, 0.045);
    group.add(frame);

    const print = new THREE.Mesh(geo.print, printMats[accentIndex]);
    print.scale.set(PW, PH, 1);
    print.position.set(0, PY, 0.077);
    print.userData.itemIndex = accentIndex;
    group.add(print);
    printMeshes.push(print);

    const edge = new THREE.Mesh(geo.edge, accentMats[accentIndex]);
    edge.scale.set(PW + 0.07, 0.012, 0.012);
    edge.position.set(0, PY - (PH + 0.07) / 2, 0.08);
    group.add(edge);

    const label = new THREE.Mesh(geo.label, labelMats[accentIndex]);
    const labelW = 0.92;
    label.scale.set(labelW, (labelW * 260) / 640, 1);
    label.position.set(-PW / 2 + labelW / 2, PY - PH / 2 - 0.42, 0.02);
    group.add(label);

    scene.add(group);
    return group;
  }

  for (let s = 0; s < OUTER; s += 1) {
    buildGroup(s, s * STEP, R - 0.02, 'in', s % items.length);
  }
  for (let k = 0; k < INNER; k += 1) {
    buildGroup(k, (k + 0.5) * STEP_IN, RIN + 0.02, 'out', (k + 4) % items.length);
  }

  /* ── 포즈 ── */
  const WALK = { r: 15.6, yaw: -0.3, y: 1.92, pitch: -0.12 };
  const WALK_PORTRAIT = { r: 15.4, yaw: -0.42, y: 1.9, pitch: -0.1 };
  const D = 0.14;

  let portrait = false;
  let walk = { ...WALK };
  let th = D;
  let target = D;
  let current = { th, ...walk };
  let glide = null;
  let focused = null; // { index, wall }

  function pickAngle(angle) {
    let candidate = angle;
    while (candidate - th > Math.PI) candidate -= Math.PI * 2;
    while (candidate - th < -Math.PI) candidate += Math.PI * 2;
    return candidate;
  }

  function focusPose(wall) {
    if (wall === 'outer') {
      return {
        r: portrait ? R - 5.2 : R - 4.26,
        yaw: Math.PI / 2,
        y: portrait ? PY - 1.05 : PY - 0.52,
        pitch: 0,
      };
    }
    return {
      r: portrait ? RIN + 5.2 : RIN + 4.26,
      yaw: -Math.PI / 2,
      y: portrait ? PY - 1.05 : PY - 0.52,
      pitch: 0,
    };
  }

  function applyPose(pose) {
    const position = new THREE.Vector3(pose.r * Math.cos(pose.th), pose.y, pose.r * Math.sin(pose.th));
    const tangent = new THREE.Vector3(Math.sin(pose.th), 0, -Math.cos(pose.th));
    const normal = new THREE.Vector3(Math.cos(pose.th), 0, Math.sin(pose.th));
    const direction = tangent
      .multiplyScalar(Math.cos(pose.yaw))
      .add(normal.multiplyScalar(Math.sin(pose.yaw)));
    direction.y += pose.pitch;
    camera.position.copy(position);
    camera.lookAt(position.clone().add(direction));
  }

  function glideTo(pose, ms) {
    const duration = reduce.matches ? 0 : ms;
    if (duration <= 0) {
      current = { ...pose };
      th = pose.th;
      target = pose.th;
      glide = null;
      return;
    }
    glide = { from: { ...current }, to: { ...pose }, start: performance.now(), duration };
  }

  /* ── 상호작용 ── */
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let dragging = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let dragAngle = 0;
  let dragDistance = 0;

  const canvas = renderer.domElement;

  function localPoint(event) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    dragging = true;
    dragStartX = event.clientX;
    dragStartY = event.clientY;
    dragAngle = target;
    dragDistance = 0;
    canvas.setPointerCapture?.(event.pointerId);
    canvas.style.cursor = 'grabbing';
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!dragging) {
      localPoint(event);
      raycaster.setFromCamera(pointer, camera);
      canvas.style.cursor = raycaster.intersectObjects(printMeshes, false).length ? 'pointer' : 'grab';
      return;
    }
    const dx = event.clientX - dragStartX;
    const dy = event.clientY - dragStartY;
    dragDistance = Math.max(dragDistance, Math.hypot(dx, dy));
    if (dragDistance < 6) return;
    if (focused) stepBack();
    const delta = Math.abs(dx) > Math.abs(dy) ? dx : dy;
    target = dragAngle + delta * (portrait ? 0.0042 : 0.0022);
  });

  const endDrag = (event) => {
    if (!dragging) return;
    dragging = false;
    canvas.style.cursor = 'grab';
    if (dragDistance < 6) handleClick(event);
  };

  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', () => {
    dragging = false;
    canvas.style.cursor = 'grab';
  });

  function handleClick(event) {
    localPoint(event);
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(printMeshes, false)[0];
    if (!hit) {
      if (focused) stepBack();
      return;
    }
    const index = hit.object.userData.itemIndex;
    if (focused && focused.index === index) {
      onOpenItem(index);
      return;
    }
    focusItem(index, hit.point);
  }

  function focusItem(index, point) {
    const angle = Math.atan2(point?.z ?? 0, point?.x ?? 1);
    const slot = pickAngle(angle);
    const wall = Math.hypot(point?.x ?? R, point?.z ?? 0) > R - 0.5 ? 'outer' : 'inner';
    focused = { index, wall };
    onFocusItem(index);
    glideTo({ th: slot, ...focusPose(wall) }, 950);
  }

  function stepBack() {
    if (!focused && !glide) return;
    focused = null;
    onBlurItem();
    th = current.th + D;
    glideTo({ th, ...walk }, 950);
  }

  function openFocused() {
    if (focused) onOpenItem(focused.index);
  }

  function step(direction) {
    if (glide) {
      current = { ...glide.to };
      th = current.th;
      glide = null;
    }
    target = (Math.round((target - D) / STEP) - direction) * STEP + D;
    // 걷는 김에 가장 가까운 바깥 벽 작품을 포커스 카드에 올린다(키보드만으로도 상세까지).
    const slot = Math.round((target - D) / STEP);
    const index = ((slot * 1) % items.length + items.length) % items.length;
    focused = { index, wall: 'outer' };
    onFocusItem(index);
  }

  canvas.addEventListener(
    'wheel',
    (event) => {
      event.preventDefault();
      if (focused) {
        stepBack();
        return;
      }
      const delta = event.deltaMode === 1 ? event.deltaY * 33 : event.deltaY;
      target += -delta * 0.0016;
    },
    { passive: false },
  );

  /* ── 테마 (라이트: 원본 크림 톤 / 다크: TRAY 다크 네온) ── */
  function applyTheme() {
    const pal = currentPalette();
    scene.background = new THREE.Color(pal.bg);
    scene.fog.color.set(pal.bg);
    outerMat.map?.dispose();
    outerMat.map = gradientTexture(pal.wall);
    outerMat.needsUpdate = true;
    innerMat.map?.dispose();
    innerMat.map = gradientTexture(pal.inner);
    innerMat.needsUpdate = true;
    floorMat.map?.dispose();
    floorMat.map = floorTexture();
    floorMat.needsUpdate = true;
    ceilingMat.color.set(pal.ceiling);
    frameMat.color.set(pal.frame);
    haloMats.forEach((material) => {
      material.opacity = pal === PALETTES.light ? 0.85 : 0.5;
    });
    const haloSwap = radialTexture(256, pal.halo);
    haloMats.forEach((material) => {
      material.map = haloSwap;
      material.needsUpdate = true;
    });
    const shadowSwap = radialTexture(256, pal.shadow);
    shadowMat.map = shadowSwap;
    shadowMat.needsUpdate = true;
    labelMats.forEach((material, index) => {
      material.map?.dispose();
      material.map = labelTexture(items[index], accents[index], pal);
      material.needsUpdate = true;
    });
    accentMats.forEach((material) => {
      material.opacity = pal === PALETTES.light ? 0.8 : 0.55;
    });
    // 부드러운 전환 — 잠깐 베일을 덮었다 걷는다.
    if (veil && !reduce.matches) {
      veil.style.transition = 'none';
      veil.style.opacity = '0.85';
      requestAnimationFrame(() => {
        veil.style.transition = 'opacity 380ms ease-out';
        veil.style.opacity = '0';
      });
    }
    host.dataset.galleryTheme = pal === PALETTES.light ? 'light' : 'dark';
  }

  host.dataset.galleryTheme = currentPalette() === PALETTES.light ? 'light' : 'dark';
  const themeObserver = new MutationObserver(() => applyTheme());
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  /* ── 크기 ── */
  function resize() {
    const width = stage.clientWidth || 1;
    const height = stage.clientHeight || 1;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    portrait = width < height;
    walk = portrait ? { ...WALK_PORTRAIT } : { ...WALK };
    camera.fov = portrait ? 70 : 56;
    camera.updateProjectionMatrix();
    if (!glide) current = { ...walk, th: current.th };
    applyPose(current);
  }

  /* ── 루프 ── */
  let running = false;
  let frame = 0;
  let last = performance.now();
  let started = false;

  function tick(now) {
    frame = 0;
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    if (glide) {
      const t = Math.min(1, (now - glide.start) / glide.duration);
      const { from, to } = glide;
      current = {
        th: lerp(from.th, to.th, easeOut4(t)),
        r: lerp(from.r, to.r, easeOut3(t)),
        yaw: lerp(from.yaw, to.yaw, easeOut2(t)),
        y: lerp(from.y, to.y, easeOut3(t)),
        pitch: lerp(from.pitch, to.pitch, easeOut3(t)),
      };
      th = current.th;
      if (t >= 1) {
        glide = null;
        current = { ...to };
        target = to.th;
      }
    } else {
      th += (target - th) * (1 - Math.exp(-dt / 0.36));
      current = { ...walk, th };
    }

    applyPose(current);
    renderer.render(scene, camera);
    frame = requestAnimationFrame(tick);
  }

  function start() {
    if (running) return;
    running = true;
    last = performance.now();
    if (!frame) frame = requestAnimationFrame(tick);
    if (!started) {
      started = true;
      resize();
      if (!reduce.matches) {
        const intro = { ...walk, th: D + 0.16, r: walk.r - 0.35 };
        current = intro;
        glideTo({ th: D, ...walk }, 1400);
      }
      veil?.classList.add('is-clear');
      host.dataset.galleryReady = 'true';
    }
  }

  function pause() {
    running = false;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      if (entries[0]?.isIntersecting) start();
      else pause();
    },
    { threshold: 0.05 },
  );
  observer.observe(stage);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
    else start();
  });

  const resizeObserver = new ResizeObserver(() => resize());
  resizeObserver.observe(stage);

  resize();
  canvas.style.cursor = 'grab';
  start();

  return {
    pause,
    resume: start,
    wake: () => {
      resize();
      start();
    },
    step,
    stepBack,
    openFocused,
  };
}
