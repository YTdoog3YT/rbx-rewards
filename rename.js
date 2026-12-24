// =================== ZMIANA NAZWY KONTA (prośba -> Discord -> Akceptuj / Odrzuć) ===================
// Gracz wpisuje nową nazwę w Ustawieniach -> prośba leci na kanał Discord z przyciskami (tylko admini).
// Po akceptacji nazwa zmienia się WSZĘDZIE w bazie: logowanie, historia, wypłaty, pakiety, ranking, czat, tickety,
// powiadomienia, profilowe, link polecający. Zaproszeni gracze zostają przypisani do niego (pod nową nazwą),
// a stara nazwa od razu jest wolna dla innych.
// Jedna prośba naraz. Konta specjalne (odznaki na czacie, bonus właściciela) nie zmieniają nazwy przez formularz
// i nikt nie może zająć ich nazw - inaczej ktoś przejąłby odznakę admina albo mnożnik.
const mongoose = require('mongoose');
const { ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags } = require('discord.js');
const { notify, Notification } = require('./notifications');
const { CHAT_ROLES } = require('./chat-roles');
const { OWNER_BONUS_USERS } = require('./owner-bonus');

const NAME_CHANNEL_ID = '1585608448463077487';     // kanał na prośby o zmianę nazwy
const ADMIN_DISCORD_ID = '398911896893521921';
const NICK_RE = /^[A-Za-z0-9_]{3,20}$/;

const keyOf = u => String(u || '').trim().toLowerCase();
const escRe = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const ci = s => new RegExp(`^${escRe(s)}$`, 'i');
const isProtected = name => Object.prototype.hasOwnProperty.call(CHAT_ROLES, keyOf(name)) || Object.prototype.hasOwnProperty.call(OWNER_BONUS_USERS, keyOf(name));

const NameRequestSchema = new mongoose.Schema({
    userKey: String, oldName: String, newName: String,
    status: { type: String, default: 'pending' },  // pending / approved / rejected
    reason: { type: String, default: '' },          // np. "taken" gdy nazwę ktoś zajął przed akceptacją
    createdAt: { type: Date, default: Date.now }, decidedAt: { type: Date, default: null }, decidedBy: { type: String, default: '' },
    channelId: { type: String, default: '' }, messageId: { type: String, default: '' }
});
NameRequestSchema.index({ userKey: 1, status: 1 });
const NameRequest = mongoose.models.NameRequest || mongoose.model('NameRequest', NameRequestSchema);

let discordClient = null;
let M = null; // modele i funkcje z server.js

// ===================== sama zmiana nazwy w całej bazie =====================
async function renameEverywhere(oldName, newName) {
    const { User, Earning, Payout, Bundle, Ticket, Session, PromoCode } = M;
    const oldKey = keyOf(oldName), newKey = keyOf(newName);
    const model = n => mongoose.models[n];
    const steps = [];

    // 1) samo konto
    steps.push(User.updateOne({ username: ci(oldName) }, { $set: { username: newName } }));
    // 2) zaproszeni przez niego dalej są jego (link polecający = nowa nazwa)
    steps.push(User.updateMany({ referredBy: ci(oldName) }, { $set: { referredBy: newName } }));
    // 3) on na liście zaproszonych u osoby, która jego zaprosiła
    const referrers = await User.find({ referredUsers: ci(oldName) }).select('_id referredUsers').lean();
    for (const r of referrers) {
        steps.push(User.updateOne({ _id: r._id }, { $set: { referredUsers: r.referredUsers.map(u => keyOf(u) === oldKey ? newName : u) } }));
    }
    // 4) historia i wszystko, co ma pole "username"
    for (const Mdl of [Earning, Payout, Bundle, Ticket, Session, model('ChatMessage'), model('MerchOrder')]) {
        if (Mdl) steps.push(Mdl.updateMany({ username: ci(oldName) }, { $set: { username: newName } }));
    }
    // 5) kody promocyjne (zapisane małymi literami)
    steps.push(PromoCode.updateMany({ usedBy: oldKey }, { $set: { 'usedBy.$[x]': newKey } }, { arrayFilters: [{ x: oldKey }] }));
    // 6) powiadomienia, profilowe, prośby
    steps.push(Notification.updateMany({ userKey: oldKey }, { $set: { userKey: newKey } }));
    if (model('Avatar')) steps.push(model('Avatar').updateMany({ userKey: oldKey }, { $set: { userKey: newKey, username: newName } }));
    if (model('AvatarRequest')) steps.push(model('AvatarRequest').updateMany({ userKey: oldKey }, { $set: { userKey: newKey, username: newName } }));
    steps.push(NameRequest.updateMany({ userKey: oldKey }, { $set: { userKey: newKey } }));
    // 7) stare wyrównania poleceń
    if (model('ReferralFixPart')) {
        steps.push(model('ReferralFixPart').updateMany({ referrer: ci(oldName) }, { $set: { referrer: newName } }));
        steps.push(model('ReferralFixPart').updateMany({ referred: ci(oldName) }, { $set: { referred: newName } }));
    }
    await Promise.all(steps);
}

// ===================== Discord =====================
async function fetchChannel() {
    if (!discordClient || !discordClient.isReady || !discordClient.isReady()) return null;
    return discordClient.channels.cache.get(NAME_CHANNEL_ID) || await discordClient.channels.fetch(NAME_CHANNEL_ID).catch(() => null);
}

async function sendRequestToDiscord(reqDoc, user) {
    const ch = await fetchChannel();
    if (!ch) throw new Error('brak kanału zmiany nazw / bot niegotowy');
    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(`rename_ok_${reqDoc._id}`).setLabel('✅ AKCEPTUJ').setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId(`rename_no_${reqDoc._id}`).setLabel('❌ ODRZUĆ').setStyle(ButtonStyle.Danger)
    );
    const msg = await ch.send({
        embeds: [{
            title: '🔤 PROŚBA O ZMIANĘ NAZWY KONTA',
            description: `**Obecna nazwa:** \`${reqDoc.oldName}\`\n**Nowa nazwa:** \`${reqDoc.newName}\`` +
                (user && user.discordLinkedName ? `\n**Discord:** \`${user.discordLinkedName}\`` : '') +
                '\n\n*Po akceptacji nazwa zmieni się wszędzie (ranking, historia, link polecający). Stara nazwa będzie wolna dla innych.*',
            color: 0xFF9900
        }],
        components: [row]
    });
    await NameRequest.updateOne({ _id: reqDoc._id }, { $set: { channelId: ch.id, messageId: msg.id } });
}

async function handleButton(interaction) {
    const isAdmin = (interaction.member && interaction.member.permissions && interaction.member.permissions.has('Administrator')) || interaction.user.id === ADMIN_DISCORD_ID;
    if (!isAdmin) return interaction.reply({ content: '❌ Brak uprawnień!', flags: MessageFlags.Ephemeral });
    const [, action, id] = interaction.customId.split('_');
    if (action !== 'ok' && action !== 'no') return;

    const reqDoc = await NameRequest.findOne({ _id: id, status: 'pending' });
    if (!reqDoc) return interaction.reply({ content: '⚠️ Ta prośba została już rozpatrzona.', flags: MessageFlags.Ephemeral });
    const user = await M.findUserCI(reqDoc.oldName);
    const embed = interaction.message.embeds[0] ? interaction.message.embeds[0].data : {};
    const done = async (title, color, extra) => interaction.update({ embeds: [{ ...embed, title, color, footer: { text: `${extra ? extra + ' • ' : ''}Sprawdził(a): ${interaction.user.username}` } }], components: [] }).catch(() => {});

    if (!user) {
        await NameRequest.updateOne({ _id: reqDoc._id }, { $set: { status: 'rejected', reason: 'gone', decidedAt: new Date(), decidedBy: interaction.user.username } });
        return done('⚠️ KONTO NIE ISTNIEJE', 0x777777);
    }

    if (action === 'no') {
        const r = await NameRequest.updateOne({ _id: reqDoc._id, status: 'pending' }, { $set: { status: 'rejected', decidedAt: new Date(), decidedBy: interaction.user.username } });
        if (!r.modifiedCount) return interaction.reply({ content: '⚠️ Ta prośba została już rozpatrzona.', flags: MessageFlags.Ephemeral });
        await M.User.updateOne({ _id: user._id }, { $set: { nameNotice: { status: 'rejected', newName: reqDoc.newName } } });
        await notify(user.username, 'name_rejected', { newName: reqDoc.newName });
        return done('❌ ZMIANA NAZWY ODRZUCONA', 0xFF3333);
    }

    // akceptacja: jeszcze raz sprawdzamy, czy nikt nie zajął nazwy w międzyczasie
    const taken = await M.findUserCI(reqDoc.newName);
    if ((taken && String(taken._id) !== String(user._id)) || isProtected(reqDoc.newName)) {
        await NameRequest.updateOne({ _id: reqDoc._id }, { $set: { status: 'rejected', reason: 'taken', decidedAt: new Date(), decidedBy: interaction.user.username } });
        await M.User.updateOne({ _id: user._id }, { $set: { nameNotice: { status: 'taken', newName: reqDoc.newName } } });
        await notify(user.username, 'name_rejected', { newName: reqDoc.newName });
        return done('⚠️ NAZWA JUŻ ZAJĘTA - ODRZUCONO', 0x777777);
    }
    const claimed = await NameRequest.updateOne({ _id: reqDoc._id, status: 'pending' }, { $set: { status: 'approved', decidedAt: new Date(), decidedBy: interaction.user.username } });
    if (!claimed.modifiedCount) return interaction.reply({ content: '⚠️ Ta prośba została już rozpatrzona.', flags: MessageFlags.Ephemeral });

    await interaction.deferUpdate().catch(() => {});
    try {
        await renameEverywhere(user.username, reqDoc.newName);
    } catch (e) {
        console.error('[zmiana nazwy] błąd przy zmianie:', e.message);
        await NameRequest.updateOne({ _id: reqDoc._id }, { $set: { status: 'pending' } }).catch(() => {});
        return interaction.followUp({ content: '❌ Błąd przy zmianie nazwy: ' + e.message + ' (prośba wróciła do oczekujących - sprawdź bazę przed ponowną akceptacją)', flags: MessageFlags.Ephemeral }).catch(() => {});
    }
    await M.User.updateOne({ username: reqDoc.newName }, { $set: { nameNotice: { status: 'approved', newName: reqDoc.newName, oldName: user.username } } });
    await notify(reqDoc.newName, 'name_approved', { newName: reqDoc.newName, oldName: user.username });
    if (typeof M.onRenamed === 'function') { try { M.onRenamed(user.username, reqDoc.newName); } catch (e) {} }
    await interaction.editReply({ embeds: [{ ...embed, title: '✅ NAZWA ZMIENIONA', color: 0x00FFAA, footer: { text: `${user.username} → ${reqDoc.newName} • Sprawdził(a): ${interaction.user.username}` } }], components: [] }).catch(() => {});
}

function initDiscord(client) {
    discordClient = client;
    client.on('interactionCreate', async interaction => {
        if (!interaction.isButton() || !String(interaction.customId || '').startsWith('rename_')) return;
        try { await handleButton(interaction); }
        catch (e) {
            console.error('[zmiana nazwy] przycisk:', e.message);
            const msg = '❌ Błąd: ' + e.message;
            if (interaction.deferred || interaction.replied) interaction.followUp({ content: msg, flags: MessageFlags.Ephemeral }).catch(() => {});
            else interaction.reply({ content: msg, flags: MessageFlags.Ephemeral }).catch(() => {});
        }
    });
}

// ===================== strona =====================
function registerRenameRoutes(app, models) {
    M = models;

    // 1) prośba o nową nazwę (adres chroniony sesją)
    app.post('/api/name-change/request', async (req, res) => {
        try {
            const user = await M.findUserCI(String(req.body.username || ''));
            if (!user) return res.status(404).json({ error: 'Brak użytkownika.' });
            const newName = String(req.body.newName || '').trim();
            if (!NICK_RE.test(newName)) return res.status(400).json({ error: 'Nick: 3–20 znaków, tylko litery, cyfry i _.', code: 'BAD_NAME' });
            if (newName === user.username) return res.status(400).json({ error: 'To już jest nazwa Twojego konta.', code: 'SAME' });
            if (isProtected(user.username)) return res.status(403).json({ error: 'Nazwę tego konta może zmienić tylko właściciel strony.', code: 'PROTECTED' });
            if (isProtected(newName)) return res.status(409).json({ error: 'Ta nazwa jest zajęta.', code: 'TAKEN' });
            const taken = await M.findUserCI(newName);
            if (taken && String(taken._id) !== String(user._id)) return res.status(409).json({ error: 'Ta nazwa jest zajęta.', code: 'TAKEN' });
            const userKey = keyOf(user.username);
            if (await NameRequest.exists({ userKey, status: 'pending' })) return res.status(409).json({ error: 'Twoja poprzednia prośba jeszcze czeka na decyzję.', code: 'PENDING' });

            const reqDoc = await new NameRequest({ userKey, oldName: user.username, newName }).save();
            try { await sendRequestToDiscord(reqDoc, user); }
            catch (e) {
                console.error('[zmiana nazwy] wysyłka na Discord:', e.message);
                await NameRequest.deleteOne({ _id: reqDoc._id });
                return res.status(503).json({ error: 'Nie udało się wysłać prośby. Spróbuj za kilka minut.', code: 'BOT_DOWN' });
            }
            res.json({ success: true, pending: true, newName });
        } catch (e) { console.error('[zmiana nazwy] prośba:', e.message); res.status(500).json({ error: 'Błąd serwera.' }); }
    });

    // 2) stan: czy coś czeka + decyzja, której gracz jeszcze nie widział (adres chroniony sesją)
    app.get('/api/name-status/:username', async (req, res) => {
        try {
            const user = await M.findUserCI(String(req.params.username || ''));
            if (!user) return res.status(404).json({ error: 'Brak użytkownika.' });
            const pending = await NameRequest.findOne({ userKey: keyOf(user.username), status: 'pending' }).select('newName').lean();
            res.json({ username: user.username, pending: pending ? pending.newName : null, notice: user.nameNotice || null, locked: isProtected(user.username) });
        } catch (e) { console.error('[zmiana nazwy] status:', e.message); res.status(500).json({ error: 'Błąd serwera.' }); }
    });

    // 3) gracz kliknął OK na okienku z decyzją
    app.post('/api/name-change/notice-seen', async (req, res) => {
        try {
            const user = await M.findUserCI(String(req.body.username || ''));
            if (!user) return res.status(404).json({ error: 'Brak użytkownika.' });
            await M.User.updateOne({ _id: user._id }, { $set: { nameNotice: null } });
            res.json({ success: true });
        } catch (e) { res.status(500).json({ error: 'Błąd serwera.' }); }
    });
}

module.exports = { NameRequest, registerRenameRoutes, initDiscord, renameEverywhere, isProtected };
