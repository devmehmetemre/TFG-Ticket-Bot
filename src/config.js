require('dotenv').config();

module.exports = {
  token: process.env.BOT_TOKEN,
  guildId: process.env.GUILD_ID,
  logChannelId: process.env.LOG_CHANNEL_ID,
  ticketCategoryId: process.env.TICKET_CATEGORY_ID,
  adminRoleIds: (process.env.ADMIN_ROLE_IDS || '').split(',').filter(Boolean),
  supportRoleId: process.env.SUPPORT_ROLE_ID,

  // Ticket kategorileri
  ticketCategories: [
    {
      id: 'oyun_sikayet',
      label: '🎮 Oyun İçi Şikayet',
      description: 'Oyun içinde yaşadığınız sorunları bildirin',
      emoji: '🎮',
      color: 0xFF4444,
    },
    {
      id: 'discord_sikayet',
      label: '💬 Discord Şikayet',
      description: 'Discord sunucusunda yaşadığınız sorunları bildirin',
      emoji: '💬',
      color: 0x5865F2,
    },
    {
      id: 'troll_sikayet',
      label: '🚨 Troll Şikayet',
      description: 'Troll ve rahatsız edici kullanıcıları bildirin',
      emoji: '🚨',
      color: 0xFF8C00,
    },
    {
      id: 'hile_sikayet',
      label: '🔧 Hile/Exploit Şikayet',
      description: 'Hile veya exploit kullanan oyuncuları bildirin',
      emoji: '🔧',
      color: 0xCC0000,
    },
    {
      id: 'ban_itiraz',
      label: '⚖️ Ban İtirazı',
      description: 'Banınıza itiraz edin',
      emoji: '⚖️',
      color: 0xFFD700,
    },
    {
      id: 'diger',
      label: '📋 Diğer',
      description: 'Diğer konular için destek alın',
      emoji: '📋',
      color: 0x00CED1,
    },
  ],

  // Embed renkleri
  colors: {
    primary: 0x2B2D31,
    success: 0x57F287,
    danger: 0xED4245,
    warning: 0xFEE75C,
    info: 0x5865F2,
  },
};
