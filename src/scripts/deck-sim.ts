/**
 * 라이브 조작대 미니 시뮬레이터 — 홈페이지에서 실제로 눌러 보는 덱.
 *
 * 원칙
 * - 모든 상태 변화는 실제 DOM(aria-pressed·텍스트·transform scaleX)으로만 그린다.
 * - 리플·눌림은 transform/opacity 만 쓴다(GPU). 레이아웃을 다시 계산하지 않는다.
 * - 소리는 기본 꺼짐. 사용자가 「소리 켜기」를 누른 그 순간에만 AudioContext 를 만든다
 *   (브라우저 자동재생 정책). 음은 코드로 합성하므로 오디오 파일을 받지 않는다.
 * - 계기판 숫자는 화면이 보이고 탭이 앞에 있을 때만 갱신한다(배터리·CPU 절약).
 * - prefers-reduced-motion 이면 리플을 만들지 않고 값만 바꾼다.
 */

interface SimStrings {
  status: string;
  /** {v} 자리에 볼륨 숫자가 들어간다 — 함수는 JSON 으로 넘길 수 없어 템플릿으로 둔다. */
  volume: string;
  muted: string;
  unmuted: string;
  scene: string;
  launch: string;
  launched: string;
  pad: string;
  soundOn: string;
  soundOff: string;
  soundLabelOn: string;
  soundLabelOff: string;
  launching: string;
  running: string;
  idle: string;
}

/** `{key}` 자리표시자를 값으로 바꾼다. */
function fmt(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(vars[key] ?? ''));
}

const root = document.querySelector<HTMLElement>('[data-sim]');

if (root) {
  const host: HTMLElement = root;
  const raw = host.dataset.simStrings ?? '{}';
  const t = JSON.parse(raw) as SimStrings;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ── 상태 ── */
  let volume = 46;
  let muted = false;
  let soundOn = false;

  const el = {
    volValue: host.querySelector<HTMLElement>('[data-vol-value]'),
    volSegs: Array.from(host.querySelectorAll<HTMLElement>('[data-vol-seg]')),
    volMute: host.querySelector<HTMLButtonElement>('[data-vol-mute]'),
    volDown: host.querySelector<HTMLButtonElement>('[data-vol-down]'),
    volUp: host.querySelector<HTMLButtonElement>('[data-vol-up]'),
    obsValue: host.querySelector<HTMLElement>('[data-obs-value]'),
    scenes: Array.from(host.querySelectorAll<HTMLButtonElement>('[data-obs-scene]')),
    apps: Array.from(host.querySelectorAll<HTMLButtonElement>('[data-app]')),
    pads: Array.from(host.querySelectorAll<HTMLButtonElement>('[data-pad]')),
    gauges: Array.from(host.querySelectorAll<HTMLElement>('[data-gauge]')),
    status: host.querySelector<HTMLElement>('[data-sim-status]'),
    sound: host.querySelector<HTMLButtonElement>('[data-sim-sound]'),
    soundLabel: host.querySelector<HTMLElement>('[data-sim-sound-label]'),
  };

  const say = (message: string) => {
    if (el.status) el.status.textContent = message;
  };

  /* ── 리플 (GPU: transform·opacity 만) ── */
  function ripple(button: HTMLElement, x?: number, y?: number) {
    if (reduce.matches) return;
    const rect = button.getBoundingClientRect();
    const size = Math.round(Math.max(rect.width, rect.height) * 2.1);
    const cx = (x ?? rect.left + rect.width / 2) - rect.left;
    const cy = (y ?? rect.top + rect.height / 2) - rect.top;
    const span = document.createElement('span');
    span.className = 'sim__ripple';
    span.setAttribute('aria-hidden', 'true');
    span.style.width = `${size}px`;
    span.style.height = `${size}px`;
    span.style.setProperty('--rx', `${Math.round(cx - size / 2)}px`);
    span.style.setProperty('--ry', `${Math.round(cy - size / 2)}px`);
    button.append(span);
    const remove = () => span.remove();
    span.addEventListener('animationend', remove, { once: true });
    window.setTimeout(remove, 900);
  }

  /* ── 합성 사운드 ── */
  let ctx: AudioContext | null = null;

  function audio(): AudioContext | null {
    try {
      if (!ctx) {
        const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Ctor) return null;
        ctx = new Ctor();
      }
      if (ctx.state === 'suspended') void ctx.resume();
      return ctx;
    } catch {
      return null;
    }
  }

  function tone(freq: number, options: { type?: OscillatorType; dur?: number; gain?: number; slide?: number } = {}) {
    const { type = 'sine', dur = 0.16, gain = 0.08, slide } = options;
    const c = audio();
    if (!c || !soundOn) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const amp = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq * slide), now + dur);
    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.exponentialRampToValueAtTime(gain, now + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(amp).connect(c.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  const clickSound = () => tone(1180, { type: 'triangle', dur: 0.045, gain: 0.045, slide: 0.55 });

  /* ── 볼륨 ── */
  function paintVolume() {
    const shown = muted ? 0 : volume;
    if (el.volValue) el.volValue.textContent = muted ? t.muted : `${volume}%`;
    const lit = Math.round((shown / 100) * el.volSegs.length);
    el.volSegs.forEach((seg, index) => seg.classList.toggle('is-on', index < lit));
    if (el.volMute) {
      el.volMute.setAttribute('aria-pressed', String(muted));
      el.volMute.classList.toggle('is-active', muted);
    }
    host.style.setProperty('--sim-level', String(shown / 100));
  }

  function setVolume(next: number, announce = true) {
    volume = Math.max(0, Math.min(100, Math.round(next)));
    if (volume > 0 && muted) muted = false;
    paintVolume();
    if (announce) say(fmt(t.volume, { v: volume }));
    clickSound();
  }

  el.volUp?.addEventListener('click', () => setVolume(volume + 8));
  el.volDown?.addEventListener('click', () => setVolume(volume - 8));
  el.volMute?.addEventListener('click', () => {
    muted = !muted;
    paintVolume();
    say(muted ? t.muted : t.unmuted);
    clickSound();
  });

  /* ── OBS 장면 ── */
  function selectScene(index: number) {
    el.scenes.forEach((scene, i) => scene.setAttribute('aria-pressed', String(i === index)));
    const label = el.scenes[index]?.dataset.obsLabel ?? '';
    if (el.obsValue) el.obsValue.textContent = label;
    say(fmt(t.scene, { name: label }));
    tone(520 + index * 120, { type: 'square', dur: 0.08, gain: 0.04, slide: 1.6 });
  }

  el.scenes.forEach((scene, index) => scene.addEventListener('click', () => selectScene(index)));

  /* ── 앱 실행 ── */
  el.apps.forEach((app) => {
    const state = app.querySelector<HTMLElement>('[data-app-state]');
    const name = app.dataset.appName ?? '';
    app.addEventListener('click', () => {
      if (app.dataset.busy === '1') return;
      app.dataset.busy = '1';
      app.classList.add('is-running');
      if (state) state.textContent = t.launching;
      say(fmt(t.launch, { name }));
      tone(420, { type: 'sawtooth', dur: 0.22, gain: 0.035, slide: 2.6 });

      window.setTimeout(() => {
        app.classList.remove('is-running');
        app.classList.add('is-done');
        if (state) state.textContent = t.running;
        say(fmt(t.launched, { name }));
        tone(880, { type: 'sine', dur: 0.1, gain: 0.05 });
      }, 820);

      window.setTimeout(() => {
        app.classList.remove('is-done');
        if (state) state.textContent = t.idle;
        delete app.dataset.busy;
      }, 3000);
    });
  });

  /* ── 사운드보드 ── */
  const padNotes = [392, 523.25, 659.25, 783.99];
  el.pads.forEach((pad, index) => {
    pad.addEventListener('click', () => {
      pad.classList.remove('is-hit');
      // 같은 리듬으로 두 번 눌러도 애니메이션이 다시 시작되도록 한 프레임 비운다.
      void pad.offsetWidth;
      pad.classList.add('is-hit');
      window.setTimeout(() => pad.classList.remove('is-hit'), 380);
      const label = pad.dataset.padLabel ?? '';
      say(fmt(t.pad, { name: label }));
      if (soundOn) {
        tone(padNotes[index] ?? 440, { type: 'sine', dur: 0.26, gain: 0.075 });
        tone((padNotes[index] ?? 440) * 2, { type: 'triangle', dur: 0.12, gain: 0.025 });
      } else {
        clickSound();
      }
    });
  });

  /* ── 계기판 ── */
  const gauges = new Map<string, number>([
    ['cpu', 34],
    ['gpu', 51],
    ['mem', 62],
    ['temp', 58],
  ]);

  el.gauges.forEach((bar) => {
    const key = bar.dataset.gauge ?? '';
    bar.style.transform = `scaleX(${(gauges.get(key) ?? 0) / 100})`;
  });

  function paintGauges() {
    for (const bar of el.gauges) {
      const key = bar.dataset.gauge ?? '';
      const value = gauges.get(key) ?? 0;
      bar.style.transform = `scaleX(${(value / 100).toFixed(3)})`;
      const out = host.querySelector<HTMLElement>(`[data-gauge-val="${key}"]`);
      if (out) out.textContent = key === 'temp' ? `${Math.round(value)}°C` : `${Math.round(value)}%`;
    }
  }

  const gaugeLabels = Array.from(host.querySelectorAll<HTMLElement>('[data-gauge-val]'));
  gaugeLabels.forEach((node) => {
    const key = node.dataset.gaugeVal ?? '';
    const value = gauges.get(key) ?? 0;
    node.textContent = key === 'temp' ? `${value}°C` : `${value}%`;
  });

  let gaugeTimer = 0;
  let visible = true;

  function tickGauges() {
    if (!visible || document.hidden) return;
    for (const [key, value] of gauges) {
      const drift = (Math.random() - 0.45) * (key === 'temp' ? 3 : 7);
      gauges.set(key, Math.max(6, Math.min(96, value + drift)));
    }
    paintGauges();
  }

  if (!reduce.matches) {
    gaugeTimer = window.setInterval(tickGauges, 1500);
  }

  /* ── 소리 토글 (기본 꺼짐, 누른 순간에만 AudioContext) ── */
  function paintSound() {
    if (!el.sound) return;
    el.sound.setAttribute('aria-pressed', String(soundOn));
    el.sound.classList.toggle('is-on', soundOn);
    if (el.soundLabel) el.soundLabel.textContent = soundOn ? t.soundLabelOff : t.soundLabelOn;
    el.sound.setAttribute('aria-label', soundOn ? t.soundOff : t.soundOn);
    say(soundOn ? t.soundOn : t.soundOff);
  }

  el.sound?.addEventListener('click', () => {
    soundOn = !soundOn;
    paintSound();
    if (soundOn) {
      audio();
      tone(660, { type: 'sine', dur: 0.12, gain: 0.05 });
      window.setTimeout(() => tone(990, { type: 'sine', dur: 0.14, gain: 0.045 }), 110);
    }
  });

  el.sound?.setAttribute('aria-pressed', 'false');

  /* ── 리플 부착 — 포인터·키보드 모두 ── */
  host.querySelectorAll<HTMLElement>('.sim__btn, .sim__pad').forEach((button) => {
    button.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      ripple(button, event.clientX, event.clientY);
    });
    button.addEventListener('click', (event) => {
      // 키보드 활성화(detail === 0)면 가운데에서 리플.
      if (event.detail === 0) ripple(button);
    });
  });

  /* ── 화면 밖·탭 숨김에서 계기판 멈춤 ── */
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 },
    );
    observer.observe(host);
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) tickGauges();
  });

  window.addEventListener(
    'pagehide',
    () => {
      window.clearInterval(gaugeTimer);
      void ctx?.close();
      ctx = null;
    },
    { once: true },
  );

  paintVolume();
  paintGauges();
}

export {};
