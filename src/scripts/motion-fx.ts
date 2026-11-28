/**
 * 마이크로 인터랙션 — 스포트라이트(포인터 추적), 3D 틸트, 자석 버튼, 패럴랙스, 스크롤 진행선.
 *
 * - `[data-spotlight]`: 포인터 위치를 --mx/--my 로 넘겨 카드 안에 은은한 빛을 만든다.
 * - `[data-tilt]`: 최대 2.4도까지만 기울여 과하지 않게. 떠나면 원위치.
 * - `[data-magnetic]`: 포인터 방향으로 최대 4px 만 따라오는 버튼.
 * - `[data-parallax]`: 스크롤에 따라 세로로 조금만 움직이는 층(값은 px).
 * - `[data-progress]`: 문서 스크롤 비율을 --progress 로 넘겨 1px 진행선을 채운다.
 * - hover 가능한 정밀 포인터에서만, `prefers-reduced-motion` 에서는 아예 실행하지 않는다.
 * - 포인터 이동은 rAF 로 한 프레임에 한 번만, 스크롤도 rAF 로 묶는다(60fps 유지).
 */
import { prefersReducedMotion } from './env.js';

const reduce = prefersReducedMotion();
const fine = window.matchMedia('(hover: hover) and (pointer: fine)');

if (!reduce && fine.matches) {
  const spots = Array.from(document.querySelectorAll<HTMLElement>('[data-spotlight]'));
  for (const el of spots) {
    let frame = 0;
    el.addEventListener(
      'pointermove',
      (event) => {
        if (frame) return;
        const { clientX, clientY } = event;
        frame = window.requestAnimationFrame(() => {
          frame = 0;
          const rect = el.getBoundingClientRect();
          el.style.setProperty('--mx', `${Math.round(clientX - rect.left)}px`);
          el.style.setProperty('--my', `${Math.round(clientY - rect.top)}px`);
        });
      },
      { passive: true },
    );
  }

  const tilts = Array.from(document.querySelectorAll<HTMLElement>('[data-tilt]'));
  for (const el of tilts) {
    const max = Number(el.dataset.tilt) || 2.2;
    let frame = 0;
    let lastX = 0;
    let lastY = 0;

    const apply = () => {
      frame = 0;
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const px = (lastX - rect.left) / rect.width - 0.5;
      const py = (lastY - rect.top) / rect.height - 0.5;
      el.style.transform = `perspective(1500px) rotateX(${(-py * max).toFixed(2)}deg) rotateY(${(px * max).toFixed(2)}deg)`;
    };

    el.addEventListener(
      'pointermove',
      (event) => {
        lastX = event.clientX;
        lastY = event.clientY;
        if (frame) return;
        frame = window.requestAnimationFrame(apply);
      },
      { passive: true },
    );

    const reset = () => {
      if (frame) {
        window.cancelAnimationFrame(frame);
        frame = 0;
      }
      el.style.transform = '';
    };

    el.addEventListener('pointerleave', reset);
    el.addEventListener('blur', reset);
  }

  /* 자석 버튼 — 누르기 직전의 아주 작은 반응. */
  for (const el of Array.from(document.querySelectorAll<HTMLElement>('[data-magnetic]'))) {
    const pull = Number(el.dataset.magnetic) || 4;
    let frame = 0;
    el.addEventListener(
      'pointermove',
      (event) => {
        if (frame) return;
        frame = window.requestAnimationFrame(() => {
          frame = 0;
          const rect = el.getBoundingClientRect();
          const dx = (event.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
          const dy = (event.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
          el.style.transform = `translate3d(${(dx * pull).toFixed(2)}px, ${(dy * pull).toFixed(2)}px, 0)`;
        });
      },
      { passive: true },
    );
    const reset = () => {
      if (frame) {
        window.cancelAnimationFrame(frame);
        frame = 0;
      }
      el.style.transform = '';
    };
    el.addEventListener('pointerleave', reset);
    el.addEventListener('blur', reset);
  }
}

/* 스크롤 — 진행선과 패럴랙스. 감속 모션에서는 둘 다 끈다. */
const progress = document.querySelector<HTMLElement>('[data-progress]');
const layers = Array.from(document.querySelectorAll<HTMLElement>('[data-parallax]'));

if ((progress || layers.length) && !reduce) {
  let queued = false;

  const paint = () => {
    queued = false;
    if (progress) {
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      progress.style.setProperty('--progress', ratio.toFixed(4));
    }
    if (!layers.length) return;
    const viewport = window.innerHeight;
    for (const layer of layers) {
      const rect = layer.getBoundingClientRect();
      if (rect.bottom < -200 || rect.top > viewport + 200) continue;
      const amount = Number(layer.dataset.parallax) || 18;
      const centre = rect.top + rect.height / 2 - viewport / 2;
      const offset = (-centre / viewport) * amount;
      layer.style.transform = `translate3d(0, ${offset.toFixed(2)}px, 0)`;
    }
  };

  const schedule = () => {
    if (queued) return;
    queued = true;
    window.requestAnimationFrame(paint);
  };

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  schedule();
}
