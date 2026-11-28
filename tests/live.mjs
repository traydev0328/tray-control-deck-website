/**
 * 배포된 사이트 검증 — 전체 검증 스크립트를 라이브 URL 로 실행한다.
 * 사용: node tests/live.mjs https://tray-control-deck.pages.dev
 */
const base = (process.argv[2] ?? 'https://tray-control-deck.pages.dev').replace(/\/$/, '');
process.env.BASE_URL = base;
await import('./verify.mjs');
