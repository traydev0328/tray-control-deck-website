/**
 * 마이크로 인터랙션 — 스포트라이트(포인터 추적)와 3D 틸트.
 *
 * - `[data-spotlight]`: 포인터 위치를 --mx/--my 로 넘겨 카드 안에 은은한 빛을 만든다.
 * - `[data-tilt]`: 최대 2.4도까지만 기울여 과하지 않게. 떠나면 원위치.
 * - hover 가능한 정밀 포인터에서만, `prefers-reduced-motion` 에서는 아예 실행하지 않는다.
 * - pointermove 는 rAF 로 한 프레임에 한 번만 계산한다(60fps 유지).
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
}
