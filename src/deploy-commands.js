require('dotenv').config();
const { REST, Routes, SlashCommandBuilder } = require('discord.js');

const commands = [
  new SlashCommandBuilder()
    .setName('panel')
    .setDescription('🎫 Ticket panelini gönderir (Sadece yöneticiler)')
    .toJSON(),

  new SlashCommandBuilder()
    .setName('kapat')
    .setDescription('🔒 Mevcut ticketi kapatır (Sadece yöneticiler)')
    .toJSON(),

  new SlashCommandBuilder()
    .setName('ekle')
    .setDescription('➕ Tickete kullanıcı ekler')
    .addUserOption(opt =>
      opt.setName('kullanici').setDescription('Eklenecek kullanıcı').setRequired(true)
    )
    .toJSON(),

  new SlashCommandBuilder()
    .setName('cikar')
    .setDescription('➖ Kullanıcıyı ticketten çıkarır')
    .addUserOption(opt =>
      opt.setName('kullanici').setDescription('Çıkarılacak kullanıcı').setRequired(true)
    )
    .toJSON(),
];

const rest = new REST({ version: '10' }).setToken(process.env.BOT_TOKEN);

(async () => {
  try {
    console.log('🔄 Slash komutları kaydediliyor...');
    await rest.put(
      Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID),
      { body: commands }
    );
    console.log('✅ Slash komutları başarıyla kaydedildi!');
  } catch (error) {
    console.error('❌ Komut kayıt hatası:', error);
  }
})();