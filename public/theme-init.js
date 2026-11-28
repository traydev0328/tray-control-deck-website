/* 테마 초기화: 첫 페인트 전에 html[data-theme]를 정해 깜빡임을 막는다.
   인라인 스크립트를 쓰지 않기 위해 외부 파일(동기 로드)로 둔다. */
(function () {
  try {
    var stored = localStorage.getItem('tcd-theme');
    var theme = stored === 'light' || stored === 'dark'
      ? stored
      : (window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.style.colorScheme = theme;
  } catch (e) {
    document.documentElement.setAttribute('data-theme', 'dark');
  }
})();
