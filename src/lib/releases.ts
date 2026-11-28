/**
 * 빌드 시점 GitHub Releases 조회 (W2의 기반).
 *
 * 원칙
 * - 릴리스가 0개이거나 API 가 실패하면 빌드를 실패시키지 않는다. 대신 null 을 돌려주고
 *   화면은 "데이터 없음" 상태를 정직하게 보여 준다(가짜 버전·가짜 용량 금지).
 * - 인증 없이 시간당 60회 제한이 있으므로 GITHUB_TOKEN 이 있으면 사용한다.
 *   (토큰은 절대 로그나 HTML 로 나가지 않는다.)
 */
import { REPO_NAME, REPO_OWNER } from './site';

export interface ReleaseAsset {
  name: string;
  size: number;
  url: string;
  sha256: string | null;
}

export interface ReleaseInfo {
  tag: string;
  version: string;
  name: string;
  publishedAt: string;
  url: string;
  notes: string;
  assets: ReleaseAsset[];
  isPrerelease: boolean;
}

let cache: Promise<ReleaseInfo[] | null> | null = null;

interface GitHubAsset {
  name?: string;
  size?: number;
  browser_download_url?: string;
  digest?: string;
}

interface GitHubRelease {
  tag_name?: string;
  name?: string;
  published_at?: string;
  html_url?: string;
  body?: string;
  draft?: boolean;
  prerelease?: boolean;
  assets?: GitHubAsset[];
}

const SHA256_LINE = /sha256[:\s]+([a-f0-9]{64})/i;

function shaFromNotes(notes: string, fileName: string): string | null {
  const lines = notes.split('\n');
  for (const line of lines) {
    if (!line.toLowerCase().includes(fileName.toLowerCase())) continue;
    const hit = line.match(SHA256_LINE);
    if (hit) return hit[1].toLowerCase();
  }
  return null;
}

function normalize(release: GitHubRelease): ReleaseInfo {
  const tag = release.tag_name ?? '';
  const version = tag.replace(/^v/i, '');
  const notes = release.body ?? '';
  const assets: ReleaseAsset[] = (release.assets ?? [])
    .filter((asset) => asset.browser_download_url && /^https:\/\/github\.com\//.test(asset.browser_download_url))
    .map((asset) => {
      const name = asset.name ?? '';
      // GitHub 은 최근 릴리스 자산에 digest 를 준다. 없으면 릴리스 노트의 해시 줄을 참고한다.
      const digest = asset.digest && /^sha256:[a-f0-9]{64}$/i.test(asset.digest) ? asset.digest.slice(7).toLowerCase() : null;
      return {
        name,
        size: asset.size ?? 0,
        url: asset.browser_download_url as string,
        sha256: digest ?? shaFromNotes(notes, name),
      };
    });

  return {
    tag,
    version,
    name: release.name ?? tag,
    publishedAt: release.published_at ?? '',
    url: release.html_url ?? '',
    notes,
    assets,
    isPrerelease: Boolean(release.prerelease),
  };
}

export async function getReleases(): Promise<ReleaseInfo[] | null> {
  if (!REPO_OWNER || !REPO_NAME) return null;
  if (cache) return cache;

  cache = (async () => {
    const headers: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'tray-control-deck-website',
      'X-GitHub-Api-Version': '2022-11-28',
    };
    const token = process.env.GITHUB_TOKEN;
    if (token) headers.Authorization = `Bearer ${token}`;

    try {
      const response = await fetch(
        `https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/releases?per_page=20`,
        { headers, signal: AbortSignal.timeout(6000) },
      );
      if (!response.ok) {
        console.warn(`[releases] GitHub API ${response.status} — 릴리스 데이터 없이 빌드합니다.`);
        return null;
      }
      const payload = (await response.json()) as GitHubRelease[];
      if (!Array.isArray(payload)) return null;
      return payload
        .filter((release) => !release.draft)
        .map(normalize)
        .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
    } catch (error) {
      console.warn('[releases] 조회 실패 — 릴리스 데이터 없이 빌드합니다.', (error as Error).message);
      return null;
    }
  })();

  return cache;
}

export async function getLatestRelease(): Promise<ReleaseInfo | null> {
  const releases = await getReleases();
  if (!releases || releases.length === 0) return null;
  return releases.find((release) => !release.isPrerelease) ?? releases[0];
}

export function findWindowsAsset(release: ReleaseInfo): ReleaseAsset | null {
  return release.assets.find((asset) => /\.exe$/i.test(asset.name)) ?? null;
}

export function findAndroidAsset(release: ReleaseInfo): ReleaseAsset | null {
  return release.assets.find((asset) => /\.apk$/i.test(asset.name)) ?? null;
}
