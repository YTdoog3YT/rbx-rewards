// =================== ZDJĘCIA PROFILOWE (awatary) ===================
// Gracz wgrywa zdjęcie w Ustawieniach -> prośba leci na kanał Discord z przyciskami Akceptuj / Odrzuć (tylko admini).
// Do czasu akceptacji wszyscy widzą stare profilowe (albo pad 🎮). Po decyzji gracz dostaje powiadomienie na stronie
// (wyskakujące okienko + historia pod dzwonkiem). Zdjęcia są małe (256x256, zmniejszane w przeglądarce) i trzymane w MongoDB,
// więc nie znikają po deployu na Renderze.
const mongoose = require('mongoose');
const { ActionRowBuilder, ButtonBuilder, ButtonStyle, AttachmentBuilder, MessageFlags } = require('discord.js');
const { notify } = require('./notifications');

const AVATAR_CHANNEL_ID = '1585598133394608303';   // kanał na prośby o profilowe
const ADMIN_DISCORD_ID = '398911896893521921';
const MAX_BYTES = 80 * 1024;                        // max rozmiar jednego zdjęcia po zmniejszeniu
const MAX_REQUESTS_PER_DAY = 10;                    // ochrona przed spamem prośbami
const MIMES = { jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

const keyOf = u => String(u || '').trim().toLowerCase();

// zaakceptowane profilowe (jedno na gracza)
const AvatarSchema = new mongoose.Schema({
    userKey: { type: String, unique: true },
    username: String,
    data: Buffer,
    mime: String,
    v: { type: Number, default: 0 },               // wersja - zmienia się przy każdej akceptacji (adres obrazka się zmienia)
    updatedAt: { type: Date, default: Date.now }
});
const Avatar = mongoose.models.Avatar || mongoose.model('Avatar', AvatarSchema);

// prośby o zmianę profilowego
const AvatarRequestSchema = new mongoose.Schema({
    userKey: String,
    username: String,
    data: Buffer,
    mime: String,
    status: { type: String, default: 'pending' },  // pending / approved / rejected / replaced
    createdAt: { type: Date, default: Date.now },
    decidedAt: { type: Date, default: null },
    decidedBy: { type: String, default: '' },
    channelId: { type: String, default: '' },
    messageId: { type: String, default: '' }
});
AvatarRequestSchema.index({ userKey: 1, createdAt: -1 });
const AvatarRequest = mongoose.models.AvatarRequest || mongoose.model('AvatarRequest', AvatarRequestSchema);

let discordClient = null;
let models = null;

// sprawdzamy, czy to naprawdę obrazek (pierwsze bajty pliku), a nie coś podszytego
function sniff(buf) {
    if (buf.length > 3 && buf[0] === 0xFF && buf[1] === 0xD8 && buf[2] === 0xFF) return 'jpeg';
    if (buf.length > 8 && buf.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]))) return 'png';
    if (buf.length > 12 && buf.slice(0, 4).toString('ascii') === 'RIFF' && buf.slice(8, 12).toString('ascii') === 'WEBP') return 'webp';
    return null;
}

async function fetchChannel() {
    if (!discordClient || !discordClient.isReady || !discordClient.isReady()) return null;
    return discordClient.channels.cache.get(AVATAR_CHANNEL_ID) || await discordClient.channels.fetch(AVATAR_CHANNEL_ID).catch(() => null);
}

async function editRequestMessage(reqDoc, title, color, extra) {
    if (!reqDoc.channelId || !reqDoc.messageId || !discordClient) return;
    try {
        const ch = discordClient.channels.cache.get(reqDoc.channelId) || await discordClient.channels.fetch(reqDoc.channelId);
        const msg = await ch.messages.fetch(reqDoc.messageId);
        const old = msg.embeds[0] ? msg.embeds[0].data : {};
        await msg.edit({ embeds: [{ ...old, title, color, footer: extra ? { text: extra } : old.footer }], components: [] });
    } catch (e) { console.error('[profilowe] edycja wiadomości:', e.message); }
}

async function sendRequestToDiscord(reqDoc, user) {
    const ch = await fetchChannel();
    if (!ch) throw new Error('brak kanału profilowych / bot niegotowy');
    const ext = reqDoc.mime === 'image/png' ? 'png' : (reqDoc.mime === 'image/webp' ? 'webp' : 'jpg');
    const file = new AttachmentBuilder(reqDoc.data, { name: `profilowe.${ext}` });
    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(`avatar_ok_${reqDoc._id}`).setLabel('✅ AKCEPTUJ').setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId(`avatar_no_${reqDoc._id}`).setLabel('❌ ODRZUĆ').setStyle(ButtonStyle.Danger)
    );
    const msg = await ch.send({
        embeds: [{
            title: '🖼️ NOWE ZDJĘCIE PROFILOWE DO SPRAWDZENIA',
            description: `**Gracz (strona):** \`${reqDoc.username}\`` + (user && user.discordLinkedName ? `\n**Discord:** \`${user.discordLinkedName}\`` : '') +
                '\n\n*Sprawdź, czy na zdjęciu nie ma nic obraźliwego, wulgarnego ani nieodpowiedniego. Do czasu decyzji gracz ma stare profilowe.*',
            color: 0xFF9900,
            image: { url: `attachment://profilowe.${ext}` }
        }],
        files: [file],
        components: [row]
    });
    await AvatarRequest.updateOne({ _id: reqDoc._id }, { $set: { channelId: ch.id, messageId: msg.id } });
}

function registerAvatarRoutes(app, { User, findUserCI }) {
    models = { User, findUserCI };

    // 1) gracz wysyła nowe zdjęcie (adres chroniony sesją)
    app.post('/api/avatar/upload', async (req, res) => {
        try {
            const user = await findUserCI(String(req.body.username || ''));
            if (!user) return res.status(404).json({ error: 'Brak użytkownika.' });
            const m = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(req.body.image || ''));
            if (!m) return res.status(400).json({ error: 'Nieprawidłowy plik. Dozwolone są zdjęcia JPG, PNG lub WEBP.', code: 'BAD_FILE' });
            const buf = Buffer.from(m[2], 'base64');
            if (!buf.length || buf.length > MAX_BYTES) return res.status(400).json({ error: 'Zdjęcie jest za duże.', code: 'TOO_BIG' });
            const kind = sniff(buf);
            if (!kind) return res.status(400).json({ error: 'Nieprawidłowy plik. Dozwolone są zdjęcia JPG, PNG lub WEBP.', code: 'BAD_FILE' });

            const userKey = keyOf(user.username);
            const today = await AvatarRequest.countDocuments({ userKey, createdAt: { $gt: new Date(Date.now() - 24 * 3600 * 1000) } });
            if (today >= MAX_REQUESTS_PER_DAY) return res.status(429).json({ error: 'Za dużo zmian zdjęcia dzisiaj. Spróbuj jutro.', code: 'LIMIT' });

            // poprzednia oczekująca prośba zostaje zastąpiona nową
            const old = await AvatarRequest.find({ userKey, status: 'pending' });
            for (const o of old) {
                await AvatarRequest.updateOne({ _id: o._id, status: 'pending' }, { $set: { status: 'replaced', decidedAt: new Date() } });
                editRequestMessage(o, '⏭️ ZASTĄPIONE NOWSZYM ZDJĘCIEM', 0x777777);
            }

            const reqDoc = await new AvatarRequest({ userKey, username: user.username, data: buf, mime: MIMES[kind] }).save();
            try { await sendRequestToDiscord(reqDoc, user); }
            catch (e) {
                console.error('[profilowe] wysyłka na Discord:', e.message);
                await AvatarRequest.updateOne({ _id: reqDoc._id }, { $set: { status: 'replaced' } });
                return res.status(503).json({ error: 'Nie udało się wysłać zdjęcia do weryfikacji. Spróbuj za kilka minut.', code: 'BOT_DOWN' });
            }
            res.json({ success: true, pending: true });
        } catch (e) { console.error('[profilowe] upload:', e.message); res.status(500).json({ error: 'Błąd serwera.' }); }
    });

    // 2) stan profilowego gracza + decyzja, której jeszcze nie widział (adres chroniony sesją)
    app.get('/api/avatar-status/:username', async (req, res) => {
        try {
            const user = await findUserCI(String(req.params.username || ''));
            if (!user) return res.status(404).json({ error: 'Brak użytkownika.' });
            const userKey = keyOf(user.username);
            const [av, pending] = await Promise.all([
                Avatar.findOne({ userKey }).select('v').lean(),
                AvatarRequest.exists({ userKey, status: 'pending' })
            ]);
            res.json({ v: av ? av.v : 0, pending: !!pending, notice: user.avatarNotice || null });
        } catch (e) { console.error('[profilowe] status:', e.message); res.status(500).json({ error: 'Błąd serwera.' }); }
    });

    // 3) gracz kliknął OK na okienku z decyzją
    app.post('/api/avatar/notice-seen', async (req, res) => {
        try {
            const user = await findUserCI(String(req.body.username || ''));
            if (!user) return res.status(404).json({ error: 'Brak użytkownika.' });
            await User.updateOne({ _id: user._id }, { $set: { avatarNotice: null } });
            res.json({ success: true });
        } catch (e) { res.status(500).json({ error: 'Błąd serwera.' }); }
    });

    // 4) którzy gracze z listy mają profilowe (publiczne: ranking, czat, pasek aktywności)
    app.get('/api/avatars', async (req, res) => {
        try {
            const keys = String(req.query.u || '').split(',').map(keyOf).filter(Boolean).slice(0, 100);
            if (!keys.length) return res.json({});
            const list = await Avatar.find({ userKey: { $in: keys } }).select('userKey v').lean();
            const out = {}; list.forEach(a => { out[a.userKey] = a.v; });
            res.set('Cache-Control', 'public, max-age=60');
            res.json(out);
        } catch (e) { res.json({}); }
    });

    // 5) sam obrazek; adres ma wersję (?v=), więc przeglądarka może go trzymać długo
    app.get('/api/avatar/:username', async (req, res) => {
        try {
            const av = await Avatar.findOne({ userKey: keyOf(req.params.username) }).lean();
            if (!av || !av.data) { res.set('Cache-Control', 'public, max-age=60'); return res.status(404).end(); }
            res.set('Content-Type', av.mime || 'image/jpeg');
            res.set('Cache-Control', req.query.v ? 'public, max-age=31536000, immutable' : 'public, max-age=60');
            res.set('X-Content-Type-Options', 'nosniff');
            res.send(av.data.buffer ? Buffer.from(av.data.buffer) : av.data);
        } catch (e) { res.status(404).end(); }
    });
}

// przyciski na Discordzie: avatar_ok_<id> / avatar_no_<id>
async function handleButton(interaction) {
    const isAdmin = (interaction.member && interaction.member.permissions && interaction.member.permissions.has('Administrator')) || interaction.user.id === ADMIN_DISCORD_ID;
    if (!isAdmin) return interaction.reply({ content: '❌ Brak uprawnień!', flags: MessageFlags.Ephemeral });
    const [, action, id] = interaction.customId.split('_');
    if (action !== 'ok' && action !== 'no') return;
    const approve = action === 'ok';

    const reqDoc = await AvatarRequest.findOneAndUpdate(
        { _id: id, status: 'pending' },
        { $set: { status: approve ? 'approved' : 'rejected', decidedAt: new Date(), decidedBy: interaction.user.username } },
        { new: true }
    );
    if (!reqDoc) return interaction.reply({ content: '⚠️ To zdjęcie zostało już sprawdzone albo zastąpione nowszym.', flags: MessageFlags.Ephemeral });

    if (approve) {
        await Avatar.findOneAndUpdate(
            { userKey: reqDoc.userKey },
            { $set: { username: reqDoc.username, data: reqDoc.data, mime: reqDoc.mime, v: Date.now(), updatedAt: new Date() } },
            { upsert: true }
        );
    }
    // zdjęcie siedzi już w Avatar (albo zostało odrzucone) - kopię z prośby czyścimy, żeby baza nie puchła
    await AvatarRequest.updateOne({ _id: reqDoc._id }, { $unset: { data: 1 } });
    if (models && models.User) await models.User.updateOne({ username: reqDoc.username }, { $set: { avatarNotice: approve ? 'approved' : 'rejected' } });
    await notify(reqDoc.username, approve ? 'avatar_approved' : 'avatar_rejected', {});

    const embed = interaction.message.embeds[0] ? interaction.message.embeds[0].data : {};
    await interaction.update({
        embeds: [{ ...embed, title: approve ? '✅ PROFILOWE ZAAKCEPTOWANE' : '❌ PROFILOWE ODRZUCONE', color: approve ? 0x00FFAA : 0xFF3333, footer: { text: `Sprawdził(a): ${interaction.user.username}` } }],
        components: []
    }).catch(() => {});
}

function initDiscord(client) {
    discordClient = client;
    client.on('interactionCreate', async interaction => {
        if (!interaction.isButton() || !String(interaction.customId || '').startsWith('avatar_')) return;
        try { await handleButton(interaction); }
        catch (e) {
            console.error('[profilowe] przycisk:', e.message);
            const msg = '❌ Błąd: ' + e.message;
            if (interaction.deferred || interaction.replied) interaction.editReply(msg).catch(() => {}); else interaction.reply({ content: msg, flags: MessageFlags.Ephemeral }).catch(() => {});
        }
    });
}

module.exports = { Avatar, AvatarRequest, registerAvatarRoutes, initDiscord };
