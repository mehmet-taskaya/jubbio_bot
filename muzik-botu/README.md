# Jubbio temel müzik botu

## Gereksinimler

- Node.js 18+
- FFmpeg PATH içinde (`@jubbio/voice` ses dönüşümü için)
- yt-dlp (kurulum komutu resmi güncel GitHub binary’sini indirir)

## Kurulum

```bash
npm install
npm run setup:ytdlp
copy .env.example .env
npm start
```

Linux/macOS’ta `copy` yerine `cp` kullanın. Alternatif olarak sistemdeki yt-dlp’yi kullanmak için `YTDLP_PATH` verin.

Komutlar: `!play <URL veya arama>`, `!skip`, `!pause`, `!resume`, `!queue`, `!stop`, `!yardım`.

Bot, arama metnini `ytsearch1:` ile çözer, oynatılabilir doğrudan ses URL’sini alır ve süreli URL’yi kuyruktaki her parça için oynatma anında yeniler. YouTube/servis kullanım koşullarına ve telif haklarına uygun içerik kullanın.
