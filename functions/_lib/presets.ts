/**
 * 커뮤니티 덱 프리셋 스토어 — `/api/presets` (Cloudflare Pages Functions, 무료 플랜).
 *
 * 저장소는 테마 스토어와 같은 무료 KV 하나(`THEMES_KV`)를 키 접두사로 나눠 쓴다.
 *   theme:<themeId>   → 테마 스토어(기존)
 *   preset:<presetId> → 이 파일이 쓰는 덱 프리셋
 * 유료 R2/D1 은 쓰지 않는다.
 *
 * 프리셋(`.traypreset` / JSON) 형식 — v1.6.1 본체의 Profile(`protocol`)과 같은 타일·액션 구조다.
 *   {
 *     "format": "traypreset", "formatVersion": 1,
 *     "presetId": "game-night", "category": "game",
 *     "name": { "ko": "...", "en": "..." }, "description": { "ko": "...", "en": "..." },
 *     "author": "TRAY", "license": "MIT", "tags": ["게임"], "requires": ["obs-websocket"],
 *     "actions": [{ "actionId", "type", "name", "args", "riskClass", "confirm", "countdownSec", "enabled" }],
 *     "pages": [{ "pageId", "name", "order", "grid": { "columns", "rows" }, "themeId", "tiles": [...] }]
 *   }
 *
 * 액션 타입은 본체 `ActionDispatcher` 가 아는 것만 받는다(오타·알 수 없는 명령을 저장하지 않는다).
 * 업로드 파일에는 미디어 자산이 없으므로 assetHash/assetHashes 참조는 지우고 그 사실을 경고로 돌려준다.
 */

import { scrub, zipStore, type Issue, type KVNamespaceLike } from './themes';

export const KV_PREFIX = 'preset:';
export const MAX_JSON_BYTES = 128 * 1024;
export const MAX_PRESETS = 120;

export type PresetCategory = 'game' | 'obs' | 'coding' | 'productivity';
export const CATEGORIES: PresetCategory[] = ['game', 'obs', 'coding', 'productivity'];

export const CATEGORY_LABELS: Record<PresetCategory, { ko: string; en: string }> = {
  game: { ko: '게임', en: 'Gaming' },
  obs: { ko: '방송 · OBS', en: 'Streaming · OBS' },
  coding: { ko: '코딩', en: 'Coding' },
  productivity: { ko: '생산성', en: 'Productivity' },
};

/** 본체 타일 종류(`TileKinds`)와 같다. */
export const TILE_KINDS = [
  'action',
  'sensor',
  'slider',
  'dial',
  'joystick',
  'touchpad',
  'video',
  'image',
  'clock',
  'nowPlaying',
  'visualizer',
  'label',
  'timer',
  'note',
  'weather',
  'calendar',
  'slideshow',
] as const;

/** 본체 `ActionDispatcher` 가 처리하는 액션 타입 — 이 목록 밖의 타입은 저장하지 않는다. */
export const ACTION_TYPES = [
  'app.close',
  'app.focus',
  'app.launch',
  'audio.app.mute',
  'audio.app.set',
  'audio.device.select',
  'audio.master.mute',
  'audio.master.set',
  'audio.master.step',
  'audio.mic.mute',
  'automation.pause',
  'deck.ambient',
  'deck.page',
  'deck.profile',
  'discord.deafen',
  'discord.mute',
  'discord.voice.deafen',
  'discord.voice.mute',
  'display.brightness',
  'display.off',
  'file.open',
  'folder.open',
  'keyboard.hotkey',
  'keyboard.text',
  'macro.cancel',
  'macro.run',
  'media.next',
  'media.open',
  'media.pause',
  'media.play',
  'media.playlist',
  'media.previous',
  'media.rate',
  'media.seek',
  'media.stop',
  'media.toggle',
  'mouse.click',
  'mouse.move',
  'mouse.scroll',
  'net.http',
  'net.osc',
  'net.udp',
  'net.ws',
  'obs.mute',
  'obs.record',
  'obs.scene',
  'obs.scene.step',
  'obs.stream',
  'pc.abort',
  'pc.hibernate',
  'pc.lock',
  'pc.restart',
  'pc.schedule',
  'pc.shutdown',
  'pc.sleep',
  'pc.wake',
  'process.terminate',
  'script.run',
  'smarthome.ha',
  'system.screenshot',
] as const;

const ACTION_SET = new Set<string>(ACTION_TYPES);
const TILE_SET = new Set<string>(TILE_KINDS);
const PRESET_ID = /^[A-Za-z0-9._-]{1,64}$/;
const HEX = /^#([0-9A-Fa-f]{6}|[0-9A-Fa-f]{8})$/;

/* ─────────────────────────────── 형식 ─────────────────────────────── */

export interface PresetAction {
  actionId: string;
  type: string;
  name: string;
  args: Record<string, unknown>;
  riskClass: 'low' | 'medium' | 'high';
  confirm: boolean;
  countdownSec: number;
  enabled: boolean;
}

export interface PresetPage {
  pageId: string;
  name: string;
  order: number;
  grid: { columns: number; rows: number };
  themeId?: string;
  tiles: Record<string, unknown>[];
}

export interface PresetDef {
  format: 'traypreset';
  formatVersion: 1;
  presetId: string;
  category: PresetCategory;
  name: { ko: string; en: string };
  description: { ko: string; en: string };
  author: string;
  license: string;
  tags: string[];
  /** 이 프리셋이 동작하려면 필요한 것 — 예: 'obs-websocket', 'pin'. */
  requires?: string[];
  pages: PresetPage[];
  actions: PresetAction[];
  createdAt?: string;
}

export interface StoredPreset {
  preset: PresetDef;
  meta: { source: 'community'; createdAt: string; bytes: number };
}

export interface PresetSummary {
  presetId: string;
  category: PresetCategory;
  name: { ko: string; en: string };
  description: { ko: string; en: string };
  author: string;
  tags: string[];
  requires: string[];
  pageCount: number;
  tileCount: number;
  source: 'builtin' | 'community';
  createdAt: string;
  bytes: number;
  downloadUrl: string;
  jsonUrl: string;
}

/* ─────────────────────────────── 내장 카탈로그 ─────────────────────────────── */

const action = (
  actionId: string,
  type: string,
  name: string,
  args: Record<string, unknown> = {},
  riskClass: 'low' | 'medium' | 'high' = 'low',
  confirm = false,
  countdownSec = 0,
  enabled = true,
): PresetAction => ({ actionId, type, name, args, riskClass, confirm, countdownSec, enabled });

const tile = (
  tileId: string,
  row: number,
  col: number,
  label: string,
  icon: string,
  tap: string | null,
  extra: Record<string, unknown> = {},
): Record<string, unknown> => ({
  tileId,
  kind: 'action',
  row,
  col,
  rowSpan: 1,
  colSpan: 1,
  label,
  iconRef: `builtin:${icon}`,
  style: { imageMode: 'icon', imageOpacity: 1, fontScale: 1, animation: 'default', showLabel: true, ...(extra.style as object) },
  bindings: tap ? { tap: { actionId: tap } } : {},
  debounceMs: 250,
  ...extra,
});

const GAME_NIGHT: PresetDef = {
  format: 'traypreset',
  formatVersion: 1,
  presetId: 'game-night',
  category: 'game',
  name: { ko: '게임 나이트', en: 'Game night' },
  description: {
    ko: '한 손으로 게임 중에 쓰는 5×3 조작대 — Game Bar, 화면 캡처, 녹화, 마이크, 볼륨 다이얼, 재생 제어, PC 잠금.',
    en: 'A 5×3 deck for playing: Game Bar, screenshot, recording, mic, volume dial, playback and a PC lock.',
  },
  author: 'TRAY',
  license: 'MIT',
  tags: ['게임', '캡처', '음량', 'OBS'],
  requires: [],
  actions: [
    action('game-night-bar', 'keyboard.hotkey', 'Game Bar', { keys: ['WIN', 'G'] }),
    action('game-night-shot', 'system.screenshot', '화면 캡처', { folder: '' }),
    action('game-night-record', 'obs.record', '녹화 시작/정지', { mode: 'toggle' }),
    action('game-night-mic', 'audio.mic.mute', '마이크 음소거', { mode: 'toggle' }),
    action('game-night-mute', 'audio.master.mute', '음소거', { mode: 'toggle' }),
    action('game-night-play', 'media.toggle', '재생/정지'),
    action('game-night-next', 'media.next', '다음 곡'),
    action('game-night-prev', 'media.previous', '이전 곡'),
    action('game-night-lock', 'pc.lock', 'PC 잠금', {}, 'medium', true),
    action('game-night-home', 'deck.page', '홈', { pageId: 'main' }),
  ],
  pages: [
    {
      pageId: 'game',
      name: 'GAME',
      order: 0,
      grid: { columns: 5, rows: 3 },
      themeId: 'midnight-glass',
      tiles: [
        tile('gn-bar', 0, 0, 'Game Bar', 'gamepad', 'game-night-bar', { style: { accent: '#6B7CFF' } }),
        tile('gn-shot', 0, 1, '캡처', 'camera', 'game-night-shot', { style: { accent: '#3CCB7F' } }),
        tile('gn-rec', 0, 2, '녹화', 'record', 'game-night-record', { style: { accent: '#FF4D5E' } }),
        tile('gn-mic', 0, 3, '마이크', 'mic', 'game-night-mic', { style: { accent: '#E0A83C' } }),
        tile('gn-mute', 0, 4, '음소거', 'mute', 'game-night-mute', { style: { accent: '#8A95AD' } }),
        {
          tileId: 'gn-vol',
          kind: 'slider',
          row: 1,
          col: 0,
          rowSpan: 2,
          colSpan: 1,
          label: '볼륨',
          iconRef: 'builtin:volume',
          stateKey: 'audio.master.volume',
          control: { target: 'audio.master', min: 0, max: 100, step: 1, vertical: true, sensitivity: 1 },
          bindings: {},
        },
        tile('gn-play', 1, 1, '재생', 'play', 'game-night-play', { style: { accent: '#4878E0' } }),
        tile('gn-next', 1, 2, '다음', 'next', 'game-night-next', { style: { accent: '#4878E0' } }),
        tile('gn-prev', 1, 3, '이전', 'prev', 'game-night-prev', { style: { accent: '#4878E0' } }),
        tile('gn-lock', 1, 4, '잠금', 'lock', 'game-night-lock', { style: { accent: '#8A95AD' } }),
        {
          tileId: 'gn-now',
          kind: 'nowPlaying',
          row: 2,
          col: 1,
          rowSpan: 1,
          colSpan: 3,
          label: '지금 재생',
          iconRef: 'builtin:music',
          bindings: {},
        },
        tile('gn-home', 2, 4, '홈', 'home', 'game-night-home', { style: { accent: '#8A95AD' } }),
      ],
    },
  ],
};

const OBS_STREAM_ROOM: PresetDef = {
  format: 'traypreset',
  formatVersion: 1,
  presetId: 'obs-stream-room',
  category: 'obs',
  name: { ko: 'OBS 방송실', en: 'OBS stream room' },
  description: {
    ko: '장면 전환·녹화·방송·마이크를 한 화면에. CPU/GPU 온도 게이지를 함께 두어 방송 중 과열을 바로 봅니다.',
    en: 'Scenes, recording, streaming and mic on one screen, with CPU/GPU temperature gauges for long streams.',
  },
  author: 'TRAY',
  license: 'MIT',
  tags: ['OBS', '방송', '장면', '온도'],
  requires: ['obs-websocket', 'scene-names'],
  actions: [
    action('obs-room-scene-game', 'obs.scene', '장면: 게임', { scene: '게임' }),
    action('obs-room-scene-talk', 'obs.scene', '장면: 토크', { scene: '토크' }),
    action('obs-room-scene-brb', 'obs.scene', '장면: BRB', { scene: 'BRB' }),
    action('obs-room-step', 'obs.scene.step', '다음 장면', { direction: 'next' }),
    action('obs-room-record', 'obs.record', '녹화 시작/정지', { mode: 'toggle' }),
    action('obs-room-stream', 'obs.stream', '방송 시작/정지', { mode: 'toggle' }, 'medium', true),
    action('obs-room-mic', 'audio.mic.mute', '마이크 음소거', { mode: 'toggle' }),
    action('obs-room-obsmic', 'obs.mute', 'OBS 마이크 음소거', { input: 'Mic/Aux', mode: 'toggle' }),
    action('obs-room-shot', 'system.screenshot', '화면 캡처', { folder: '' }),
    action('obs-room-home', 'deck.page', '홈', { pageId: 'main' }),
  ],
  pages: [
    {
      pageId: 'stream',
      name: 'STREAM',
      order: 0,
      grid: { columns: 5, rows: 3 },
      themeId: 'neon-city',
      tiles: [
        tile('os-game', 0, 0, '게임', 'gamepad', 'obs-room-scene-game', { style: { accent: '#B26BFF' } }),
        tile('os-talk', 0, 1, '토크', 'mic', 'obs-room-scene-talk', { style: { accent: '#67E8F9' } }),
        tile('os-brb', 0, 2, 'BRB', 'clock', 'obs-room-scene-brb', { style: { accent: '#E0A83C' } }),
        tile('os-next', 0, 3, '다음 장면', 'refresh', 'obs-room-step', { style: { accent: '#8A95AD' } }),
        tile('os-shot', 0, 4, '캡처', 'camera', 'obs-room-shot', { style: { accent: '#3CCB7F' } }),
        tile('os-rec', 1, 0, '녹화', 'record', 'obs-room-record', { style: { accent: '#FF4D5E' } }),
        tile('os-live', 1, 1, '방송', 'video', 'obs-room-stream', { style: { accent: '#FF4D5E' } }),
        tile('os-mic', 1, 2, '마이크', 'mic', 'obs-room-mic', { style: { accent: '#E0A83C' } }),
        tile('os-obsmic', 1, 3, 'OBS 마이크', 'mute', 'obs-room-obsmic', { style: { accent: '#8A95AD' } }),
        tile('os-home', 1, 4, '홈', 'home', 'obs-room-home', { style: { accent: '#8A95AD' } }),
        {
          tileId: 'os-cpu',
          kind: 'sensor',
          row: 2,
          col: 0,
          rowSpan: 1,
          colSpan: 2,
          label: 'CPU',
          iconRef: 'builtin:chip',
          sensor: { sensorIds: ['cpu.usage.total', 'cpu.temp.package'], display: 'gauge', min: 0, max: 100, warn: 85, decimals: 0, windowSec: 60 },
          bindings: {},
        },
        {
          tileId: 'os-gpu',
          kind: 'sensor',
          row: 2,
          col: 2,
          rowSpan: 1,
          colSpan: 2,
          label: 'GPU',
          iconRef: 'builtin:chip',
          sensor: { sensorIds: ['gpu.usage.total', 'gpu.nv.0.temp'], display: 'line', min: 0, max: 100, warn: 83, decimals: 0, windowSec: 60 },
          bindings: {},
        },
        {
          tileId: 'os-net',
          kind: 'sensor',
          row: 2,
          col: 4,
          rowSpan: 1,
          colSpan: 1,
          label: '네트워크',
          iconRef: 'builtin:activity',
          sensor: { sensorIds: ['net.rx', 'net.tx'], display: 'netdual', decimals: 0, windowSec: 30 },
          bindings: {},
        },
      ],
    },
  ],
};

const CODING_FOCUS: PresetDef = {
  format: 'traypreset',
  formatVersion: 1,
  presetId: 'coding-focus',
  category: 'coding',
  name: { ko: '코딩 집중', en: 'Coding focus' },
  description: {
    ko: 'VS Code·터미널·복사/붙여넣기와 포모도로 타이머. 빌드·테스트 타일은 실행 경로를 Studio에서 채운 뒤 켭니다.',
    en: 'VS Code, terminal, copy/paste and a pomodoro timer. The build/test tiles turn on once you set their command in Studio.',
  },
  author: 'TRAY',
  license: 'MIT',
  tags: ['코딩', 'VS Code', '포모도로', '터미널'],
  requires: ['build-command'],
  actions: [
    action('code-vscode', 'app.launch', 'VS Code', { path: 'code', shell: true }),
    action('code-terminal', 'app.launch', '터미널', { path: 'wt.exe', fallback: 'cmd.exe' }),
    action('code-copy', 'keyboard.hotkey', '복사', { keys: ['CTRL', 'C'] }),
    action('code-paste', 'keyboard.hotkey', '붙여넣기', { keys: ['CTRL', 'V'] }),
    action('code-build', 'script.run', '빌드 (설정 필요)', { exe: '', argv: [], workingDir: '', timeoutSec: 600 }, 'high', false, 0, false),
    action('code-test', 'script.run', '테스트 (설정 필요)', { exe: '', argv: [], workingDir: '', timeoutSec: 600 }, 'high', false, 0, false),
    action('code-folder', 'folder.open', '프로젝트 폴더 (설정 필요)', { path: '' }, 'low', false, 0, false),
    action('code-home', 'deck.page', '홈', { pageId: 'main' }),
  ],
  pages: [
    {
      pageId: 'code',
      name: 'CODE',
      order: 0,
      grid: { columns: 5, rows: 3 },
      themeId: 'midnight-glass',
      tiles: [
        tile('cd-vscode', 0, 0, 'VS Code', 'code', 'code-vscode', { style: { accent: '#4878E0' } }),
        tile('cd-term', 0, 1, '터미널', 'terminal', 'code-terminal', { style: { accent: '#6B7CFF' } }),
        tile('cd-folder', 0, 2, '프로젝트', 'folder', 'code-folder', { style: { accent: '#E0A83C' } }),
        tile('cd-copy', 0, 3, '복사', 'copy', 'code-copy', { style: { accent: '#8A95AD' } }),
        tile('cd-paste', 0, 4, '붙여넣기', 'paste', 'code-paste', { style: { accent: '#8A95AD' } }),
        tile('cd-build', 1, 0, '빌드', 'hammer', 'code-build', { style: { accent: '#3CCB7F' } }),
        tile('cd-test', 1, 1, '테스트', 'check', 'code-test', { style: { accent: '#3CCB7F' } }),
        {
          tileId: 'cd-pomo',
          kind: 'timer',
          row: 1,
          col: 2,
          rowSpan: 2,
          colSpan: 2,
          label: '포모도로',
          iconRef: 'builtin:clock',
          widget: { timerMode: 'pomodoro', workMin: 25, breakMin: 5, longBreakMin: 15, rounds: 4 },
          bindings: {},
        },
        tile('cd-home', 1, 4, '홈', 'home', 'code-home', { style: { accent: '#8A95AD' } }),
        {
          tileId: 'cd-vol',
          kind: 'slider',
          row: 2,
          col: 0,
          rowSpan: 1,
          colSpan: 2,
          label: '볼륨',
          iconRef: 'builtin:volume',
          stateKey: 'audio.master.volume',
          control: { target: 'audio.master', min: 0, max: 100, step: 1, sensitivity: 1 },
          bindings: {},
        },
        {
          tileId: 'cd-note',
          kind: 'note',
          row: 2,
          col: 4,
          rowSpan: 1,
          colSpan: 1,
          label: '할 일',
          iconRef: 'builtin:check',
          widget: { text: '1. 빌드 확인\n2. 테스트 통과\n3. 커밋', align: 'left' },
          bindings: {},
        },
      ],
    },
  ],
};

const PRODUCTIVITY_DESK: PresetDef = {
  format: 'traypreset',
  formatVersion: 1,
  presetId: 'productivity-desk',
  category: 'productivity',
  name: { ko: '생산성 데스크', en: 'Productivity desk' },
  description: {
    ko: '타이머·메모·날씨·달력·사진 슬라이드를 한 화면에. PC가 꺼져 있어도 위젯은 태블릿에서 계속 돕니다.',
    en: 'Timer, note, weather, calendar and a photo slideshow on one screen. The widgets keep working while the PC is off.',
  },
  author: 'TRAY',
  license: 'MIT',
  tags: ['생산성', '타이머', '메모', '날씨', '달력'],
  requires: [],
  actions: [action('prod-home', 'deck.page', '홈', { pageId: 'main' })],
  pages: [
    {
      pageId: 'desk',
      name: 'DESK',
      order: 0,
      grid: { columns: 5, rows: 3 },
      themeId: 'aurora',
      tiles: [
        {
          tileId: 'pd-timer',
          kind: 'timer',
          row: 0,
          col: 0,
          rowSpan: 2,
          colSpan: 2,
          label: '타이머',
          iconRef: 'builtin:clock',
          widget: { timerMode: 'countdown', durationSec: 1500 },
          bindings: {},
        },
        {
          tileId: 'pd-note',
          kind: 'note',
          row: 0,
          col: 2,
          rowSpan: 2,
          colSpan: 2,
          label: '메모',
          iconRef: 'builtin:check',
          widget: { text: '오늘 할 일', align: 'left' },
          bindings: {},
        },
        tile('pd-home', 0, 4, '홈', 'home', 'prod-home', { style: { accent: '#8A95AD' } }),
        {
          tileId: 'pd-weather',
          kind: 'weather',
          row: 1,
          col: 4,
          rowSpan: 2,
          colSpan: 1,
          label: '날씨',
          iconRef: 'builtin:sun',
          widget: { weatherStyle: 'compact' },
          bindings: {},
        },
        {
          tileId: 'pd-calendar',
          kind: 'calendar',
          row: 2,
          col: 0,
          rowSpan: 1,
          colSpan: 2,
          label: '달력',
          iconRef: 'builtin:clock',
          widget: { firstDay: 0 },
          bindings: {},
        },
        {
          tileId: 'pd-photos',
          kind: 'slideshow',
          row: 2,
          col: 2,
          rowSpan: 1,
          colSpan: 2,
          label: '사진',
          iconRef: 'builtin:camera',
          widget: { assetHashes: [], intervalSec: 8, fit: 'cover', transition: 'kenburns' },
          bindings: {},
        },
      ],
    },
  ],
};

const POWER_DESK: PresetDef = {
  format: 'traypreset',
  formatVersion: 1,
  presetId: 'power-desk',
  category: 'productivity',
  name: { ko: '전원 · 밝기', en: 'Power & display' },
  description: {
    ko: '잠금·절전·재부팅·종료·모니터 끄기·밝기를 한 판에. 위험한 동작은 확인과 10초 카운트다운을 거칩니다.',
    en: 'Lock, sleep, restart, shut down, monitor off and brightness on one pad. Risky actions keep their confirmation and ten-second countdown.',
  },
  author: 'TRAY',
  license: 'MIT',
  tags: ['전원', '밝기', '잠금', '모니터'],
  requires: ['pin'],
  actions: [
    action('pw-lock', 'pc.lock', 'PC 잠금', {}, 'medium', true),
    action('pw-sleep', 'pc.sleep', '절전', {}, 'high', true),
    action('pw-restart', 'pc.restart', '재부팅', { countdownSec: 10 }, 'high', true, 10),
    action('pw-shutdown', 'pc.shutdown', '종료', { countdownSec: 10 }, 'high', true, 10),
    action('pw-abort', 'pc.abort', '종료 취소'),
    action('pw-off', 'display.off', '모니터 끄기', {}, 'medium', true),
    action('pw-bright-up', 'display.brightness', '밝기 +', { monitor: 'all', delta: 10 }),
    action('pw-bright-down', 'display.brightness', '밝기 -', { monitor: 'all', delta: -10 }),
    action('pw-home', 'deck.page', '홈', { pageId: 'main' }),
  ],
  pages: [
    {
      pageId: 'power',
      name: 'POWER',
      order: 0,
      grid: { columns: 5, rows: 3 },
      themeId: 'midnight-glass',
      tiles: [
        tile('pw-lock-t', 0, 0, '잠금', 'lock', 'pw-lock', { style: { accent: '#8A95AD' } }),
        tile('pw-sleep-t', 0, 1, '절전', 'moon', 'pw-sleep', { style: { accent: '#4878E0' } }),
        tile('pw-restart-t', 0, 2, '재부팅', 'refresh', 'pw-restart', { style: { accent: '#E0A83C' } }),
        tile('pw-shutdown-t', 0, 3, '종료', 'power', 'pw-shutdown', { style: { accent: '#FF4D5E' } }),
        tile('pw-abort-t', 0, 4, '취소', 'x', 'pw-abort', { style: { accent: '#3CCB7F' } }),
        tile('pw-off-t', 1, 0, '모니터 끄기', 'monitor', 'pw-off', { style: { accent: '#8A95AD' } }),
        tile('pw-up-t', 1, 1, '밝기 +', 'sun', 'pw-bright-up', { style: { accent: '#E0A83C' } }),
        tile('pw-down-t', 1, 2, '밝기 -', 'sun-dim', 'pw-bright-down', { style: { accent: '#8A95AD' } }),
        tile('pw-home-t', 1, 3, '홈', 'home', 'pw-home', { style: { accent: '#8A95AD' } }),
        {
          tileId: 'pw-bright',
          kind: 'slider',
          row: 2,
          col: 0,
          rowSpan: 1,
          colSpan: 3,
          label: '화면 밝기',
          iconRef: 'builtin:sun',
          stateKey: 'display.brightness',
          control: { target: 'display.brightness', min: 0, max: 100, step: 5, sensitivity: 1 },
          bindings: {},
        },
        {
          tileId: 'pw-vol',
          kind: 'dial',
          row: 2,
          col: 3,
          rowSpan: 1,
          colSpan: 2,
          label: '볼륨 다이얼',
          iconRef: 'builtin:volume',
          stateKey: 'audio.master.volume',
          control: { target: 'audio.master', min: 0, max: 100, step: 1, sensitivity: 1.2 },
          bindings: {},
        },
      ],
    },
  ],
};

const BUILTINS: PresetDef[] = [GAME_NIGHT, OBS_STREAM_ROOM, CODING_FOCUS, PRODUCTIVITY_DESK, POWER_DESK];

export const PRESETS_GENERATED_AT = '2026-11-28';

/** 내장 프리셋(정적) — 서버 저장소가 비어 있어도 항상 이 카탈로그가 보인다. */
export function builtinPresets(): PresetDef[] {
  return BUILTINS.map((preset) => ({ ...preset, createdAt: PRESETS_GENERATED_AT }));
}

export function summarize(
  preset: PresetDef,
  source: 'builtin' | 'community',
  createdAt: string,
  origin: string,
  bytes = 0,
): PresetSummary {
  const id = preset.presetId;
  const tiles = preset.pages.reduce((total, page) => total + (Array.isArray(page.tiles) ? page.tiles.length : 0), 0);
  return {
    presetId: id,
    category: preset.category,
    name: preset.name,
    description: preset.description,
    author: preset.author || '—',
    tags: preset.tags ?? [],
    requires: preset.requires ?? [],
    pageCount: preset.pages.length,
    tileCount: tiles,
    source,
    createdAt,
    bytes,
    downloadUrl: `${origin}/api/presets/${encodeURIComponent(id)}/download`,
    jsonUrl: `${origin}/api/presets/${encodeURIComponent(id)}/download?format=json`,
  };
}

export function builtinSummaries(origin: string): PresetSummary[] {
  return builtinPresets().map((preset) => summarize(preset, 'builtin', PRESETS_GENERATED_AT, origin));
}

/* ─────────────────────────────── 검증 ─────────────────────────────── */

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function localized(value: unknown, max: number, fallback: string): { ko: string; en: string } {
  if (typeof value === 'string') {
    const trimmed = value.trim().slice(0, max) || fallback;
    return { ko: trimmed, en: trimmed };
  }
  if (isObject(value)) {
    const ko = typeof value.ko === 'string' ? value.ko.trim().slice(0, max) : '';
    const en = typeof value.en === 'string' ? value.en.trim().slice(0, max) : '';
    return { ko: ko || en || fallback, en: en || ko || fallback };
  }
  return { ko: fallback, en: fallback };
}

export interface ValidationResult {
  preset?: PresetDef;
  issues: Issue[];
  warnings: string[];
}

/**
 * 업로드된 프리셋을 검증한다. 알 수 없는 액션 타입·타일 종류·범위 밖 좌표는 거부하고,
 * 미디어 자산 참조는 지운 뒤 경고로 알린다. 알 수 없는 필드는 보존한다(본체가 확장해도 저장된다).
 */
export function validatePreset(input: unknown): ValidationResult {
  const issues: Issue[] = [];
  const warnings: string[] = [];

  if (!isObject(input)) return { issues: [{ path: '', message: 'preset must be a JSON object' }], warnings };
  const source = scrub(input) as Record<string, unknown>;
  if (!isObject(source)) return { issues: [{ path: '', message: 'preset must be a JSON object' }], warnings };

  const presetId = typeof source.presetId === 'string' ? source.presetId.trim() : '';
  if (!PRESET_ID.test(presetId)) {
    issues.push({ path: 'presetId', message: 'use 1–64 letters, digits, dot, dash or underscore (no spaces)' });
  }

  const category = typeof source.category === 'string' ? source.category : '';
  if (!CATEGORIES.includes(category as PresetCategory)) {
    issues.push({ path: 'category', message: `must be one of: ${CATEGORIES.join(', ')}` });
  }

  const name = localized(source.name, 60, presetId || 'preset');
  const description = localized(source.description, 400, '');

  const tags = Array.isArray(source.tags)
    ? source.tags.filter((tag): tag is string => typeof tag === 'string').map((tag) => tag.slice(0, 24)).slice(0, 20)
    : [];
  const requires = Array.isArray(source.requires)
    ? source.requires.filter((entry): entry is string => typeof entry === 'string').map((entry) => entry.slice(0, 40)).slice(0, 10)
    : [];

  /* 액션 */
  const rawActions = Array.isArray(source.actions) ? source.actions : [];
  if (rawActions.length > 80) issues.push({ path: 'actions', message: 'at most 80 actions' });
  const actions: PresetAction[] = [];
  const actionIds = new Set<string>();

  rawActions.slice(0, 80).forEach((entry, index) => {
    if (!isObject(entry)) {
      issues.push({ path: `actions[${index}]`, message: 'must be an object' });
      return;
    }
    const actionId = typeof entry.actionId === 'string' ? entry.actionId.trim() : '';
    if (!/^[A-Za-z0-9._-]{1,80}$/.test(actionId)) {
      issues.push({ path: `actions[${index}].actionId`, message: 'use 1–80 letters, digits, dot, dash or underscore' });
      return;
    }
    if (actionIds.has(actionId)) {
      issues.push({ path: `actions[${index}].actionId`, message: `duplicate actionId "${actionId}"` });
      return;
    }
    const type = typeof entry.type === 'string' ? entry.type : '';
    if (!ACTION_SET.has(type)) {
      issues.push({ path: `actions[${index}].type`, message: `unknown action type "${type}"` });
      return;
    }
    const riskClass: PresetAction['riskClass'] =
      entry.riskClass === 'high' || entry.riskClass === 'medium' ? entry.riskClass : 'low';
    const args = isObject(entry.args) ? (entry.args as Record<string, unknown>) : {};
    const countdownSec = Number(entry.countdownSec);
    actionIds.add(actionId);
    actions.push({
      actionId,
      type,
      name: typeof entry.name === 'string' ? entry.name.slice(0, 60) : actionId,
      args,
      riskClass,
      confirm: entry.confirm === true,
      countdownSec: Number.isFinite(countdownSec) ? Math.max(0, Math.min(120, Math.round(countdownSec))) : 0,
      enabled: entry.enabled !== false,
    });
  });

  /* 페이지·타일 */
  const rawPages = Array.isArray(source.pages) ? source.pages : [];
  if (rawPages.length === 0) issues.push({ path: 'pages', message: 'at least one page is required' });
  if (rawPages.length > 12) issues.push({ path: 'pages', message: 'at most 12 pages' });

  const pages: PresetPage[] = [];
  let tileTotal = 0;

  rawPages.slice(0, 12).forEach((entry, index) => {
    if (!isObject(entry)) {
      issues.push({ path: `pages[${index}]`, message: 'must be an object' });
      return;
    }
    const pageId = typeof entry.pageId === 'string' && /^[A-Za-z0-9._-]{1,32}$/.test(entry.pageId) ? entry.pageId : '';
    if (!pageId) issues.push({ path: `pages[${index}].pageId`, message: 'use 1–32 letters, digits, dot, dash or underscore' });

    const grid = isObject(entry.grid) ? entry.grid : {};
    const columns = Number(grid.columns);
    const rows = Number(grid.rows);
    const cols = Number.isInteger(columns) && columns >= 1 && columns <= 8 ? columns : 5;
    const rowCount = Number.isInteger(rows) && rows >= 1 && rows <= 8 ? rows : 3;

    const rawTiles = Array.isArray(entry.tiles) ? entry.tiles : [];
    const tiles: Record<string, unknown>[] = [];

    rawTiles.slice(0, 80).forEach((candidate, tileIndex) => {
      if (!isObject(candidate)) {
        issues.push({ path: `pages[${index}].tiles[${tileIndex}]`, message: 'must be an object' });
        return;
      }
      tileTotal += 1;
      const kind = typeof candidate.kind === 'string' ? candidate.kind : 'action';
      if (!TILE_SET.has(kind)) {
        issues.push({ path: `pages[${index}].tiles[${tileIndex}].kind`, message: `unknown tile kind "${kind}"` });
        return;
      }
      const row = Number(candidate.row);
      const col = Number(candidate.col);
      if (!Number.isInteger(row) || row < 0 || row >= rowCount || !Number.isInteger(col) || col < 0 || col >= cols) {
        issues.push({
          path: `pages[${index}].tiles[${tileIndex}]`,
          message: `row/col must fit the ${cols}×${rowCount} grid`,
        });
        return;
      }
      const bindings = isObject(candidate.bindings) ? (candidate.bindings as Record<string, unknown>) : {};
      for (const [gesture, binding] of Object.entries(bindings)) {
        if (!isObject(binding)) continue;
        const actionId = typeof binding.actionId === 'string' ? binding.actionId : '';
        if (actionId && !actionIds.has(actionId)) {
          issues.push({
            path: `pages[${index}].tiles[${tileIndex}].bindings.${gesture}`,
            message: `actionId "${actionId}" is not in actions[]`,
          });
        }
        if (isObject(binding.action)) {
          const type = typeof (binding.action as Record<string, unknown>).type === 'string' ? String((binding.action as Record<string, unknown>).type) : '';
          if (type && !ACTION_SET.has(type)) {
            issues.push({
              path: `pages[${index}].tiles[${tileIndex}].bindings.${gesture}.action.type`,
              message: `unknown action type "${type}"`,
            });
          }
        }
      }

      const cleaned: Record<string, unknown> = { ...candidate, kind };
      if (isObject(cleaned.style)) {
        const style = { ...(cleaned.style as Record<string, unknown>) };
        if (typeof style.accent === 'string' && !HEX.test(style.accent)) {
          issues.push({ path: `pages[${index}].tiles[${tileIndex}].style.accent`, message: 'must be a #RRGGBB colour' });
        }
        if ('imageHash' in style) {
          delete style.imageHash;
          warnings.push('style.imageHash was removed: uploaded presets cannot carry media files');
        }
        cleaned.style = style;
      }
      if (isObject(cleaned.widget)) {
        const widget = { ...(cleaned.widget as Record<string, unknown>) };
        if (Array.isArray(widget.assetHashes) && widget.assetHashes.length) {
          widget.assetHashes = [];
          warnings.push('widget.assetHashes was cleared: uploaded presets cannot carry photos');
        }
        cleaned.widget = widget;
      }
      tiles.push(cleaned);
    });

    pages.push({
      pageId: pageId || `page-${index + 1}`,
      name: typeof entry.name === 'string' ? entry.name.slice(0, 24) : `PAGE ${index + 1}`,
      order: Number.isInteger(Number(entry.order)) ? Number(entry.order) : index,
      grid: { columns: cols, rows: rowCount },
      ...(typeof entry.themeId === 'string' ? { themeId: entry.themeId.slice(0, 64) } : {}),
      tiles,
    });
  });

  if (tileTotal > 200) issues.push({ path: 'pages', message: 'at most 200 tiles across all pages' });

  if (issues.length) return { issues: issues.slice(0, 24), warnings };

  const preset: PresetDef = {
    format: 'traypreset',
    formatVersion: 1,
    presetId,
    category: category as PresetCategory,
    name,
    description,
    author: typeof source.author === 'string' ? source.author.slice(0, 80) : 'community',
    license: typeof source.license === 'string' ? source.license.slice(0, 32) : 'MIT',
    tags,
    requires,
    pages,
    actions,
    createdAt: typeof source.createdAt === 'string' ? source.createdAt : new Date().toISOString(),
  };
  return { preset, issues: [], warnings };
}

/* ─────────────────────────────── 다운로드 팩 ─────────────────────────────── */

const encoder = new TextEncoder();

/** `.traypreset` = preset.json + README.md 를 담은 ZIP. */
export function buildTraypreset(preset: PresetDef, origin: string): Uint8Array {
  const readme = [
    `# ${preset.name.ko} (${preset.presetId})`,
    '',
    `${preset.description.ko}`,
    '',
    `- category: ${preset.category}`,
    `- pages: ${preset.pages.length}`,
    `- tiles: ${preset.pages.reduce((total, page) => total + page.tiles.length, 0)}`,
    `- actions: ${preset.actions.length}`,
    `- requires: ${(preset.requires ?? []).join(', ') || '—'}`,
    `- license: ${preset.license}`,
    '',
    'TRAY Control Deck deck preset (.traypreset).',
    'Import it in TrayDeck.Studio → Deck → Presets → Import, or unzip it and copy',
    'preset.json into the app\'s presets folder.',
    '',
    `Catalog: ${origin}/api/presets`,
  ].join('\n');

  return zipStore([
    { name: 'preset.json', data: encoder.encode(JSON.stringify(preset, null, 2) + '\n') },
    { name: 'README.md', data: encoder.encode(readme) },
  ]);
}

/* ─────────────────────────────── KV ─────────────────────────────── */

export interface PresetEnv {
  THEMES_KV: KVNamespaceLike;
}

export async function readStored(env: PresetEnv, presetId: string): Promise<StoredPreset | null> {
  if (!env?.THEMES_KV) return null;
  const raw = await env.THEMES_KV.get(KV_PREFIX + presetId, 'text');
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as StoredPreset;
    return parsed && isObject(parsed.preset) ? parsed : null;
  } catch {
    return null;
  }
}

export async function listStored(env: PresetEnv): Promise<StoredPreset[]> {
  if (!env?.THEMES_KV) return [];
  const keys: { name: string }[] = [];
  let cursor: string | undefined;
  for (let page = 0; page < 4; page += 1) {
    const result = await env.THEMES_KV.list({ prefix: KV_PREFIX, limit: 100, cursor });
    keys.push(...result.keys);
    if (result.list_complete || !result.cursor) break;
    cursor = result.cursor;
  }
  const records = await Promise.all(
    keys.slice(0, MAX_PRESETS).map(async (key) => {
      const raw = await env.THEMES_KV.get(key.name, 'text');
      if (!raw) return null;
      try {
        const parsed = JSON.parse(raw) as StoredPreset;
        return parsed && isObject(parsed.preset) ? parsed : null;
      } catch {
        return null;
      }
    }),
  );
  return records.filter((record): record is StoredPreset => record !== null);
}

export async function findPreset(
  env: PresetEnv,
  presetId: string,
): Promise<{ preset: PresetDef; source: 'builtin' | 'community'; createdAt: string; stored: StoredPreset | null } | null> {
  const builtin = builtinPresets().find((preset) => preset.presetId === presetId);
  if (builtin) return { preset: builtin, source: 'builtin', createdAt: PRESETS_GENERATED_AT, stored: null };
  const stored = await readStored(env, presetId);
  if (!stored) return null;
  return { preset: stored.preset, source: 'community', createdAt: stored.meta.createdAt, stored };
}
