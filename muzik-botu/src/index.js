import { Client, GatewayIntentBits } from '@jubbio/core';
import {
  AudioPlayerStatus,
  createAudioPlayer,
  createAudioResource,
  getVoiceConnection,
  joinVoiceChannel,
} from '@jubbio/voice';
import { formatDuration, resolveTrack } from './ytdlp.js';

const token = process.env.BOT_TOKEN;
const prefix = process.env.PREFIX || '!';
if (!token) throw new Error('BOT_TOKEN ortam değişkeni tanımlı değil.');

const client = new Client({ intents: [
  GatewayIntentBits.Guilds,
  GatewayIntentBits.GuildMessages,
  GatewayIntentBits.MessageContent,
  GatewayIntentBits.GuildVoiceStates,
] });

const states = new Map();
function getState(guildId) {
  if (!states.has(guildId)) {
    const player = createAudioPlayer();
    const state = { player, queue: [], current: null, connection: null, busy: false };
    player.on('stateChange', (_old, next) => {
      if (next.status === AudioPlayerStatus.Idle && state.busy) void playNext(guildId);
    });
    player.on('error', (error) => { console.error(`[${guildId}] oynatıcı:`, error); void playNext(guildId); });
    states.set(guildId, state);
  }
  return states.get(guildId);
}

async function playNext(guildId) {
  const state = getState(guildId);
  const track = state.queue.shift();
  if (!track) { state.current = null; state.busy = false; return; }
  state.current = track;
  state.busy = true;
  try {
    // yt-dlp URL'leri süreli olabilir; her parça tam oynatılmadan hemen önce çözülür.
    const fresh = await resolveTrack(track.source);
    state.current = fresh;
    state.player.play(createAudioResource(fresh.url, { metadata: fresh }));
    console.log(`▶ ${fresh.title}`);
  } catch (error) {
    console.error('Parça çözülemedi:', error.message);
    void playNext(guildId);
  }
}

async function ensureConnection(message, state) {
  const voiceChannel = message.member?.voice?.channelId;
  if (!voiceChannel) throw new Error('Önce bir ses kanalına katılmalısın.');
  state.connection = getVoiceConnection(message.guildId) || joinVoiceChannel({
    channelId: voiceChannel,
    guildId: message.guildId,
    adapterCreator: client.voice.adapters.get(message.guildId),
  });
  state.connection.subscribe(state.player);
}

client.on('ready', () => console.log(`✅ ${client.user?.username} çevrimiçi.`));
client.on('messageCreate', async (message) => {
  if (message.author?.bot || !message.guildId || !message.content?.startsWith(prefix)) return;
  const [name, ...rest] = message.content.slice(prefix.length).trim().split(/\s+/);
  const state = getState(message.guildId);
  try {
    if (name === 'play') {
      if (!rest.length) return message.reply(`Kullanım: ${prefix}play <YouTube URL veya arama>`);
      await ensureConnection(message, state);
      await message.reply('🔎 Parça aranıyor...');
      const track = await resolveTrack(rest.join(' '));
      state.queue.push(track);
      if (!state.busy) await playNext(message.guildId);
      else await message.reply(`✅ Kuyruğa eklendi: **${track.title}** (${formatDuration(track.duration)})`);
    } else if (name === 'skip') {
      if (!state.current) return message.reply('Çalan parça yok.');
      state.player.stop();
      await message.reply('⏭️ Geçildi.');
    } else if (name === 'pause') {
      state.player.pause(); await message.reply('⏸️ Duraklatıldı.');
    } else if (name === 'resume') {
      state.player.unpause(); await message.reply('▶️ Devam ediyor.');
    } else if (name === 'stop') {
      state.queue.length = 0; state.current = null; state.busy = false; state.player.stop();
      state.connection?.disconnect(); state.connection = null; await message.reply('⏹️ Durduruldu ve kuyruk temizlendi.');
    } else if (name === 'queue') {
      const current = state.current ? `Şimdi: **${state.current.title}**\n` : '';
      const queued = state.queue.map((track, i) => `${i + 1}. ${track.title}`).join('\n') || 'Kuyruk boş.';
      await message.reply(`${current}${queued}`);
    } else if (name === 'help' || name === 'yardım') {
      await message.reply(`Komutlar: ${prefix}play, ${prefix}skip, ${prefix}pause, ${prefix}resume, ${prefix}queue, ${prefix}stop`);
    }
  } catch (error) { console.error(error); await message.reply(`❌ ${error.message}`); }
});

client.on('error', (error) => console.error('Jubbio hatası:', error));
await client.login(token);
