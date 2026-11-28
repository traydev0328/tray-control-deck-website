/**
 * 크레인 데포 컨트롤러 — data 속성 읽기, 3D 지연 로드, 메뉴 버튼 연결, 폴백.
 * 3D 는 화면에 들어올 때 한 번만 받는다(three 약 600KB 는 홈에서만, 그마저도 지연).
 */
interface Portals {
  index: number;
  label: string;
  href: string;
}

interface App {
  pause(): void;
  resume(): void;
  openIndex(index: number): void;
  close(): void;
  isOpen(): boolean;
}

const root = document.querySelector<HTMLElement>('[data-crane]');

if (root) {
  const host = root;
  const data = JSON.parse(host.dataset.craneItems ?? '[]') as Portals[];
  const host3d = host.querySelector<HTMLElement>('[data-crane-host]');
  const stage = host;
  const veil = host.querySelector<HTMLElement>('[data-crane-veil]');
  const card = host.querySelector<HTMLElement>('[data-crane-card]');
  const fallback = host.querySelector<HTMLElement>('[data-crane-fallback]');
  const menu = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-crane-open]'));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  let app: App | null = null;
  let loading = false;

  async function mount() {
    if (app || loading || !host3d) return;
    loading = true;
    try {
      const module = await import('./depot-scene');
      app = module.createDepotScene({
        host: host3d,
        stage,
        items: data,
        reduce,
        card,
        onFocus: () => {
          const hint = host.querySelector<HTMLElement>('[data-crane-hint]');
          if (hint) hint.style.opacity = '0';
        },
        onBlur: () => {
          const hint = host.querySelector<HTMLElement>('[data-crane-hint]');
          if (hint) hint.style.opacity = '';
        },
        onOpen: () => {},
      });
      veil?.classList.add('is-clear');
      host.dataset.craneReady = 'true';
    } catch (error) {
      console.warn('[crane] 3D unavailable', error);
      if (fallback) fallback.removeAttribute('hidden');
      host.dataset.craneFailed = 'true';
      veil?.classList.add('is-clear');
    } finally {
      loading = false;
    }
  }

  // '3D 둘러보기' 는 상자를 하나씩 열어 보여 준다: 다운로드 → 문서 → 테마 → …
  const tour = [6, 0, 1, 2, 3, 4, 5];
  let tourStep = 0;

  menu.forEach((button) => {
    button.addEventListener('click', async () => {
      const explore = button.hasAttribute('data-crane-explore');
      const fixedIndex = Number(button.dataset.craneOpen ?? '-1');
      await mount();
      if (!app) return;
      const index = explore ? tour[tourStep++ % tour.length] : fixedIndex;
      app.openIndex(index);
    });
  });

  const probe = document.createElement('canvas');
  const webgl = Boolean(probe.getContext('webgl2') ?? probe.getContext('webgl'));
  if (!webgl) {
    if (fallback) fallback.removeAttribute('hidden');
    host.dataset.craneFailed = 'true';
    veil?.classList.add('is-clear');
    veil?.setAttribute('hidden', '');
  } else {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          void mount();
          observer.disconnect();
        }
      },
      { rootMargin: '200px' },
    );
    observer.observe(host);
  }
}

export {};
