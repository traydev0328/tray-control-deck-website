import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// 1단계는 Cloudflare Pages 무료 서브도메인(tray-control-deck.pages.dev)을 쓴다.
// 커스텀 도메인을 연결할 때는 site 값만 바꾸면 canonical·sitemap·robots 가 함께 바뀐다.
export default defineConfig({
  site: 'https://tray-control-deck.pages.dev',
  output: 'static',
  trailingSlash: 'ignore',
  build: {
    format: 'directory',
    inlineStylesheets: 'auto',
  },
  integrations: [sitemap()],
  devToolbar: { enabled: false },
  // localhost 이름 해석에 의존하지 않도록 IP 로 고정한다(컨테이너·CI 환경에서도 안전).
  server: { host: '127.0.0.1' },
  preview: { host: '127.0.0.1' },
});
