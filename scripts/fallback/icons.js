/**
 * 아이콘 폴백 세트 (오리지널, 직접 그린 24x24 스트로크 경로).
 * 본체 icons.js 가 전달되면 sync-runtime.mjs 가 그 세트를 우선 사용한다(W3).
 */
export const icons = {
  shield:
    '<path d="M12 3.2 19 6v5.4c0 4.3-3 7.9-7 9.4-4-1.5-7-5.1-7-9.4V6l7-2.8Z"/><path d="m9 11.8 2.1 2.1L15 10"/>',
  cpu: '<rect x="7" y="7" width="10" height="10" rx="2.2"/><rect x="10" y="10" width="4" height="4" rx="1"/><path d="M10 3.5v3M14 3.5v3M10 17.5v3M14 17.5v3M3.5 10h3M3.5 14h3M17.5 10h3M17.5 14h3"/>',
  bolt: '<path d="M13.2 3 6 13.4h5.1L10.4 21 18 10.4h-5.2L13.2 3Z"/>',
  play: '<rect x="3.5" y="4.5" width="17" height="15" rx="3.4"/><path d="M10.4 9.3v5.4l4.6-2.7-4.6-2.7Z"/>',
  pause:
    '<rect x="3.5" y="4.5" width="17" height="15" rx="3.4"/><path d="M10 9.4v5.2M14 9.4v5.2"/>',
  palette:
    '<path d="M12 3.6a8.4 8.4 0 0 0 0 16.8c1.2 0 1.9-.8 1.9-1.8 0-.5-.2-.9-.5-1.2-.3-.4-.5-.7-.5-1.2 0-.9.8-1.6 1.8-1.6h1.4c2.4 0 4.3-1.9 4.3-4.3 0-3.7-3.6-6.7-8.4-6.7Z"/><circle cx="8.2" cy="10.4" r="1.1"/><circle cx="11.4" cy="7.6" r="1.1"/><circle cx="15.6" cy="8.8" r="1.1"/>',
  moon: '<path d="M20 14.6A8.4 8.4 0 0 1 9.4 4a8.6 8.6 0 1 0 10.6 10.6Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.8v2.4M12 18.8v2.4M4.6 4.6l1.7 1.7M17.7 17.7l1.7 1.7M2.8 12h2.4M18.8 12h2.4M4.6 19.4l1.7-1.7M17.7 6.3l1.7-1.7"/>',
  power: '<path d="M12 3.6v7.2"/><path d="M7.6 6.6a7.2 7.2 0 1 0 8.8 0"/>',
  windows:
    '<path d="M4 6.2 11 5v6.2H4V6.2Z"/><path d="M13 4.7 20 3.6v7.6h-7V4.7Z"/><path d="M4 12.9h7V19l-7-1.2v-4.9Z"/><path d="M13 12.9h7v7.5l-7-1.1v-6.4Z"/>',
  android:
    '<path d="M6.4 10.4h11.2v6.2a2.2 2.2 0 0 1-2.2 2.2H8.6a2.2 2.2 0 0 1-2.2-2.2v-6.2Z"/><path d="M6.4 10.4a5.6 5.6 0 0 1 11.2 0"/><path d="M8.6 10.4 7.2 7.4M15.4 10.4l1.4-3"/><path d="M10 14.2v2M14 14.2v2"/>',
  check: '<path d="m5 12.8 4.2 4.2L19 7.4"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2.4"/><path d="M15 5.6A2.6 2.6 0 0 0 12.4 3H6.6A2.6 2.6 0 0 0 4 5.6v6.8A2.6 2.6 0 0 0 6.6 15"/>',
  download: '<path d="M12 4v10"/><path d="m8 10.6 4 4 4-4"/><path d="M5 18.6h14"/>',
  arrowRight: '<path d="M4 12h15"/><path d="m13 6 6 6-6 6"/>',
  arrowLeft: '<path d="M20 12H5"/><path d="m11 6-6 6 6 6"/>',
  info: '<circle cx="12" cy="12" r="8.6"/><path d="M12 11v5.4"/><circle cx="12" cy="8" r="1"/>',
  lock: '<rect x="4.6" y="10.4" width="14.8" height="9.6" rx="2.6"/><path d="M8.4 10.4V8a3.6 3.6 0 0 1 7.2 0v2.4"/><circle cx="12" cy="15" r="1.1"/>',
  wifi: '<path d="M4.4 9.4a11 11 0 0 1 15.2 0"/><path d="M7.4 12.8a6.8 6.8 0 0 1 9.2 0"/><path d="M10.2 16.2a3 3 0 0 1 3.6 0"/><circle cx="12" cy="19.2" r="1"/>',
  code: '<path d="m9 8-4 4 4 4"/><path d="m15 8 4 4-4 4"/>',
  devices: '<rect x="3" y="5" width="12" height="8.4" rx="1.8"/><path d="M6 17h6"/><rect x="16.4" y="8.6" width="4.8" height="10.4" rx="1.4"/>',
  tablet: '<rect x="4" y="3.4" width="16" height="17.2" rx="2.8"/><path d="M11 18.2h2"/>',
  pc: '<rect x="3" y="4.4" width="18" height="12" rx="2.2"/><path d="M9 20h6M12 16.4V20"/>',
  sparkle: '<path d="M12 3.4 13.7 9l5.6 1.7-5.6 1.7L12 18l-1.7-5.6L4.7 10.7 10.3 9 12 3.4Z"/>',
  mic: '<rect x="9" y="3.4" width="6" height="10.4" rx="3"/><path d="M5.8 11.6a6.2 6.2 0 0 0 12.4 0"/><path d="M12 17.8V21"/>',
  volume:
    '<path d="M4.4 9.4h3L12 5.6v12.8L7.4 14.6h-3V9.4Z"/><path d="M15.6 9a4.4 4.4 0 0 1 0 6"/><path d="M18 6.6a7.6 7.6 0 0 1 0 10.8"/>',
  grid: '<rect x="3.6" y="3.6" width="7" height="7" rx="2"/><rect x="13.4" y="3.6" width="7" height="7" rx="2"/><rect x="3.6" y="13.4" width="7" height="7" rx="2"/><rect x="13.4" y="13.4" width="7" height="7" rx="2"/>',
  film: '<rect x="3.4" y="4.6" width="17.2" height="14.8" rx="2.6"/><path d="M8 4.6v14.8M16 4.6v14.8M3.4 9.4h4.6M3.4 14.6h4.6M16 9.4h4.6M16 14.6h4.6"/>',
  music: '<circle cx="7" cy="17.4" r="2.6"/><circle cx="17.6" cy="15.6" r="2.6"/><path d="M9.6 17.4V7.8l10.6-2v9.8"/>',
  qr: '<rect x="3.6" y="3.6" width="6" height="6" rx="1.6"/><rect x="14.4" y="3.6" width="6" height="6" rx="1.6"/><rect x="3.6" y="14.4" width="6" height="6" rx="1.6"/><path d="M14.4 14.4h2.6v2.6M20.4 20.4h-2.6M20.4 14.4v2"/>',
};

export const iconNames = Object.keys(icons);
