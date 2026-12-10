import { APP_VERSION, GITHUB_REPO } from './constants.js';

function parseVer(v) {
  return String(v || '')
    .replace(/^v/i, '')
    .split('.')
    .map((n) => parseInt(n, 10) || 0);
}

export function isNewerVersion(latest, current = APP_VERSION) {
  const a = parseVer(latest);
  const b = parseVer(current);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const diff = (a[i] || 0) - (b[i] || 0);
    if (diff > 0) return true;
    if (diff < 0) return false;
  }
  return false;
}

export async function checkForAppUpdate(repo = GITHUB_REPO) {
  if (!repo) return null;
  try {
    const res = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
      headers: { Accept: 'application/vnd.github+json' }
    });
    if (!res.ok) return null;
    const data = await res.json();
    const latestTag = data.tag_name || '';
    const apkAsset = (data.assets || []).find((a) => a.name?.endsWith('.apk'));
    if (isNewerVersion(latestTag, APP_VERSION) && apkAsset?.browser_download_url) {
      return {
        version: latestTag,
        downloadUrl: apkAsset.browser_download_url,
        releaseUrl: data.html_url
      };
    }
  } catch {
    // ignore offline/network errors
  }
  return null;
}
