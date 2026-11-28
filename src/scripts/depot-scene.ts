// @ts-nocheck
/**
 * 크레인 데포 — 홈의 3D 입구.
 *
 * 컨테이너 7개가 사이트의 섹션(다운로드·문서·테마·기능·변경 기록·오픈소스·라이브 데모)을 담고 있고,
 * 하나를 누르면 레일 위 크레인이 이동 → 케이블 하강 → 집기 → 들어올리기 → 도어 열림 → 안쪽 카드(CTA).
 * 세부 타이밍은 요청받은 레퍼런스(0.22+d/2600s, 0.36s, 0.55s, 0.42s, 122°)를 따르며,
 * 색은 TRAY 의 다크 옵시디언 + 인디고/시안으로 바꿨다.
 */
import * as THREE from '../vendor/three.module.js';

const COARSE = Math.PI / 180;

const ease = {
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  out: (t) => 1 - Math.pow(1 - t, 3),
  outQuad: (t) => 1 - (1 - t) * (1 - t),
  inQuad: (t) => t * t,
  outExpo: (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
};

const LIGHT_SHELLS = ['#1F2E5C', '#E0A93B', '#F2EBDD', '#8FC3E6', '#1F2E5C', '#E0A93B', '#8FC3E6'];
const LIGHT_ACCENTS = ['#F0653F', '#1F2E5C', '#E0A93B', '#2E6FA8', '#F0653F', '#1F2E5C', '#2E6FA8'];

const isLight = () => document.documentElement.dataset.theme === 'light';

function themeOf(item) {
  if (!isLight()) return { shell: item.color, accent: item.accent, ink: item.ink, plate: 'rgba(6, 8, 12, 0.86)' };
  const index = item.index ?? 0;
  return {
    shell: LIGHT_SHELLS[index % LIGHT_SHELLS.length],
    accent: LIGHT_ACCENTS[index % LIGHT_ACCENTS.length],
    ink: '#1F2E5C',
    plate: 'rgba(255, 249, 236, 0.92)',
  };
}

function keycapTexture(item) {
  const w = 768;
  const h = 384;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  const theme = themeOf(item);
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, theme.shell);
  bg.addColorStop(1, isLight() ? theme.shell : '#0a0d13');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 컨트롤덱 버튼 키캡 — 규칙적인 격자에 몇 개만 점등
  const cols = 10;
  const rows = 5;
  const pad = 12;
  const size = (w - pad * (cols + 1)) / cols;
  let seed = 7;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const lit = rand() > 0.68;
      const x = pad + col * (size + pad);
      const y = pad + row * (size + pad) + 46;
      if (y + size > h - 10) continue;
      ctx.beginPath();
      ctx.roundRect(x, y, size, size, 8);
      ctx.fillStyle = lit ? `${theme.accent}88` : isLight() ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.1)';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = lit ? theme.accent : isLight() ? 'rgba(20,24,40,0.22)' : 'rgba(255,255,255,0.2)';
      ctx.stroke();
      if (lit) {
        ctx.beginPath();
        ctx.roundRect(x + 4, y + 4, size - 8, 5, 3);
        ctx.fillStyle = theme.accent;
        ctx.globalAlpha = 0.85;
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
  }

  // 라벨 판
  ctx.fillStyle = theme.plate;
  ctx.fillRect(16, 12, w - 32, 44);
  ctx.fillStyle = theme.ink;
  ctx.font = '800 26px Pretendard, system-ui, sans-serif';
  ctx.fillText(item.label, 30, 42);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function interiorTexture(item) {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#0b0f17');
  g.addColorStop(1, '#06080c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  const glow = ctx.createRadialGradient(w * 0.5, h * 1.1, 10, w * 0.5, h * 1.1, w * 0.7);
  glow.addColorStop(0, `${item.accent}66`);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  for (let x = 0; x < w; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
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

const SIZES = {
  std: { L: 2.1, H: 0.95, D: 0.95 },
  hero: { L: 3.1, H: 1.25, D: 1.15 },
  cube: { L: 1.15, H: 0.88, D: 1.0 },
};

export function createDepotScene({ host, stage, items, reduce, card, onFocus, onBlur, onOpen }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;';
  host.append(renderer.domElement);

  const scene = new THREE.Scene();
  const bgColor = () => (isLight() ? '#E27657' : '#050607');
  scene.background = null; // 투명 — 뒤의 거대 타이포와 CSS 그라디언트가 보인다
  scene.fog = new THREE.Fog(bgColor(), 11, 30);

  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 60);
  const target = new THREE.Vector3(0, 1.35, 0);
  camera.position.set(0, 2.1, 11.4);
  camera.lookAt(target);

  const ambient = new THREE.AmbientLight('#ffffff', 2.6);
  scene.add(ambient);
  scene.add(new THREE.HemisphereLight('#dfe9ff', '#0a0d14', 0.5));
  const key = new THREE.DirectionalLight('#eaf1ff', 1.35);
  key.position.set(-6, 9, 8);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.0008;
  key.shadow.camera.left = -7;
  key.shadow.camera.right = 7;
  key.shadow.camera.top = 7;
  key.shadow.camera.bottom = -7;
  scene.add(key);
  const fill = new THREE.DirectionalLight('#9db6ff', 0.55);
  fill.position.set(7, 3, 6);
  scene.add(fill);

  // 바닥 그림자
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 20), new THREE.ShadowMaterial({ opacity: 0.42 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.2;
  floor.receiveShadow = true;
  scene.add(floor);

  // 월드의 은은한 바닥 그리드
  let grid = new THREE.GridHelper(24, 24, isLight() ? '#c46a4f' : '#1a2030', isLight() ? '#d07a5d' : '#10141c');
  grid.position.y = 0.19;
  scene.add(grid);

  const normalMap = corrugation();

  const groups = [];
  const pickables = [];
  // 좁은 화면에서는 이 그룹을 통째로 줄여 상자들이 화면 밖으로 나가지 않게 한다.
  const pile = new THREE.Group();
  scene.add(pile);
  let pileScale = 1;

  function makeContainer(item, index) {
    const size = SIZES[item.size] ?? SIZES.std;
    const group = new THREE.Group();
    const shell = new THREE.MeshStandardMaterial({
      color: themeOf(item).shell,
      roughness: 0.62,
      metalness: 0.08,
      normalMap,
      normalScale: new THREE.Vector2(0.55, 0.55),
    });
    const inside = new THREE.MeshBasicMaterial({ color: '#0a0d14' });

    const body = new THREE.Mesh(new THREE.BoxGeometry(size.L, size.H, size.D), [
      shell, shell, shell, shell, inside, inside,
    ]);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // 프레임 바 (조금 더 어두운 색)
    const frameMat = new THREE.MeshStandardMaterial({ color: themeOf(item).shell, roughness: 0.45, metalness: 0.15 });
    const bar = (w, h, d, x, y, z) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), frameMat);
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      group.add(mesh);
    };
    const F = 0.07;
    bar(F, size.H + 0.02, F, -size.L / 2, 0, size.D / 2);
    bar(F, size.H + 0.02, F, size.L / 2, 0, size.D / 2);
    bar(F, size.H + 0.02, F, -size.L / 2, 0, -size.D / 2);
    bar(F, size.H + 0.02, F, size.L / 2, 0, -size.D / 2);
    bar(size.L + 0.02, F, F, 0, size.H / 2, size.D / 2);
    bar(size.L + 0.02, F, F, 0, -size.H / 2, size.D / 2);

    // 문 두 짝 (키캡 텍스처)
    const doorMat = new THREE.MeshStandardMaterial({
      map: keycapTexture(item),
      roughness: 0.55,
      metalness: 0.1,
    });
    const doorW = size.L / 2 - F;
    const doorH = size.H - F * 2;
    const doors = [];
    for (const side of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.position.set((side * size.L) / 2 - (side * F) / 2, 0, size.D / 2 + 0.03);
      const panel = new THREE.Mesh(new THREE.BoxGeometry(doorW, doorH, 0.05), doorMat);
      panel.position.x = (-side * doorW) / 2;
      panel.castShadow = true;
      pivot.add(panel);
      group.add(pivot);
      doors.push({ pivot, side });
    }

    // 내부 (문이 열리면 보인다)
    const interior = new THREE.Mesh(
      new THREE.PlaneGeometry(size.L - F * 2, size.H - F * 2),
      new THREE.MeshBasicMaterial({ map: interiorTexture(item) }),
    );
    interior.position.z = -size.D / 2 + 0.02;
    group.add(interior);

    group.position.set(item.pos[0], item.pos[1], item.pos[2]);
    group.rotation.set(item.rot[0] * COARSE, item.rot[1], item.rot[2]);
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
    pickables.push(body);
    doors.forEach((door) => pickables.push(...door.pivot.children));
    return group;
  }

  items.forEach(makeContainer);

  /* ── 크레인 ── */
  const RAIL_Y = 4.55;
  const steel = new THREE.MeshStandardMaterial({ color: '#dfe3ea', roughness: 0.38, metalness: 0.35 });
  const darkSteel = new THREE.MeshStandardMaterial({ color: '#7b8496', roughness: 0.45, metalness: 0.4 });

  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 16, 16), steel);
  rail.rotation.z = Math.PI / 2;
  rail.position.set(0, RAIL_Y, -0.55);
  rail.castShadow = true;
  scene.add(rail);

  const trolley = new THREE.Group();
  const trolleyBody = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.34, 0.4), steel);
  trolleyBody.castShadow = true;
  trolley.add(trolleyBody);
  const wheelGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.1, 12);
  for (const x of [-0.22, 0.22]) {
    const wheel = new THREE.Mesh(wheelGeo, darkSteel);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(x, 0.02, 0);
    trolley.add(wheel);
  }
  trolley.position.set(0, RAIL_Y - 0.12, -0.55);
  scene.add(trolley);

  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1, 8), darkSteel);
  cable.position.set(0, RAIL_Y - 0.5, -0.55);
  scene.add(cable);

  const spreader = new THREE.Group();
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.2, 0.34), steel);
  plate.castShadow = true;
  spreader.add(plate);
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.12, 12), darkSteel);
  knob.position.y = 0.16;
  spreader.add(knob);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.06, 0.1), darkSteel);
  bar.position.y = -0.13;
  spreader.add(bar);
  scene.add(spreader);

  /* ── 상태 ── */
  let openGroup = null;
  let busy = false;
  let queued = null;
  let running = false;
  let frame = 0;
  let last = performance.now();

  const clock = { t: 0 };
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

  function setCable(fromY, toY) {
    const length = Math.max(0.2, fromY - toY);
    cable.scale.y = length;
    cable.position.y = (fromY + toY) / 2;
  }

  function attachPoint(group) {
    const box = new THREE.Box3().setFromObject(group);
    return new THREE.Vector3((box.min.x + box.max.x) / 2, box.max.y, (box.min.z + box.max.z) / 2);
  }

  const REST_CABLE = 1.15;

  function restSpreader(x = 0) {
    trolley.position.x = x;
    const y = RAIL_Y - 0.12 - REST_CABLE;
    spreader.position.set(x, y, -0.55);
    setCable(RAIL_Y - 0.12, y + 0.15);
  }

  function cardLayout(group) {
    if (!card) return null;
    const u = group.userData;
    const box = new THREE.Box3().setFromObject(group);
    const corners = [];
    const size = u.size;
    const world = new THREE.Vector3();
    const rect = renderer.domElement.getBoundingClientRect();
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        world.set(sx * (size.L / 2 - 0.07), sy * (size.H / 2 - 0.07), -size.D / 2 + 0.06);
        const placed = group.localToWorld(world.clone());
        const v = placed.project(camera);
        corners.push({
          x: (v.x * 0.5 + 0.5) * rect.width,
          y: (-v.y * 0.5 + 0.5) * rect.height,
        });
      }
    }
    const xs = corners.map((c) => c.x);
    const ys = corners.map((c) => c.y);
    const left = Math.min(...xs);
    const right = Math.max(...xs);
    const top = Math.min(...ys);
    const bottom = Math.max(...ys);
    return { left, top, width: right - left, height: bottom - top, box };
  }

  function placeCard(group) {
    if (!card) return;
    const layout = cardLayout(group);
    if (!layout) return;
    const scale = Math.min(layout.height / 240, layout.width / 520);
    card.style.setProperty('--c', `${Math.max(0.46, scale)}px`);
    card.style.left = `${Math.max(6, layout.left)}px`;
    card.style.top = `${Math.max(6, layout.top)}px`;
    card.style.width = `${Math.max(120, layout.width)}px`;
    card.style.height = `${Math.max(90, layout.height)}px`;
    card.classList.toggle('is-tight', layout.height < 150);
    card.classList.toggle('is-tiny', layout.height < 115 || layout.width < 190);
    card.classList.add('is-on');
    host.dataset.cardRect = `${Math.round(layout.width)}x${Math.round(layout.height)}`;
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

  function hangTarget(group) {
    const u = group.userData;
    const size = u.size;
    const rect = renderer.domElement.getBoundingClientRect();
    const narrow = rect.width / rect.height < 1.05;
    const fitW = Math.min(narrow ? 2.9 : 3.5, (rect.width / rect.height) * (narrow ? 2.9 : 2.2));
    const fitH = 1.95;
    const scale = Math.min(fitW / size.L, fitH / size.H) / pileScale;
    return {
      x: 0,
      y: RAIL_Y - 1.15 - (size.H * scale * pileScale) / 2 - 0.18,
      z: 0.55,
      scale,
    };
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
    const travel = 0.22 + Math.abs(trolley.position.x - attach.x) / 2.6;

    // 1) 이동
    const startX = trolley.position.x;
    await anim(travel, (t) => {
      const x = startX + (attach.x - startX) * t;
      trolley.position.x = x;
      spreader.position.x = x;
      cable.position.x = x;
    }, ease.inOut);

    // 2) 케이블 하강
    const fromY = spreader.position.y;
    const toY = attach.y + 0.24;
    await anim(0.36, (t) => {
      const y = fromY + (toY - fromY) * ease.outQuad(t);
      spreader.position.y = y;
      setCable(RAIL_Y - 0.12, y + 0.15);
    });
    await wait(0.08);

    // 3) 들어올리기
    const from = { p: group.position.clone(), r: group.rotation.clone() };
    group.traverse((node) => {
      if (node.isMesh) node.castShadow = false;
    });
    await anim(0.55, (t) => {
      const k = ease.outQuad(t);
      group.position.set(
        from.p.x + (hang.x - from.p.x) * k,
        from.p.y + (hang.y - from.p.y) * k,
        from.p.z + (hang.z - from.p.z) * k,
      );
      group.rotation.set(from.r.x * (1 - k), from.r.y * (1 - k), from.r.z * (1 - k));
      const s = 1 + (hang.scale - 1) * k;
      group.scale.setScalar(s);
      const a = attachPoint(group);
      trolley.position.x = a.x;
      spreader.position.set(a.x, a.y + 0.24, -0.55 + (hang.z - (a.z + 0.55)) * 0);
      cable.position.x = a.x;
      setCable(RAIL_Y - 0.12, a.y + 0.39);
    });

    // 4) 흔들림
    await anim(0.7, (t) => {
      group.rotation.z += 0.03 * Math.sin(3 * Math.PI * t) * (1 - t);
    });

    // 5) 카드
    fillCard(group);
    placeCard(group);
    await wait(0.05);

    // 6) 도어 열기
    const theta = (122 * Math.PI) / 180;
    const doors = u.doors;
    await anim(0.42, (t) => {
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
    const theta = (122 * Math.PI) / 180;
    await anim(0.17, (t) => {
      const k = 1 - ease.inQuad(t);
      u.doors[0].pivot.rotation.y = theta * k;
      u.doors[1].pivot.rotation.y = -theta * k;
    });
    await wait(0.06);
    const from = { p: group.position.clone(), r: group.rotation.clone(), s: group.scale.x };
    await anim(0.42, (t) => {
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
    group.position.y += 0;
    group.traverse((node) => {
      if (node.isMesh) node.castShadow = true;
    });
    openGroup = null;
    onBlur();
    await anim(0.3, (t) => {
      const y = spreader.position.y + (RAIL_Y - 0.12 - REST_CABLE - spreader.position.y) * t;
      spreader.position.set(trolley.position.x, y, -0.55);
      setCable(RAIL_Y - 0.12, y + 0.15);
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

  renderer.domElement.addEventListener('pointermove', (event) => {
    renderer.domElement.style.cursor = pick(event) ? 'pointer' : 'default';
  });

  renderer.domElement.addEventListener('click', (event) => {
    const group = pick(event);
    if (!group) return;
    if (group === openGroup) void close(group);
    else void open(group);
  });

  renderer.domElement.addEventListener(
    'wheel',
    () => {
      /* 페이지 스크롤을 막지 않는다 — 휠은 이 무대에서 아무 것도 하지 않는다 */
    },
    { passive: true },
  );

  /* ── 테마 전환 (라이트: 원본 테라코타/네이비·머스터드·아이보리·스카이 / 다크: TRAY 다크) ── */
  function applyTheme() {
    const light = isLight();
    scene.fog.color.set(bgColor());
    ambient.intensity = light ? 2.4 : 2.6;
    for (const group of groups) {
      const u = group.userData;
      const theme = themeOf(u);
      u.shell.color.set(theme.shell);
      u.frameMat.color.set(theme.shell);
      u.doorMat.map?.dispose();
      u.doorMat.map = keycapTexture(u);
      u.doorMat.needsUpdate = true;
    }
    key.color.set(light ? '#fff6e6' : '#eaf1ff');
    key.intensity = light ? 0.7 : 0.85;
    fill.color.set(light ? '#ffd9c2' : '#9db6ff');
    scene.remove(grid);
    grid.geometry.dispose();
    grid.material.dispose();
    grid = new THREE.GridHelper(24, 24, light ? '#c46a4f' : '#1a2030', light ? '#d07a5d' : '#10141c');
    grid.position.y = 0.19;
    scene.add(grid);
    if (stage) stage.dataset.craneTheme = light ? 'light' : 'dark';
  }

  new MutationObserver(() => applyTheme()).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });

  /* ── 크기·루프 ── */
  function resize() {
    const width = stage.clientWidth || 1;
    const height = stage.clientHeight || 1;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    const aspect = width / height;
    // 데스크톱은 폭 9.2 유닛을 담고, 세로 화면(폰)은 상자더미를 0.58배로 줄여 5.2 유닛에 담는다.
    const wide = aspect >= 1.05;
    const halfWidth = wide ? 4.6 : 2.55;
    const distance = halfWidth / (Math.tan((camera.fov * Math.PI) / 360) * aspect);
    camera.position.set(0, wide ? 2.35 : 2.15, Math.max(8.6, distance));
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    pileScale = wide ? 1 : Math.min(1, halfWidth / 4.5);
    pile.scale.setScalar(pileScale);
    pile.position.y = wide ? 0 : 0.1;
    restSpreader(trolley.position.x);
    if (openGroup) placeCard(openGroup);
  }

  function tick(now) {
    frame = 0;
    if (!running) return;
    last = now;
    clock.t = now;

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
    if (openGroup && card?.classList.contains('is-on')) placeCard(openGroup);

    renderer.render(scene, camera);
    frame = requestAnimationFrame(tick);
  }

  function start() {
    running = true;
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
    { threshold: 0.05 },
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
