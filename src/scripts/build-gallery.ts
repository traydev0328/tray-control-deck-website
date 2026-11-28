/**
 * 쇼룸 UI — 모드 전환, 목록, 상세 시트, 키보드.
 *
 * 항목·색·문구는 서버가 만든 `data-gallery-items` / `data-gallery-copy` 를 읽는다.
 * 3D 는 `gallery-scene` 을 dynamic import 로 받아 붙인다(목록 선호·WebGL 없음이면 받지 않는다).
 */

interface ItemData {
  id: string;
  short: string;
  name: string;
  meta: string;
  platform: string;
  editionLabel: string;
  pair: string | null;
  version: string;
  fileName: string;
  size: number;
  sha256: string;
  url: string;
  image: string;
  note: string;
  chips: string[];
  accent: string;
  file: boolean;
}

interface CopyData {
  walkHint: string;
  focusHint: string;
  open: string;
}

interface ShowroomApp {
  pause(): void;
  resume(): void;
  wake(): void;
  step(direction: number): void;
  stepBack(): void;
  openFocused(): void;
}

const root = document.querySelector<HTMLElement>('[data-gallery]');

if (root) {
  const host = root;
  const items = JSON.parse(host.dataset.galleryItems ?? '[]') as ItemData[];
  const copy = JSON.parse(host.dataset.galleryCopy ?? '{}') as CopyData;

  const stage = host.querySelector<HTMLElement>('[data-gallery-stage]');
  const canvasHost = host.querySelector<HTMLElement>('[data-gallery-host]');
  const veil = host.querySelector<HTMLElement>('[data-gallery-veil]');
  const hint = host.querySelector<HTMLElement>('[data-gallery-hint]');
  const focusCard = host.querySelector<HTMLElement>('[data-gallery-focus]');
  const focusName = host.querySelector<HTMLElement>('[data-gallery-focus-name]');
  const focusMeta = host.querySelector<HTMLElement>('[data-gallery-focus-meta]');
  const openButton = host.querySelector<HTMLButtonElement>('[data-gallery-open]');
  const sheet = host.querySelector<HTMLDialogElement>('[data-gallery-sheet]');
  const list = host.querySelector<HTMLElement>('[data-gallery-list]');
  const modes = Array.from(host.querySelectorAll<HTMLButtonElement>('[data-gallery-mode]'));
  const prev = host.querySelector<HTMLButtonElement>('[data-gallery-prev]');
  const next = host.querySelector<HTMLButtonElement>('[data-gallery-next]');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  let mode: '3d' | 'list' = 'list';
  let app: ShowroomApp | null = null;
  let mounted = false;

  function formatSize(bytes: number) {
    if (!bytes) return '—';
    const units = ['B', 'KB', 'MB', 'GB'];
    let value = bytes;
    let unit = 0;
    while (value >= 1024 && unit < units.length - 1) {
      value /= 1024;
      unit += 1;
    }
    return `${value >= 10 || unit === 0 ? Math.round(value) : value.toFixed(1)} ${units[unit]}`;
  }

  function openSheet(item: ItemData) {
    if (!sheet) return;
    const set = (selector: string, value: string) => {
      const node = sheet.querySelector<HTMLElement>(selector);
      if (node) node.textContent = value;
    };

    set('[data-sheet-name]', item.short);
    set('[data-sheet-platform]', item.chips.slice(0, 2).join(' · '));
    set('[data-sheet-note]', item.note);
    if (item.version) set('[data-sheet-version]', `v${item.version}`);
    if (item.size) set('[data-sheet-size]', formatSize(item.size));
    if (item.fileName) set('[data-sheet-file]', item.fileName);
    if (item.sha256) set('[data-sheet-sha]', item.sha256);

    const image = sheet.querySelector<HTMLElement>('[data-sheet-image]');
    if (image) {
      if (item.image) {
        image.style.backgroundImage = `url("${item.image}")`;
        image.removeAttribute('data-empty');
      } else {
        image.style.removeProperty('background-image');
        image.setAttribute('data-empty', 'true');
      }
    }

    const link = sheet.querySelector<HTMLAnchorElement>('[data-sheet-download]');
    if (link) {
      link.href = item.url;
      if (item.file) {
        link.setAttribute('download', '');
        link.setAttribute('target', '_blank');
      } else {
        link.removeAttribute('download');
        link.removeAttribute('target');
      }
    }
    const action = sheet.querySelector<HTMLElement>('[data-sheet-action]');
    if (action) action.textContent = item.file ? copy.open : copy.open;

    // 칩 — 파일의 에디션(쌍)과 항목 태그.
    const chipRow = sheet.querySelector<HTMLElement>('[data-sheet-editions]');
    if (chipRow) {
      chipRow.textContent = '';
      const siblings = item.pair ? items.filter((candidate) => candidate.pair === item.pair) : [];
      const entries: { label: string; active: boolean; onClick?: () => void }[] = [];
      for (const sibling of siblings) {
        entries.push({ label: sibling.editionLabel, active: sibling.id === item.id, onClick: () => openSheet(sibling) });
      }
      for (const chip of item.chips) {
        if (!chip) continue;
        if (entries.some((entry) => entry.label === chip)) continue;
        entries.push({ label: chip, active: false });
      }
      for (const entry of entries) {
        const node = document.createElement(entry.onClick ? 'button' : 'span');
        node.className = 'gal-chip';
        node.textContent = entry.label;
        if (entry.onClick && node instanceof HTMLButtonElement) {
          node.type = 'button';
          node.setAttribute('aria-pressed', String(entry.active));
          node.addEventListener('click', entry.onClick);
        }
        chipRow.append(node);
      }
      chipRow.hidden = entries.length === 0;
    }

    if (typeof sheet.showModal === 'function') {
      if (!sheet.open) sheet.showModal();
    } else {
      sheet.setAttribute('open', '');
    }
    app?.pause();
  }

  function closeSheet() {
    if (!sheet) return;
    if (sheet.open) sheet.close();
    else sheet.removeAttribute('open');
  }

  sheet?.addEventListener('click', (event) => {
    if (event.target === sheet) closeSheet();
  });
  sheet?.querySelector('[data-sheet-close]')?.addEventListener('click', closeSheet);
  sheet?.addEventListener('close', () => app?.resume());

  function setMode(nextMode: '3d' | 'list', announce = true) {
    mode = nextMode;
    for (const button of modes) {
      button.setAttribute('aria-pressed', String(button.dataset.galleryMode === nextMode));
    }
    if (stage) stage.hidden = nextMode === 'list';
    if (list) list.hidden = nextMode !== 'list';
    if (nextMode === 'list') {
      app?.pause();
      focusCard?.setAttribute('hidden', '');
    } else if (!mounted) {
      mounted = true;
      void mount();
    } else {
      app?.resume();
      app?.wake();
    }
    if (announce && nextMode === '3d') app?.wake();
  }

  modes.forEach((button) => {
    button.addEventListener('click', () => {
      const target = button.dataset.galleryMode === 'list' ? 'list' : '3d';
      setMode(target);
      try {
        localStorage.setItem('tcd-showroom-view', target);
      } catch {
        /* 저장 실패는 무시 */
      }
    });
  });

  async function mount() {
    if (!stage || !canvasHost) return;
    try {
      const module = await import('./gallery-scene');
      app = module.createGalleryScene({
        host: canvasHost,
        stage,
        veil,
        items,
        reduce,
        copy,
        onFocusItem: (index: number) => {
          const item = items[index];
          if (!item) return;
          if (focusName) focusName.textContent = item.short;
          if (focusMeta) focusMeta.textContent = item.meta;
          if (focusCard) focusCard.removeAttribute('hidden');
          if (hint) hint.textContent = copy.focusHint;
        },
        onBlurItem: () => {
          if (focusCard) focusCard.setAttribute('hidden', '');
          if (hint) hint.textContent = copy.walkHint;
        },
        onOpenItem: (index: number) => {
          const item = items[index];
          if (item) openSheet(item);
        },
      });
      prev?.addEventListener('click', () => app?.step(-1));
      next?.addEventListener('click', () => app?.step(1));
      openButton?.addEventListener('click', () => app?.openFocused());
      if (mode === 'list') app.pause();
    } catch (error) {
      console.warn('[showroom] 3D view unavailable', error);
      setMode('list', false);
      const note = host.querySelector<HTMLElement>('[data-gallery-fallback]');
      if (note) note.removeAttribute('hidden');
    }
  }

  const probe = document.createElement('canvas');
  const webgl = Boolean(probe.getContext('webgl2') ?? probe.getContext('webgl'));
  if (!webgl) {
    const note = host.querySelector<HTMLElement>('[data-gallery-fallback]');
    if (note) note.removeAttribute('hidden');
    for (const button of modes) {
      if (button.dataset.galleryMode === '3d') {
        button.setAttribute('aria-disabled', 'true');
        button.disabled = true;
      }
    }
    setMode('list', false);
  } else {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem('tcd-showroom-view');
    } catch {
      saved = null;
    }
    setMode(saved === 'list' ? 'list' : '3d', false);
  }

  document.addEventListener('keydown', (event) => {
    if (sheet?.open) return;
    if (mode !== '3d') return;
    const tag = (event.target as HTMLElement | null)?.tagName ?? '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      app?.step(1);
      event.preventDefault();
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      app?.step(-1);
      event.preventDefault();
    } else if (event.key === 'Enter' && focusCard && !focusCard.hasAttribute('hidden')) {
      app?.openFocused();
      event.preventDefault();
    } else if (event.key === 'Escape') {
      app?.stepBack();
    }
  });
}

export {};
