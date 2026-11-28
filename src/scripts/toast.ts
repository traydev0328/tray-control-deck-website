/**
 * 토스트 + 클립보드 복사 — 테마 스토어와 다운로드 페이지가 함께 쓴다.
 *
 * · 토스트는 Base.astro 가 문서에 하나만 두고, role="status" aria-live="polite" 로
 *   스크린 리더에도 한 번만 읽힌다.
 * · 클립보드는 보안 컨텍스트(https·localhost)에서만 열린다. 실패하면 execCommand 로
 *   한 번 더 시도하고, 그래도 안 되면 호출한 쪽이 실패 토스트를 띄운다.
 */

let hideTimer = 0;

function ensureToast(): HTMLElement {
  let el = document.querySelector<HTMLElement>('[data-toast]');
  if (!el) {
    el = document.createElement('div');
    el.className = 'toast';
    el.setAttribute('data-toast', '');
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    el.hidden = true;
    document.body.append(el);
  }
  return el;
}

export function toast(message: string, duration = 2200): void {
  const el = ensureToast();
  el.textContent = message;
  el.hidden = false;
  // 두 프레임 뒤에 붙여야 hidden → visible 전환이 애니메이션으로 잡힌다.
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('is-on')));
  window.clearTimeout(hideTimer);
  hideTimer = window.setTimeout(() => {
    el.classList.remove('is-on');
    window.setTimeout(() => {
      if (!el.classList.contains('is-on')) el.hidden = true;
    }, 260);
  }, duration);
}

export async function copyText(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to the legacy path
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '-1000px';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  } catch {
    return false;
  }
}
