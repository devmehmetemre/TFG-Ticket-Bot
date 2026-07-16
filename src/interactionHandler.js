const {
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  EmbedBuilder,
  ButtonBuilder,
  ButtonStyle,
} = require('discord.js');
const config = require('./config');
const ticketManager = require('./ticketManager');

// Kullanıcının seçtiği kategoriyi geçici tutuyoruz
const pendingCategories = new Map();

async function handleInteraction(interaction) {
  try {
    // ─── Buton Etkileşimleri ───────────────────────────────────────────────
    if (interaction.isButton()) {
      const { customId } = interaction;

      // Panel'deki ana "Ticket Aç" butonu
      if (customId === 'ticket_open') {
        return await showCategorySelect(interaction);
      }

      // Ticket kapat butonu
      if (customId.startsWith('ticket_close_')) {
        return await ticketManager.closeTicket(interaction, interaction.channel);
      }

      // Kapatmayı onayla
      if (customId.startsWith('ticket_confirm_close_')) {
        return await ticketManager.confirmCloseTicket(interaction, interaction.channel);
      }

      // Kapatmayı iptal et
      if (customId.startsWith('ticket_cancel_close_')) {
        return await interaction.update({ content: '❌ Kapatma iptal edildi.', embeds: [], components: [] });
      }

      // Ticket üstlen
      if (customId.startsWith('ticket_claim_')) {
        return await ticketManager.claimTicket(interaction, interaction.channel);
      }

      // Transcript al
      if (customId.startsWith('ticket_transcript_')) {
        return await ticketManager.generateTranscript(interaction, interaction.channel);
      }
    }

    // ─── Select Menu ──────────────────────────────────────────────────────
    if (interaction.isStringSelectMenu()) {
      if (interaction.customId === 'ticket_category_select') {
        const selected = interaction.values[0];
        const category = config.ticketCategories.find(c => c.id === selected);
        if (!category) return;

        // Seçimi kaydet, modal aç
        pendingCategories.set(interaction.user.id, category);
        return await showTicketModal(interaction, category);
      }
    }

    // ─── Modal Submit ─────────────────────────────────────────────────────
    if (interaction.isModalSubmit()) {
      if (interaction.customId.startsWith('ticket_modal_')) {
        const categoryId = interaction.customId.replace('ticket_modal_', '');
        const categoryInfo = pendingCategories.get(interaction.user.id)
          || config.ticketCategories.find(c => c.id === categoryId);

        pendingCategories.delete(interaction.user.id);

        if (!categoryInfo) {
          return interaction.reply({ content: '❌ Kategori bulunamadı. Lütfen tekrar deneyin.', ephemeral: true });
        }

        const robloxUsername = interaction.fields.getTextInputValue('roblox_username');
        const reason = interaction.fields.getTextInputValue('reason');
        const extraInfo = interaction.fields.getTextInputValue('extra_info') || null;

        await interaction.deferReply({ ephemeral: true });

        // Kullanıcının açık ticketi var mı kontrol et
        const guild = interaction.guild;
        const existingTicket = guild.channels.cache.find(
          ch => ch.name.startsWith(`ticket-${interaction.user.username.toLowerCase().replace(/[^a-z0-9]/g, '')}`)
        );

        if (existingTicket) {
          return interaction.editReply({
            content: `❌ Zaten açık bir ticketınız var: ${existingTicket}\nLütfen önce mevcut ticketınızı kapatın.`,
          });
        }

        const formData = { robloxUsername, reason, extraInfo };
        const { channel, ticketNum } = await ticketManager.createTicketChannel(
          guild, interaction.member, categoryInfo, formData
        );

        // Log gönder
        await ticketManager.sendOpenLog(guild, interaction.member, channel, categoryInfo, formData, ticketNum);

        return interaction.editReply({
          content: `✅ Ticketınız başarıyla oluşturuldu: ${channel}\n**Ticket #${ticketNum}** — Destek ekibimiz yakında size ulaşacak!`,
        });
      }
    }

    // ─── Slash Commands ───────────────────────────────────────────────────
    if (interaction.isChatInputCommand()) {
      if (interaction.commandName === 'panel') {
        return await sendTicketPanel(interaction);
      }
      if (interaction.commandName === 'kapat') {
        return await handleAdminClose(interaction);
      }
      if (interaction.commandName === 'ekle') {
        return await handleAddUser(interaction);
      }
      if (interaction.commandName === 'cikar') {
        return await handleRemoveUser(interaction);
      }
    }

  } catch (err) {
    console.error('Etkileşim hatası:', err);
    try {
      const msg = { content: '❌ Bir hata oluştu. Lütfen tekrar deneyin.', ephemeral: true };
      if (interaction.deferred || interaction.replied) {
        await interaction.editReply(msg);
      } else {
        await interaction.reply(msg);
      }
    } catch {}
  }
}

// ──────────────────────────────────────────────────────────────────────────────
// Kategori Seçim Menüsü
// ──────────────────────────────────────────────────────────────────────────────
async function showCategorySelect(interaction) {
  const options = config.ticketCategories.map(cat => ({
    label: cat.label,
    description: cat.description,
    value: cat.id,
    emoji: cat.emoji,
  }));

  const selectMenu = new StringSelectMenuBuilder()
    .setCustomId('ticket_category_select')
    .setPlaceholder('📂 Ticket kategorisi seçin...')
    .addOptions(options);

  const row = new ActionRowBuilder().addComponents(selectMenu);

  const embed = new EmbedBuilder()
    .setColor(config.colors.info)
    .setTitle('📂 Ticket Kategorisi Seçin')
    .setDescription('Lütfen sorununuzla en çok eşleşen kategoriyi seçin.\nDoğru kategori seçmek daha hızlı yardım almanızı sağlar.')
    .setFooter({ text: 'TFG Ticket Bot' })
    .setTimestamp();

  await interaction.reply({ embeds: [embed], components: [row], ephemeral: true });
}

// ──────────────────────────────────────────────────────────────────────────────
// Modal Formu Göster
// ──────────────────────────────────────────────────────────────────────────────
async function showTicketModal(interaction, category) {
  const modal = new ModalBuilder()
    .setCustomId(`ticket_modal_${category.id}`)
    .setTitle(`${category.emoji} ${category.label}`);

  const robloxInput = new TextInputBuilder()
    .setCustomId('roblox_username')
    .setLabel('🎮 Roblox Kullanıcı Adınız')
    .setStyle(TextInputStyle.Short)
    .setPlaceholder('Örn: Roblox_Kullanici123')
    .setRequired(true)
    .setMinLength(3)
    .setMaxLength(20);

  const reasonInput = new TextInputBuilder()
    .setCustomId('reason')
    .setLabel('📝 Ticket Açma Sebebiniz')
    .setStyle(TextInputStyle.Paragraph)
    .setPlaceholder('Sorununuzu kısaca açıklayın...')
    .setRequired(true)
    .setMinLength(10)
    .setMaxLength(500);

  const extraInput = new TextInputBuilder()
    .setCustomId('extra_info')
    .setLabel('📌 Ek Bilgi (İsteğe Bağlı)')
    .setStyle(TextInputStyle.Paragraph)
    .setPlaceholder('Şikayet ettiğiniz kişinin Roblox adı, kanıt linki vb...')
    .setRequired(false)
    .setMaxLength(500);

  modal.addComponents(
    new ActionRowBuilder().addComponents(robloxInput),
    new ActionRowBuilder().addComponents(reasonInput),
    new ActionRowBuilder().addComponents(extraInput),
  );

  await interaction.showModal(modal);
}

// ──────────────────────────────────────────────────────────────────────────────
// Ticket Panel Gönder (/panel komutu)
// ──────────────────────────────────────────────────────────────────────────────
async function sendTicketPanel(interaction) {
  if (!isAdmin(interaction.member)) {
    return interaction.reply({ content: '❌ Bu komutu kullanmak için yetkiniz yok.', ephemeral: true });
  }

  const categoryList = config.ticketCategories
    .map(c => `${c.emoji} **${c.label}** — ${c.description}`)
    .join('\n');

  const embed = new EmbedBuilder()
    .setColor(config.colors.primary)
    .setTitle('🎫 TFG Destek Merkezi')
    .setDescription(
      `Bir sorunuz mu var? Destek ekibimiz yardımcı olmak için burada!\n\n` +
      `Aşağıdaki butona tıklayarak ticket açabilirsiniz.\n\n` +
      `**📂 Ticket Kategorileri:**\n${categoryList}`
    )
    .addFields(
      { name: '⏱️ Yanıt Süresi', value: 'Genellikle 1-24 saat içinde yanıt veriyoruz.', inline: true },
      { name: '📋 Kurallar', value: 'Gereksiz ticket açmayın, net bilgi verin.', inline: true },
    )
    .setImage('https://i.imgur.com/placeholder.png') // İstersen banner ekle
    .setFooter({ text: 'TFG Ticket Bot • Powered by Discord.js v14' })
    .setTimestamp();

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('ticket_open')
      .setLabel('🎫 Ticket Aç')
      .setStyle(ButtonStyle.Primary)
  );

  await interaction.channel.send({ embeds: [embed], components: [row] });
  await interaction.reply({ content: '✅ Panel başarıyla gönderildi!', ephemeral: true });
}

// ──────────────────────────────────────────────────────────────────────────────
// Admin: Ticketi kapat (/kapat komutu)
// ──────────────────────────────────────────────────────────────────────────────
async function handleAdminClose(interaction) {
  if (!isAdmin(interaction.member)) {
    return interaction.reply({ content: '❌ Bu komutu kullanmak için yetkiniz yok.', ephemeral: true });
  }
  if (!interaction.channel.name.startsWith('ticket-')) {
    return interaction.reply({ content: '❌ Bu komut sadece ticket kanallarında kullanılabilir.', ephemeral: true });
  }

  await ticketManager.closeTicket(interaction, interaction.channel);
}

// ──────────────────────────────────────────────────────────────────────────────
// Admin: Kullanıcı ekle (/ekle komutu)
// ──────────────────────────────────────────────────────────────────────────────
async function handleAddUser(interaction) {
  if (!isAdmin(interaction.member)) {
    return interaction.reply({ content: '❌ Bu komutu kullanmak için yetkiniz yok.', ephemeral: true });
  }
  if (!interaction.channel.name.startsWith('ticket-')) {
    return interaction.reply({ content: '❌ Bu komut sadece ticket kanallarında kullanılabilir.', ephemeral: true });
  }

  const user = interaction.options.getUser('kullanici');
  await interaction.channel.permissionOverwrites.edit(user.id, {
    ViewChannel: true,
    SendMessages: true,
    ReadMessageHistory: true,
  });

  await interaction.reply({ content: `✅ ${user} bu tickete eklendi.` });
}

// ──────────────────────────────────────────────────────────────────────────────
// Admin: Kullanıcı çıkar (/cikar komutu)
// ──────────────────────────────────────────────────────────────────────────────
async function handleRemoveUser(interaction) {
  if (!isAdmin(interaction.member)) {
    return interaction.reply({ content: '❌ Bu komutu kullanmak için yetkiniz yok.', ephemeral: true });
  }
  if (!interaction.channel.name.startsWith('ticket-')) {
    return interaction.reply({ content: '❌ Bu komut sadece ticket kanallarında kullanılabilir.', ephemeral: true });
  }

  const user = interaction.options.getUser('kullanici');
  await interaction.channel.permissionOverwrites.edit(user.id, {
    ViewChannel: false,
  });

  await interaction.reply({ content: `✅ ${user} bu ticketten çıkarıldı.` });
}

// ──────────────────────────────────────────────────────────────────────────────
// Yardımcılar
// ──────────────────────────────────────────────────────────────────────────────
function isAdmin(member) {
  if (member.permissions.has('Administrator')) return true;
  return config.adminRoleIds.some(id => member.roles.cache.has(id));
}

module.exports = { handleInteraction };
