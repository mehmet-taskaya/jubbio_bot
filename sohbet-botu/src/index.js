import { Client, GatewayIntentBits } from '@jubbio/core';

const token = process.env.BOT_TOKEN;
const prefix = process.env.PREFIX || '!';

if (!token) throw new Error('BOT_TOKEN ortam değişkeni tanımlı değil.');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

const commands = {
  ping: async (message) => message.reply(`Pong! Gecikme: ${client.ping} ms`),
  merhaba: async (message) => message.reply(`Merhaba, ${message.author.displayName || message.author.username}!`),
  yardım: async (message) => message.reply(
    `Komutlar: ${prefix}ping, ${prefix}merhaba, ${prefix}yardım\n` +
    `Kullanım: ${prefix}ping`,
  ),
};

client.on('ready', () => {
  console.log(`✅ ${client.user?.username} çevrimiçi.`);
});

client.on('messageCreate', async (message) => {
  if (message.author?.bot || !message.content?.startsWith(prefix)) return;

  const [name] = message.content.slice(prefix.length).trim().split(/\s+/);
  const command = commands[name?.toLowerCase()];
  if (!command) return;

  try {
    await command(message);
  } catch (error) {
    console.error('Komut hatası:', error);
    await message.reply('Komut çalıştırılırken bir hata oluştu.');
  }
});

client.on('error', (error) => console.error('Jubbio hatası:', error));
await client.login(token);
