const {
  ChannelType,
  PermissionFlagsBits,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} = require('discord.js');
const config = require('./config');

// Bellek içi ticket sayacı (bot restart'ta sıfırlanır, DB yoksa bu yeterli)
const ticketCounters = new Map();

function getNextTicketNumber(categoryId) {
  const current = ticketCounters.get(categoryId) || 0;
  const next = current + 1;
  ticketCounters.set(categoryId, next);
  return String(next).padStart(4, '0');
}

async function createTicketChannel(guild, member, categoryInfo, formData) {
  const ticketNum = getNextTicketNumber(categoryInfo.id);
  const channelName = `ticket-${member.user.username.toLowerCase().replace(/[^a-z0-9]/g, '')}-${ticketNum}`;

  // Permission overwrites
  const permissionOverwrites = [
    // @everyone göremez
    {
      id: guild.roles.everyone,
      deny: [PermissionFlagsBits.ViewChannel],
    },
    // Ticket açan kişi görebilir
    {
      id: member.id,
      allow: [
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.ReadMessageHistory,
        PermissionFlagsBits.AttachFiles,
      ],
    },
  ];

  // Admin rolleri ekle
  for (const roleId of config.adminRoleIds) {
    if (roleId) {
      try {
        permissionOverwrites.push({
          id: roleId,
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.ReadMessageHistory,
            PermissionFlagsBits.ManageMessages,
            PermissionFlagsBits.AttachFiles,
          ],
        });
      } catch {}
    }
  }

  // Destek rolü ekle
  if (config.supportRoleId) {
    permissionOverwrites.push({
      id: config.supportRoleId,
      allow: [
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.ReadMessageHistory,
        PermissionFlagsBits.AttachFiles,
      ],
    });
  }

  const channel = await guild.channels.create({
    name: channelName,
    type: ChannelType.GuildText,
    parent: config.ticketCategoryId || null,
    permissionOverwrites,
    topic: `📋 ${categoryInfo.label} | Açan: ${member.user.tag} | Roblox: ${formData.robloxUsername}`,
  });

  // Ticket açılış embed'i
  const openEmbed = new EmbedBuilder()
    .setColor(categoryInfo.color)
    .setTitle(`${categoryInfo.emoji} ${categoryInfo.label}`)
    .setDescription(
      `Merhaba ${member}! Ticket'ınız başarıyla oluşturuldu.\nDestek ekibimiz en kısa sürede size yardımcı olacak.`
    )
    .addFields(
      { name: '👤 Discord', value: `${member.user.tag}`, inline: true },
      { name: '🎮 Roblox Kullanıcı Adı', value: formData.robloxUsername || 'Belirtilmedi', inline: true },
      { name: '📂 Kategori', value: categoryInfo.label, inline: true },
      { name: '📝 Sebep', value: formData.reason || 'Belirtilmedi', inline: false },
      ...(formData.extraInfo ? [{ name: '📌 Ek Bilgi', value: formData.extraInfo, inline: false }] : []),
      { name: '🕐 Açılış Zamanı', value: `<t:${Math.floor(Date.now() / 1000)}:F>`, inline: false }
    )
    .setThumbnail(member.user.displayAvatarURL({ dynamic: true }))
    .setFooter({ text: `TFG Ticket Bot • Ticket #${ticketNum}` })
    .setTimestamp();

  const closeRow = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`ticket_close_${channel.id}`)
      .setLabel('🔒 Ticket\'ı Kapat')
      .setStyle(ButtonStyle.Danger),
    new ButtonBuilder()
      .setCustomId(`ticket_claim_${channel.id}`)
      .setLabel('✋ Üstlen')
      .setStyle(ButtonStyle.Success),
    new ButtonBuilder()
      .setCustomId(`ticket_transcript_${channel.id}`)
      .setLabel('📄 Transcript Al')
      .setStyle(ButtonStyle.Secondary)
  );

  // Admin ping
  const mentionParts = [];
  for (const roleId of config.adminRoleIds) {
    if (roleId) mentionParts.push(`<@&${roleId}>`);
  }
  if (config.supportRoleId) mentionParts.push(`<@&${config.supportRoleId}>`);

  await channel.send({
    content: mentionParts.length > 0
      ? `${member} ${mentionParts.join(' ')} — Yeni ticket açıldı!`
      : `${member} — Yeni ticket açıldı!`,
    embeds: [openEmbed],
    components: [closeRow],
  });

  return { channel, ticketNum };
}

async function closeTicket(interaction, channel) {
  const confirmEmbed = new EmbedBuilder()
    .setColor(0xED4245)
    .setTitle('🔒 Ticket Kapatılıyor')
    .setDescription('Bu ticket **5 saniye** içinde kapatılacak ve silinecektir.\nTranscript almak ister misiniz?')
    .setTimestamp();

  const confirmRow = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`ticket_confirm_close_${channel.id}`)
      .setLabel('✅ Evet, Kapat')
      .setStyle(ButtonStyle.Danger),
    new ButtonBuilder()
      .setCustomId(`ticket_cancel_close_${channel.id}`)
      .setLabel('❌ İptal')
      .setStyle(ButtonStyle.Secondary)
  );

  await interaction.reply({ embeds: [confirmEmbed], components: [confirmRow], ephemeral: false });
}

async function confirmCloseTicket(interaction, channel) {
  await interaction.update({ content: '🔒 Ticket kapatılıyor...', embeds: [], components: [] });

  // Log kanalına bildir
  await sendCloseLog(interaction.guild, interaction.user, channel);

  setTimeout(async () => {
    try {
      await channel.delete('Ticket kapatıldı');
    } catch {}
  }, 3000);
}

async function sendOpenLog(guild, member, channel, categoryInfo, formData, ticketNum) {
  const logChannel = guild.channels.cache.get(config.logChannelId);
  if (!logChannel) return;

  const logEmbed = new EmbedBuilder()
    .setColor(0x57F287)
    .setTitle('✅ Yeni Ticket Açıldı')
    .addFields(
      { name: 'Kullanıcı', value: `${member.user.tag} (${member.id})`, inline: true },
      { name: 'Kanal', value: `${channel}`, inline: true },
      { name: 'Ticket No', value: `#${ticketNum}`, inline: true },
      { name: 'Kategori', value: categoryInfo.label, inline: true },
      { name: 'Roblox', value: formData.robloxUsername || '-', inline: true },
      { name: 'Sebep', value: formData.reason || '-', inline: false },
    )
    .setTimestamp();

  await logChannel.send({ embeds: [logEmbed] });
}

async function sendCloseLog(guild, closedBy, channel) {
  const logChannel = guild.channels.cache.get(config.logChannelId);
  if (!logChannel) return;

  const logEmbed = new EmbedBuilder()
    .setColor(0xED4245)
    .setTitle('🔒 Ticket Kapatıldı')
    .addFields(
      { name: 'Kanal', value: channel.name, inline: true },
      { name: 'Kapatan', value: `${closedBy.tag} (${closedBy.id})`, inline: true },
      { name: 'Zaman', value: `<t:${Math.floor(Date.now() / 1000)}:F>`, inline: false },
    )
    .setTimestamp();

  await logChannel.send({ embeds: [logEmbed] });
}

async function claimTicket(interaction, channel) {
  const claimEmbed = new EmbedBuilder()
    .setColor(0x57F287)
    .setDescription(`✋ Bu ticket **${interaction.user.tag}** tarafından üstlenildi.`)
    .setTimestamp();

  await interaction.reply({ embeds: [claimEmbed] });
}

async function generateTranscript(interaction, channel) {
  try {
    const messages = await channel.messages.fetch({ limit: 100 });
    const sorted = [...messages.values()].reverse();

    let transcript = `=== TFG TICKET BOT - TRANSCRIPT ===\n`;
    transcript += `Kanal: ${channel.name}\n`;
    transcript += `Tarih: ${new Date().toLocaleString('tr-TR')}\n`;
    transcript += `================================\n\n`;

    for (const msg of sorted) {
      if (msg.author.bot && msg.embeds.length > 0) {
        const embed = msg.embeds[0];
        if (embed.title) transcript += `[${new Date(msg.createdTimestamp).toLocaleString('tr-TR')}] [BOT-EMBED] ${embed.title}\n`;
        if (embed.description) transcript += `  ${embed.description}\n`;
        embed.fields?.forEach(f => {
          transcript += `  ${f.name}: ${f.value}\n`;
        });
      } else {
        transcript += `[${new Date(msg.createdTimestamp).toLocaleString('tr-TR')}] ${msg.author.tag}: ${msg.content}\n`;
      }
      if (msg.attachments.size > 0) {
        msg.attachments.forEach(a => {
          transcript += `  [Dosya]: ${a.url}\n`;
        });
      }
    }

    const buffer = Buffer.from(transcript, 'utf-8');
    await interaction.reply({
      content: '📄 Transcript başarıyla oluşturuldu!',
      files: [{
        attachment: buffer,
        name: `transcript-${channel.name}-${Date.now()}.txt`,
      }],
      ephemeral: true,
    });
  } catch (err) {
    console.error('Transcript hatası:', err);
    await interaction.reply({ content: '❌ Transcript oluşturulamadı.', ephemeral: true });
  }
}

module.exports = {
  createTicketChannel,
  closeTicket,
  confirmCloseTicket,
  claimTicket,
  generateTranscript,
  sendOpenLog,
  sendCloseLog,
};
