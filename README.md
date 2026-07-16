# 🎫 TFG Ticket Bot

Discord.js v14 ile yazılmış, tam özellikli ticket sistemi.

---

## ✨ Özellikler

- 🎫 **Butonla Ticket Açma** — Paneldeki butona bas, kategori seç, formu doldur
- 📂 **6 Kategori** — Oyun İçi, Discord, Troll, Hile, Ban İtirazı, Diğer
- 📝 **Modal Form** — Roblox kullanıcı adı, sebep, ek bilgi sorar
- 🔒 **Otomatik Yetkilendirme** — Sadece açan kişi + admin/destek rolleri görebilir
- 📄 **Transcript** — Ticket geçmişini .txt olarak indirir
- ✋ **Üstlenme** — Destek ekibi ticketi kendi üzerine alabilir
- 📋 **Log Sistemi** — Tüm açılış/kapanışlar log kanalına yazılır
- 🔧 **Slash Komutları** — `/panel`, `/kapat`, `/ekle`, `/cikar`

---

## 🚀 Kurulum

### 1. Discord Developer Portal
1. [discord.com/developers](https://discord.com/developers/applications) → **New Application**
2. İsim: `TFG Ticket Bot`
3. **Bot** sekmesi → Token'ı kopyala
4. **OAuth2 → URL Generator**:
   - Scopes: `bot`, `applications.commands`
   - Bot Permissions: `Administrator` (veya en az: Manage Channels, Manage Roles, Send Messages, Read Messages, Embed Links, Attach Files)
5. Oluşan URL ile botu sunucuya ekle

### 2. Dosyaları İndir ve Hazırla
```bash
# Klasöre gir
cd tfg-ticket-bot

# Bağımlılıkları yükle
npm install

# .env dosyasını oluştur
cp .env.example .env
```

### 3. .env Dosyasını Düzenle
```env
BOT_TOKEN=buraya_bot_tokenini_yaz
GUILD_ID=sunucu_id
LOG_CHANNEL_ID=log_kanal_id
TICKET_CATEGORY_ID=ticket_kategorisi_id
ADMIN_ROLE_IDS=yonetici_rol_id,diger_rol_id
SUPPORT_ROLE_ID=destek_rol_id
```

> **ID nasıl alınır?** Discord'da Ayarlar → Gelişmiş → Geliştirici Modu'nu aç.
> Sonra kanal/rol/sunucuya sağ tıkla → **ID'yi Kopyala**

### 4. Slash Komutlarını Kaydet
```bash
npm run deploy
```

### 5. Botu Başlat
```bash
npm start
```

---

## 📋 Kullanım

### Panel Kurulumu
1. Botu çalıştır
2. Ticket paneli atmak istediğin kanalda: `/panel`
3. Panel mesajı gönderilir, artık kullanıcılar ticket açabilir

### Ticket Akışı
```
Kullanıcı "🎫 Ticket Aç" butonuna basar
    ↓
Kategori seçer (Oyun İçi, Discord, Troll, vb.)
    ↓
Modal form açılır (Roblox adı, Sebep, Ek Bilgi)
    ↓
Formu doldurur ve gönderir
    ↓
#ticket-kullanici-0001 kanalı otomatik oluşur
    ↓
Admin + Destek rolleri ping alır
    ↓
Ticket çözüldüğünde "🔒 Kapat" butonuna basılır
    ↓
Kanal silinir, log kanalına kayıt düşer
```

### Slash Komutları
| Komut | Açıklama |
|-------|----------|
| `/panel` | Ticket panelini gönderir |
| `/kapat` | Mevcut ticketi kapatır |
| `/ekle @kullanici` | Tickete kullanıcı ekler |
| `/cikar @kullanici` | Kullanıcıyı ticketten çıkarır |

---

## ⚙️ Özelleştirme

### Yeni Kategori Eklemek
`src/config.js` → `ticketCategories` dizisine:
```js
{
  id: 'yeni_kategori',
  label: '🆕 Yeni Kategori',
  description: 'Açıklama',
  emoji: '🆕',
  color: 0x00FF00,
},
```

### Ticket Kanal İsmi Formatı
`src/ticketManager.js` → `channelName` değişkenini düzenle.

---

## 📦 Gereksinimler
- Node.js 18+
- discord.js v14
