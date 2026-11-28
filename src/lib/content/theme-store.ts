/**
 * 테마 스토어(/themes) 문구·라벨.
 *
 * 페이지 컴포넌트에 문구를 흩지 않는다는 사이트 규칙에 따라 여기에 모은다.
 * 이펙트·재질 이름은 본체 themefx.js 의 BACKGROUNDS / SURFACES 목록과 1:1로 맞춘다.
 */
import type { Lang } from '../i18n';

export interface EffectLabel {
  ko: string;
  en: string;
}

export const EFFECT_LABELS: Record<string, EffectLabel> = {
  none: { ko: '효과 없음', en: 'None' },
  aurora: { ko: '오로라', en: 'Aurora' },
  stars: { ko: '별', en: 'Stars' },
  warp: { ko: '워프', en: 'Warp' },
  particles: { ko: '입자', en: 'Particles' },
  web: { ko: '웹', en: 'Web' },
  grid: { ko: '그리드', en: 'Grid' },
  matrix: { ko: '디지털 레인', en: 'Digital rain' },
  rain: { ko: '비', en: 'Rain' },
  snow: { ko: '눈', en: 'Snow' },
  sakura: { ko: '벚꽃', en: 'Sakura' },
  embers: { ko: '불씨', en: 'Embers' },
  bubbles: { ko: '거품', en: 'Bubbles' },
  waves: { ko: '파도', en: 'Waves' },
  hex: { ko: '헥사곤', en: 'Hex' },
  circuit: { ko: '회로', en: 'Circuit' },
  nebula: { ko: '성운', en: 'Nebula' },
  lightning: { ko: '번개', en: 'Lightning' },
  plasma: { ko: '플라스마', en: 'Plasma' },
  bokeh: { ko: '보케', en: 'Bokeh' },
  fireflies: { ko: '반딧불', en: 'Fireflies' },
  sunset: { ko: '노을', en: 'Sunset' },
  glitch: { ko: '글리치', en: 'Glitch' },
  topo: { ko: '지형선', en: 'Topography' },
};

export const EFFECT_ORDER = Object.keys(EFFECT_LABELS);

export const SURFACE_LABELS: Record<string, EffectLabel> = {
  solid: { ko: '솔리드', en: 'Solid' },
  glass: { ko: '유리', en: 'Glass' },
  gradient: { ko: '그라디언트', en: 'Gradient' },
  outline: { ko: '아웃라인', en: 'Outline' },
  neon: { ko: '네온', en: 'Neon' },
  holo: { ko: '홀로그램', en: 'Hologram' },
  metal: { ko: '메탈', en: 'Metal' },
  paper: { ko: '종이', en: 'Paper' },
  comic: { ko: '코믹', en: 'Comic' },
};

export const SHAPE_LABELS: Record<string, EffectLabel> = {
  rounded: { ko: '둥근', en: 'Rounded' },
  pill: { ko: '알약', en: 'Pill' },
  cut: { ko: '컷', en: 'Cut' },
  sharp: { ko: '각진', en: 'Sharp' },
  blob: { ko: '블롭', en: 'Blob' },
};

export const PRESS_LABELS: Record<string, EffectLabel> = {
  scale: { ko: '눌림', en: 'Scale' },
  ripple: { ko: '물결', en: 'Ripple' },
  burst: { ko: '폭발', en: 'Burst' },
  shockwave: { ko: '충격파', en: 'Shockwave' },
  glitch: { ko: '글리치', en: 'Glitch' },
  web: { ko: '거미줄', en: 'Web' },
  spark: { ko: '불꽃', en: 'Spark' },
  pixel: { ko: '픽셀', en: 'Pixel' },
};

export const IDLE_LABELS: Record<string, EffectLabel> = {
  none: { ko: '없음', en: 'None' },
  float: { ko: '부유', en: 'Float' },
  breathe: { ko: '호흡', en: 'Breathe' },
  shimmer: { ko: '쉬머', en: 'Shimmer' },
  scan: { ko: '스캔', en: 'Scan' },
  pulse: { ko: '펄스', en: 'Pulse' },
};

/** 본체 테마가 쓰는 한국어 태그의 영어 표기(사용자 업로드 태그는 그대로 둔다). */
export const TAG_LABELS: Record<string, string> = {
  RGB: 'RGB',
  SF: 'Sci-fi',
  강렬: 'Bold',
  게이밍: 'Gaming',
  겨울: 'Winter',
  고급: 'Luxury',
  귀여움: 'Cute',
  기본: 'Default',
  날씨: 'Weather',
  네온: 'Neon',
  다크: 'Dark',
  라이트: 'Light',
  레트로: 'Retro',
  메카: 'Mecha',
  몽환: 'Dreamy',
  미니멀: 'Minimal',
  밀리터리: 'Military',
  바다: 'Ocean',
  봄: 'Spring',
  불: 'Fire',
  사이버: 'Cyber',
  신스웨이브: 'Synthwave',
  액션: 'Action',
  우주: 'Space',
  자연: 'Nature',
  차분: 'Calm',
  컬러풀: 'Colourful',
  코믹: 'Comic',
  파스텔: 'Pastel',
  판타지: 'Fantasy',
  팝: 'Pop',
  해커: 'Hacker',
  홀로: 'Holo',
  히어로: 'Hero',
};

export const TOKEN_LABELS: Record<string, EffectLabel> = {
  background: { ko: '배경', en: 'Background' },
  surface: { ko: '표면', en: 'Surface' },
  text: { ko: '글자', en: 'Text' },
  accent: { ko: '강조', en: 'Accent' },
  accent2: { ko: '강조 2', en: 'Accent 2' },
};

export interface StoreCopy {
  eyebrow: string;
  title: string;
  lead: string;
  stats: { builtin: string; community: string; effects: string };
  search: string;
  searchHint: string;
  source: string;
  sourceAll: string;
  sourceBuiltin: string;
  sourceCommunity: string;
  effect: string;
  effectAll: string;
  sort: string;
  sortNew: string;
  sortName: string;
  tags: string;
  tagsAll: string;
  clear: string;
  results: string;
  empty: string;
  emptyHint: string;
  loading: string;
  offline: string;
  upload: string;
  uploadTitle: string;
  uploadLead: string;
  tabFile: string;
  tabBuild: string;
  dropTitle: string;
  dropHint: string;
  chooseFile: string;
  fileSelected: string;
  packPending: string;
  fields: {
    themeId: string;
    name: string;
    author: string;
    tags: string;
    background: string;
    surface: string;
    text: string;
    accent: string;
    accent2: string;
    effect: string;
    intensity: string;
    speed: string;
    tileSurface: string;
    shape: string;
    radius: string;
    press: string;
    idle: string;
  };
  placeholder: { themeId: string; name: string; author: string; tags: string };
  submit: string;
  submitting: string;
  cancel: string;
  close: string;
  success: string;
  successBody: string;
  errorTitle: string;
  rules: string;
  previewTitle: string;
  preview: string;
  downloadPack: string;
  downloadJson: string;
  copyLink: string;
  linkCopied: string;
  linkFailed: string;
  studio: string;
  studioBody: string;
  studioSteps: string[];
  authorLabel: string;
  sourceLabel: string;
  createdLabel: string;
  tagsLabel: string;
  effectLabel: string;
  tokenLabel: string;
  surfaceLabel: string;
  shapeLabel: string;
  pressLabel: string;
  idleLabel: string;
  builtinBadge: string;
  communityBadge: string;
  codeHint: string;
  liveNote: string;
  staticNote: string;
}

const ko: StoreCopy = {
  eyebrow: 'THEME STORE',
  title: '36가지 분위기, 그리고 당신의 것.',
  lead: '본체 v1.2.0의 오리지널 테마 36종을 실제 애니메이션 엔진(themefx)으로 미리 보고, .traytheme 한 파일로 내려받아 Windows Studio에 바로 적용하세요. 직접 만들거나 올린 테마는 여기 갤러리에 쌓입니다.',
  stats: { builtin: '공식 내장', community: '커뮤니티', effects: '배경 효과' },
  search: '테마 검색',
  searchHint: '이름 · 작성자 · 태그',
  source: '출처',
  sourceAll: '전체',
  sourceBuiltin: '공식 내장',
  sourceCommunity: '커뮤니티',
  effect: '배경 효과',
  effectAll: '모든 효과',
  sort: '정렬',
  sortNew: '최신순',
  sortName: '이름순',
  tags: '태그',
  tagsAll: '전체',
  clear: '필터 초기화',
  results: '개 테마',
  empty: '조건에 맞는 테마가 없습니다.',
  emptyHint: '검색어를 지우거나 다른 효과를 골라 보세요.',
  loading: '커뮤니티 테마를 불러오는 중…',
  offline: '커뮤니티 테마를 불러오지 못했습니다. 내장 테마는 그대로 사용할 수 있습니다.',
  upload: '테마 올리기',
  uploadTitle: '테마 올리기',
  uploadLead: '.traytheme 또는 .json 파일을 끌어다 놓거나, 아래에서 색과 효과를 골라 바로 만들 수 있습니다. 업로드 전에 검증하고, 미리보기로 확인한 뒤 올립니다.',
  tabFile: '파일 업로드',
  tabBuild: '직접 만들기',
  dropTitle: '여기에 파일을 놓으세요',
  dropHint: '.traytheme (ZIP) 또는 ThemeDef .json · 최대 1 MiB',
  chooseFile: '파일 선택',
  fileSelected: '선택한 파일',
  packPending: '팩을 업로드하면 서버가 검증한 뒤 미리보기를 보여 줍니다.',
  fields: {
    themeId: '테마 ID',
    name: '이름',
    author: '작성자',
    tags: '태그',
    background: '배경',
    surface: '표면',
    text: '글자',
    accent: '강조',
    accent2: '강조 2',
    effect: '배경 효과',
    intensity: '강도',
    speed: '속도',
    tileSurface: '타일 재질',
    shape: '모양',
    radius: '모서리 반경',
    press: '터치 효과',
    idle: '대기 모션',
  },
  placeholder: {
    themeId: 'my-theme',
    name: 'MY THEME',
    author: '닉네임 (선택)',
    tags: '야간, 차분함',
  },
  submit: '검증하고 업로드',
  submitting: '업로드 중…',
  cancel: '취소',
  close: '닫기',
  success: '업로드했습니다.',
  successBody: '갤러리에 바로 추가되었습니다. .traytheme 파일은 위에서 내려받을 수 있습니다.',
  errorTitle: '업로드하지 못했습니다.',
  rules: '테마 ID는 영문·숫자·. _ - 64자 이하, 이름은 1~60자, 색은 #RRGGBB 형식입니다.',
  previewTitle: '미리보기',
  preview: '미리보기',
  downloadPack: '.traytheme 내려받기',
  downloadJson: '.json 내려받기',
  copyLink: '테마 링크 복사',
  linkCopied: '테마 링크를 복사했습니다.',
  linkFailed: '링크를 복사하지 못했습니다. 주소창의 URL을 복사해 주세요.',
  studio: 'Windows Studio에서 열기',
  studioBody: '내려받은 .traytheme 파일은 TrayDeck.Studio의 테마 화면에서 가져올 수 있습니다. 압축을 풀어 themes/<id>.json만 복사해도 됩니다.',
  studioSteps: ['TrayDeck.Studio 실행', '테마 → 가져오기 선택', '.traytheme 파일 선택 후 적용'],
  authorLabel: '작성자',
  sourceLabel: '출처',
  createdLabel: '등록',
  tagsLabel: '태그',
  effectLabel: '배경 효과',
  tokenLabel: '색 토큰',
  surfaceLabel: '타일 재질',
  shapeLabel: '모양',
  pressLabel: '터치 효과',
  idleLabel: '대기 모션',
  builtinBadge: '공식',
  communityBadge: '커뮤니티',
  codeHint: 'ThemeDef JSON은 그대로 복사해 themes/builtin/ 에 넣어도 동작합니다.',
  liveNote: '화면에 보이는 카드만 실제 themefx 엔진으로 재생합니다.',
  staticNote: '동작 줄이기 설정이 켜져 있어 미리보기는 정지 화면으로 표시됩니다.',
};

const en: StoreCopy = {
  eyebrow: 'THEME STORE',
  title: '36 moods — and yours.',
  lead: 'Preview the 36 original themes shipped with body v1.2.0 on the real animation engine (themefx), download one .traytheme file and apply it in Windows Studio. Themes you build or upload land in this gallery.',
  stats: { builtin: 'Built-in', community: 'Community', effects: 'Effects' },
  search: 'Search themes',
  searchHint: 'Name · author · tag',
  source: 'Source',
  sourceAll: 'All',
  sourceBuiltin: 'Built-in',
  sourceCommunity: 'Community',
  effect: 'Effect',
  effectAll: 'All effects',
  sort: 'Sort',
  sortNew: 'Newest',
  sortName: 'Name',
  tags: 'Tags',
  tagsAll: 'All',
  clear: 'Reset filters',
  results: 'themes',
  empty: 'No theme matches these filters.',
  emptyHint: 'Clear the search or pick another effect.',
  loading: 'Loading community themes…',
  offline: 'Community themes could not be loaded. Built-in themes still work.',
  upload: 'Upload a theme',
  uploadTitle: 'Upload a theme',
  uploadLead: 'Drop a .traytheme or .json file, or pick colours and an effect below to build one. It is validated and previewed before upload.',
  tabFile: 'Upload file',
  tabBuild: 'Build one',
  dropTitle: 'Drop a file here',
  dropHint: '.traytheme (ZIP) or ThemeDef .json · up to 1 MiB',
  chooseFile: 'Choose file',
  fileSelected: 'Selected file',
  packPending: 'Upload the pack and the server validates it, then shows the preview.',
  fields: {
    themeId: 'Theme ID',
    name: 'Name',
    author: 'Author',
    tags: 'Tags',
    background: 'Background',
    surface: 'Surface',
    text: 'Text',
    accent: 'Accent',
    accent2: 'Accent 2',
    effect: 'Background effect',
    intensity: 'Intensity',
    speed: 'Speed',
    tileSurface: 'Tile surface',
    shape: 'Shape',
    radius: 'Corner radius',
    press: 'Press effect',
    idle: 'Idle motion',
  },
  placeholder: {
    themeId: 'my-theme',
    name: 'MY THEME',
    author: 'Nickname (optional)',
    tags: 'night, calm',
  },
  submit: 'Validate and upload',
  submitting: 'Uploading…',
  cancel: 'Cancel',
  close: 'Close',
  success: 'Uploaded.',
  successBody: 'It is in the gallery now. Download the .traytheme file above.',
  errorTitle: 'Upload failed.',
  rules: 'Theme ID: letters, digits, . _ - up to 64 characters. Name: 1–60 characters. Colours: #RRGGBB.',
  previewTitle: 'Preview',
  preview: 'Preview',
  downloadPack: 'Download .traytheme',
  downloadJson: 'Download .json',
  copyLink: 'Copy theme link',
  linkCopied: 'Theme link copied.',
  linkFailed: 'Could not copy the link. Copy the URL from the address bar.',
  studio: 'Open in Windows Studio',
  studioBody: 'Import the downloaded .traytheme in TrayDeck.Studio → Themes. You can also unzip it and copy themes/<id>.json.',
  studioSteps: ['Launch TrayDeck.Studio', 'Themes → Import', 'Pick the .traytheme and apply'],
  authorLabel: 'Author',
  sourceLabel: 'Source',
  createdLabel: 'Added',
  tagsLabel: 'Tags',
  effectLabel: 'Effect',
  tokenLabel: 'Colour tokens',
  surfaceLabel: 'Tile surface',
  shapeLabel: 'Shape',
  pressLabel: 'Press',
  idleLabel: 'Idle',
  builtinBadge: 'Built-in',
  communityBadge: 'Community',
  codeHint: 'A ThemeDef JSON can also be copied into themes/builtin/ and it just works.',
  liveNote: 'Only cards on screen run the real themefx engine.',
  staticNote: 'Reduced motion is on, so previews are shown as a still frame.',
};

export function storeCopy(lang: Lang): StoreCopy {
  return lang === 'en' ? en : ko;
}

/** 태그 표시 — 영어 페이지에서는 알려진 한국어 태그를 번역하고, 모르는 값은 원문 유지. */
export function tagLabel(tag: string, lang: Lang): string {
  return lang === 'en' ? TAG_LABELS[tag] ?? tag : tag;
}

export function effectLabel(effect: string, lang: Lang): string {
  const entry = EFFECT_LABELS[effect];
  return entry ? entry[lang] : effect;
}
