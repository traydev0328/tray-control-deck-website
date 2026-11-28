import type { DocPage } from './types';
import { REPO_URL, SITE_UPDATED } from '../site';

export const zh: DocPage = {
  title: '隐私',
  lead: 'TRAY Control Deck 不创建账号，也不会把控制数据发送到云端。本页准确说明应用与网站实际处理的信息。',
  updated: SITE_UPDATED,
  sections: [
    {
      id: 'summary',
      title: '摘要',
      summary: '无账号 · 无外部传输 · 无跟踪',
      blocks: [
        {
          k: 'ul',
          items: [
            '**不创建账号。** 不要求邮箱、密码或电话号码。',
            '**不把控制数据发送到外部。** PC 与平板在同一局域网中通过 TLS 直接通信。',
            '**没有跟踪 Cookie、广告或分析脚本。** 网站只使用一个记住所选语言的自家 Cookie（`tray_lang`）。',
            '**不访问位置、联系人、麦克风或全部存储。** 只有按下扫码时才请求相机。',
            '**公开源码。** 你可以直接查看哪段代码处理哪些数据（MIT）。',
          ],
        },
        {
          k: 'note',
          tone: 'info',
          title: '本文档的范围',
          text: '适用于 TRAY Control Deck 应用与本网站。打开 GitHub 等外部链接时，适用该服务的隐私政策。',
        },
      ],
    },
    {
      id: 'app-data',
      title: '应用处理的数据',
      summary: '只保存在 PC 与平板之中',
      blocks: [
        { k: 'h3', text: 'PC（Windows）' },
        {
          k: 'ul',
          items: [
            '配置文件（页面、磁贴、主题、宏、自动化）、资源（图片、视频）、传感器记录、日志与备份保存在 `%LOCALAPPDATA%\\TRAY\\ControlDeck\\`。',
            'TLS 私钥与设备认证哈希由 **Windows DPAPI**（CurrentUser + entropy）保护。',
            '日志会对密码、令牌与认证哈希做脱敏，并通过自动测试（`LogsHaveNoSecrets`）确认。',
            '备份文件不包含认证哈希与 OBS 密码。',
          ],
        },
        { k: 'h3', text: '平板（Android）' },
        {
          k: 'ul',
          items: [
            '从 PC 收到的配置缓存与资源（已校验哈希）存放在应用存储中。',
            '设备令牌由 **Android Keystore** 的 AES-GCM 密钥加密。',
            '`allowBackup=false`，系统备份与换机迁移不会包含应用数据。',
            '视频保存为本地文件，可离线播放。',
          ],
        },
        { k: 'h3', text: '两台设备之间传递的内容' },
        {
          k: 'p',
          text: '磁贴 ID 与手势、配置 revision 与资源（哈希）、传感器数值、设备名称与型号、连接状态、配对信息。全部只通过 **同一局域网的 TLS 连接** 传递，不会复制到外部服务器或云端。',
        },
        {
          k: 'note',
          tone: 'warn',
          title: '同一网络中的其他设备',
          text: '局域网中可能存在不可信设备。我们以证书指纹固定与设备令牌保护，但请不要在公共 Wi‑Fi 中使用。威胁模型整理在安全政策中。',
        },
      ],
    },
    {
      id: 'permissions',
      title: '权限',
      summary: '请求什么以及原因',
      blocks: [
        {
          k: 'table',
          head: ['权限', '使用时机', '原因'],
          rows: [
            ['Android · INTERNET / ACCESS_NETWORK_STATE', '始终', '连接同一局域网的 PC。不进行外部服务器通信'],
            ['Android · ACCESS_WIFI_STATE', '始终', '确认当前 Wi‑Fi 网络'],
            ['Android · CHANGE_WIFI_MULTICAST_STATE', '仅在发现设备时', '接收 mDNS 响应（Android 10–12 系列）'],
            ['Android · CAMERA', '仅在按下“扫码”时', '读取配对二维码。不拍照或录像'],
            ['Android · VIBRATE', '磁贴反馈', '触感反馈'],
            ['Windows · 防火墙规则', '安装时选择', '在专用网络与本地子网允许 43728 端口'],
            ['Windows · 管理员（可选）', '使用传感器助手时', 'LibreHardwareMonitor 只读快照。不接收命令'],
          ],
        },
        {
          k: 'p',
          text: '不请求位置、联系人、短信、麦克风、照片库或全部存储权限。',
        },
      ],
    },
    {
      id: 'website',
      title: '本网站',
      summary: '静态站点，无跟踪 Cookie',
      blocks: [
        {
          k: 'ul',
          items: [
            '本网站以 Cloudflare Pages 的 **静态文件** 形式提供。没有注册、输入表单或评论。',
            '网站使用的 Cookie 只有 **记住所选语言的 `tray_lang` 一个**（Path=/、365 天、SameSite=Lax）。它不用于跟踪、广告或分析。',
            '首次访问时，网站会读取 Cloudflare 提供的国家代码（由 IP 地址推断）并自动引导到韩语、日语、简体中文或英语。无法确认国家或其他国家一律使用英语。通过语言切换器选择后，该选择优先，并覆盖后续的自动引导。',
            '主题选择只保存在浏览器的 `localStorage`（`tcd-theme`）中，不会发送到服务器。',
            '没有分析脚本、广告、跟踪像素或外部 CDN。字体也由本站直接提供。',
            'Cloudflare 可能为提供与保护网站而处理标准请求信息（IP 地址、User-Agent、URL、时间、国家代码）。这属于托管服务商的处理，本站不会另行保存或分析。',
            '打开 GitHub 链接时，适用 GitHub 的政策。',
          ],
        },
        {
          k: 'note',
          tone: 'info',
          title: '验证',
          text: '网站在发布前检查外部域请求 0 件、控制台错误 0 件、无广告与跟踪脚本。CSP 使用 `script-src ‘self’` 阻止内联与外部脚本。',
        },
      ],
    },
    {
      id: 'sharing',
      title: '第三方共享',
      blocks: [
        {
          k: 'p',
          text: '应用不会为销售、出租或广告目的提供个人信息。因为没有账号，不会在服务器保存配置，PC 与平板之间的通信也不经过第三方。',
        },
        {
          k: 'ul',
          items: [
            '不与 PICKLE、云同步或远程访问服务集成。',
            '只有当用户把 issue 或截图发到 GitHub 时，该内容才会公开在 GitHub。发布前请遮盖令牌与个人信息。',
            '除法律要求外，不会对外提供所持有的数据（我们没有服务器端数据）。',
          ],
        },
      ],
    },
    {
      id: 'retention',
      title: '保存与删除',
      blocks: [
        {
          k: 'ul',
          items: [
            '应用数据只存在于用户的设备，直到卸载应用为止。',
            '卸载程序 **默认保留** 用户数据，只有选择 *删除用户数据* 时才清除。',
            '自动备份保留最近 7 天 + 4 周，可在 Studio 的数据 · 备份中直接删除。',
            '平板丢失时，在 PC Studio → 连接 · 设备 → **解除连接（撤销认证）** 立即切断访问。',
            '网站的 Cookie（`tray_lang`）与 `localStorage` 可在浏览器设置中清除。服务器上没有保存的账号数据。',
          ],
        },
      ],
    },
    {
      id: 'rights',
      title: '用户的选择',
      blocks: [
        {
          k: 'ul',
          items: [
            '**确认**：源码以 MIT 公开，可以直接阅读数据如何被处理。',
            '**撤回**：随时解除已连接的设备。',
            '**删除**：直接删除应用数据、备份与日志，或在卸载时选择删除数据。',
            '**拒绝**：不授予相机权限，使用手动配对（地址、指纹、短期代码）。清除网站 Cookie 后，语言自动引导也会回到浏览器设置。',
            '**迁移**：用 `.traydeck` 导出配置并移到另一台 PC。',
          ],
        },
      ],
    },
    {
      id: 'changes',
      title: '变更与联系',
      blocks: [
        {
          k: 'p',
          text: '本文档变更时会更新本页的更新日期与更新日志。重要变更也会写入发布说明。',
        },
        {
          k: 'links',
          items: [
            { label: '更新日志', href: '/changelog', note: '各版本变更' },
            { label: '安全政策', href: '/open-source#security', note: '威胁模型与报告' },
            { label: '源码仓库', href: REPO_URL, note: 'GitHub' },
            { label: '通过 issue 联系', href: `${REPO_URL}/issues`, note: 'GitHub Issues' },
          ],
        },
      ],
    },
  ],
};
