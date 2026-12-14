import { access } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

async function firstExecutable(candidates) {
  for (const candidate of candidates) {
    if (!candidate) continue;
    if (candidate.includes('/') || candidate.includes('\\')) {
      try { await access(candidate); return candidate; } catch { /* sıradaki */ }
    } else return candidate;
  }
  throw new Error('yt-dlp bulunamadı. Önce `npm run setup:ytdlp` çalıştırın veya YTDLP_PATH ayarlayın.');
}

const executable = await firstExecutable([
  process.env.YTDLP_PATH,
  resolve(root, 'bin', process.platform === 'win32' ? 'yt-dlp.exe' : 'yt-dlp'),
  process.platform === 'win32' ? 'yt-dlp.exe' : 'yt-dlp',
]);

function run(args) {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(executable, args, { windowsHide: true });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => { stdout += chunk; });
    child.stderr.on('data', (chunk) => { stderr += chunk; });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) resolvePromise(stdout);
      else reject(new Error(stderr.trim() || `yt-dlp ${code} koduyla kapandı.`));
    });
  });
}

export async function resolveTrack(input) {
  const url = /^https?:\/\//i.test(input) ? input : `ytsearch1:${input}`;
  const output = await run([
    '--dump-single-json', '--no-playlist', '--skip-download',
    '--format', 'bestaudio/best', '--no-warnings', url,
  ]);
  const info = JSON.parse(output);
  if (!info.url) throw new Error('Bu içerik için oynatılabilir ses URL’si bulunamadı.');
  return {
    source: input,
    url: info.url,
    title: info.title || 'Bilinmeyen parça',
    duration: Number(info.duration || 0),
    webpageUrl: info.webpage_url || input,
    thumbnail: info.thumbnail,
  };
}

export function formatDuration(seconds) {
  if (!seconds) return 'bilinmiyor';
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
}
