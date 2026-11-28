/**
 * 테마 미리보기 전환 — 홈의 테마 카드에서 무대(태블릿 화면)의 토큰을 바꾼다.
 *
 * · 색·반경은 CSS 변수만 갈아 끼운다. 등록된(@property) 변수라 600ms 동안 보간된다.
 * · 레이아웃·리페인트 면적을 최소화하기 위해 transform·opacity 외 CSS 는 건드리지 않는다.
 * · prefers-reduced-motion 이면 즉시 바뀐다(전환도, 카드 애니메이션도 없음).
 */

import { prefersReducedMotion } from './env.js';

const picker = document.querySelector<HTMLElement>('[data-tp-picker]');

if (picker) {
  const screen = document.querySelector<HTMLElement>('[data-tp-screen]');
  const nameEl = document.querySelector<HTMLElement>('[data-tp-name]');
  const metaEl = document.querySelector<HTMLElement>('[data-tp-meta]');
  const options = Array.from(picker.querySelectorAll<HTMLButtonElement>('[data-tp-option]'));
  const reduce = prefersReducedMotion();

  function apply(button: HTMLButtonElement) {
    for (const option of options) {
      option.setAttribute('aria-pressed', String(option === button));
    }

    if (screen) {
      screen.style.setProperty('--tp-bg', button.dataset.tpBg ?? '');
      screen.style.setProperty('--tp-surface', button.dataset.tpSurface ?? '');
      screen.style.setProperty('--tp-accent', button.dataset.tpAccent ?? '');
      screen.style.setProperty('--tp-text', button.dataset.tpText ?? '');
      screen.style.setProperty('--tp-dim', button.dataset.tpDim ?? '');
      screen.style.setProperty('--tp-radius', button.dataset.tpRadius ?? '18px');
    }

    if (nameEl && button.dataset.tpName) nameEl.textContent = button.dataset.tpName;
    if (metaEl && button.dataset.tpMeta) metaEl.textContent = button.dataset.tpMeta;

    if (!reduce) {
      button.classList.remove('is-applied');
      void button.offsetWidth;
      button.classList.add('is-applied');
      window.setTimeout(() => button.classList.remove('is-applied'), 560);
    }
  }

  options.forEach((button) => {
    button.addEventListener('click', () => apply(button));
  });

  // 키보드 좌우 이동 — 카드 사이를 화살표로 옮겨 다닐 수 있게.
  picker.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp' && event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    const index = options.indexOf(document.activeElement as HTMLButtonElement);
    if (index < 0) return;
    event.preventDefault();
    const step = event.key === 'ArrowDown' || event.key === 'ArrowRight' ? 1 : -1;
    const next = options[(index + step + options.length) % options.length];
    next.focus();
    apply(next);
  });
}
