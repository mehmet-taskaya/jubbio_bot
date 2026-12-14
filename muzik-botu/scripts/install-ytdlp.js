import { chmod, mkdir, rename, rm } from 'node:fs/promises';
import { createWriteStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const binDir = resolve(root, 'bin');
const windows = process.platform === 'win32';
const target = resolve(binDir, windows ? 'yt-dlp.exe' : 'yt-dlp');
const temp = `${target}.download`;
const asset = windows ? 'yt-dlp.exe' : (process.platform === 'darwin' ? 'yt-dlp_macos' : 'yt-dlp');
const url = `https://github.com/yt-dlp/yt-dlp/releases/latest/download/${asset}`;

await mkdir(binDir, { recursive: true });
try {
  const response = await fetch(url, { redirect: 'follow' });
  if (!response.ok || !response.body) throw new Error(`İndirme başarısız: HTTP ${response.status}`);
  await pipeline(response.body, createWriteStream(temp));
  await rename(temp, target);
  if (!windows) await chmod(target, 0o755);
  console.log(`yt-dlp güncel binary'si kuruldu: ${target}`);
} catch (error) {
  await rm(temp, { force: true });
  console.error(error.message);
  process.exitCode = 1;
}
