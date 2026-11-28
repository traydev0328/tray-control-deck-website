import type { OpenSourceContent } from './opensource';
import { MIT_TEXT, REPO, SITE_REPO } from './license';

export const zh: OpenSourceContent = {
  title: '开源',
  lead: 'TRAY Control Deck 以 MIT License 发布。你可以阅读、修改并再次分发。这里也列出第三方组件的许可证与出处。',
  licenseTitle: 'MIT License',
  licenseLead: '简短而可预期的许可证。可以出于任何目的使用、复制、修改、合并、发布、分发与再授权本软件。',
  freedoms: [
    { title: '使用与修改', body: '包括商业目的在内，都可以自由使用与修改。' },
    { title: '分发', body: '可以分发修改后的版本，但必须一并附上版权声明与许可证文本。' },
    { title: '无担保', body: '软件按“现状”提供，对使用造成的损害不承担责任。' },
    { title: '第三方声明', body: '包含的组件遵循各自的许可证，汇总在下表中。' },
  ],
  licenseNote: 'Copyright (c) 2026 TRAY。完整文本可在下方查看。',
  licenseTextLabel: '查看 MIT License 全文',
  licenseText: MIT_TEXT,
  reposLabel: '仓库',
  repos: [
    { name: 'tray-control-deck', url: REPO, body: '产品本体 —— Windows 引擎与 Studio、Android 应用、协议 Schema、安装程序、文档与验证记录。', tag: 'Public' },
    { name: 'tray-control-deck-website', url: SITE_REPO, body: '本网站 —— Astro 静态站点、韩语与英语文档、部署与验证脚本。', tag: 'Public' },
  ],
  noticesLabel: '第三方组件',
  noticesLead:
    '包含在安装程序与 APK 中或由其使用的组件。各自遵循相应许可证的声明与条件。NVML 不随包分发，应用调用 NVIDIA 驱动中的文件。',
  notices: [
    {
      title: 'Windows（包含在安装程序中）',
      head: ['组件', '版本', '许可证', '用途'],
      rows: [
        ['.NET Runtime / ASP.NET Core / Windows Desktop', '10.0.15', 'MIT', '自包含运行时、Kestrel HTTPS/WSS、UI'],
        ['Microsoft.Web.WebView2 SDK', '1.0.4191.47', 'BSD-3-Clause 风格', 'HTML Studio 宿主。运行时使用 Windows 自带版本'],
        ['Microsoft.Data.Sqlite / SQLitePCLRaw / SQLite', '10.0.15 / 3.0.x', 'MIT / Apache-2.0 / Public Domain', '本地数据库'],
        ['NAudio.Core / NAudio.Wasapi', '2.2.1', 'MIT', 'Core Audio、WASAPI 可视化'],
        ['LibreHardwareMonitorLib（+ HidSharp 等）', '0.9.6', 'MPL-2.0（HidSharp: Apache-2.0）', 'CPU、主板、风扇、存储传感器'],
        ['System.Management / PerformanceCounter / ProtectedData', '10.0.15', 'MIT', 'WMI、性能计数器、DPAPI'],
        ['QRCoder', '1.6.0', 'MIT', '生成配对二维码'],
        ['Intel PresentMon', '2.4.1', 'MIT', '游戏帧测量（可选）'],
      ],
    },
    {
      title: 'Android APK',
      head: ['组件', '许可证'],
      rows: [
        ['Kotlin stdlib, kotlinx.coroutines, kotlinx.serialization', 'Apache-2.0'],
        ['AndroidX (Core, Activity, Lifecycle, Compose, CameraX, WebKit)', 'Apache-2.0'],
        ['OkHttp / Okio', 'Apache-2.0'],
        ['ZXing core', 'Apache-2.0'],
      ],
      note: '应用使用 Android System WebView 显示本地 HTML。WebView 运行时使用设备自带版本。',
    },
    {
      title: '网站（构建与测试工具）',
      head: ['组件', '许可证', '用途'],
      rows: [
        ['Astro / @astrojs/sitemap', 'MIT', '静态站点生成'],
        ['Playwright', 'Apache-2.0', '浏览器验证（开发）'],
        ['axe-core / @axe-core/playwright', 'MPL-2.0', '无障碍检查（开发）'],
        ['Lighthouse', 'Apache-2.0', '性能测量（开发）'],
        ['Pretendard', 'OFL-1.1', '自托管字体子集'],
      ],
      note: '网站运行时没有外部 CDN 与跟踪脚本。',
    },
  ],
  securityTitle: '报告漏洞',
  securityBody:
    '安全问题请通过 GitHub 的非公开安全公告告知，而不是公开 issue。威胁模型、证书固定与剩余风险整理在安全政策中。',
  securityLinks: [
    { label: '安全政策（SECURITY.md）', href: `${REPO}/blob/main/SECURITY.md` },
    { label: '威胁模型', href: `${REPO}/blob/main/docs/threat-model.md` },
    { label: '非公开报告', href: `${REPO}/security/advisories/new` },
  ],
  contributingTitle: '参与贡献',
  contributingBody:
    '欢迎缺陷报告、真机验证、主题与翻译、以及代码贡献。协议 Schema 变更与 PR 检查清单写在贡献指南中。',
  contributingLinks: [
    { label: '贡献指南（CONTRIBUTING.md）', href: `${REPO}/blob/main/CONTRIBUTING.md` },
    { label: '行为准则（KO/EN）', href: `${REPO}/blob/main/CODE_OF_CONDUCT.md` },
    { label: 'Issue 模板', href: `${REPO}/issues/new/choose` },
  ],
  fontTitle: '字体',
  fontBody:
    '本站以自托管子集（woff2、400/700/800）使用 Pretendard。不使用外部字体 CDN。',
  fontLink: 'https://github.com/orioncactus/pretendard',
};
