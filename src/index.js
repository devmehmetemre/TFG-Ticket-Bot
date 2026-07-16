require('dotenv').config();
const { Client, GatewayIntentBits, Partials, ActivityType } = require('discord.js');
const config = require('./config');
const { handleInteraction } = require('./interactionHandler');

// ──────────────────────────────────────────────────────────────────────────────
// Client oluştur
// ──────────────────────────────────────────────────────────────────────────────
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMembers,
  ],
  partials: [Partials.Channel, Partials.Message],
});

// ──────────────────────────────────────────────────────────────────────────────
// Ready
// ──────────────────────────────────────────────────────────────────────────────
client.once('ready', () => {
  console.log(`
╔══════════════════════════════════════╗
║       TFG Ticket Bot - Çevrimiçi    ║
╠══════════════════════════════════════╣
║  Bot: ${client.user.tag.padEnd(30)} ║
║  Sunucu Sayısı: ${String(client.guilds.cache.size).padEnd(21)} ║
╚══════════════════════════════════════╝
  `);

  client.user.setActivity('🎫 Ticket sistemi aktif', { type: ActivityType.Watching });
});

// ──────────────────────────────────────────────────────────────────────────────
// Tüm etkileşimleri tek handler'a yönlendir
// ──────────────────────────────────────────────────────────────────────────────
client.on('interactionCreate', handleInteraction);

// ──────────────────────────────────────────────────────────────────────────────
// Hata yakalama
// ──────────────────────────────────────────────────────────────────────────────
client.on('error', err => console.error('Discord istemci hatası:', err));
process.on('unhandledRejection', err => console.error('İşlenmeyen hata:', err));

// ──────────────────────────────────────────────────────────────────────────────
// Giriş
// ──────────────────────────────────────────────────────────────────────────────
if (!config.token) {
  console.error('❌ BOT_TOKEN bulunamadı! .env dosyanızı kontrol edin.');
  process.exit(1);
}

client.login(config.token);
