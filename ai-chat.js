// =================== CZAT AI (pomocnik RBX Rewards, Google Gemini - darmowy pakiet) ===================
// Zakładka "Czat AI": AI odpowiada na pytania o RBX Rewards i zna dane zalogowanego gracza
// (saldo, zarobki, cofnięcia, wypłaty BEZ numerów, pakiety, cele, poziom, koło fortuny, polecenia).
// Tylko dla zalogowanych, limit wiadomości dziennie na gracza. Klucz w zmiennej na Renderze: GEMINI_API_KEY.
// Przycisk "Zgłoś adminom" zakłada prywatny kanał (ticket AI) w kategorii AI_TICKET_CATEGORY_ID z całą rozmową.
// Przycisk "🌐 Przetłumacz" w ticketach (support i AI) tłumaczy cały ticket na polski - widzi to tylko klikający admin.
const mongoose = require('mongoose');
const { ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType, PermissionFlagsBits, OverwriteType, MessageFlags } = require('discord.js');

const DAILY_LIMIT = 20;            // wiadomości na gracza dziennie
const MAX_MSG_LEN = 500;           // max długość jednej wiadomości gracza
const MAX_HISTORY = 10;            // ile ostatnich wiadomości wysyłamy do AI (kontekst rozmowy)
const API = 'https://generativelanguage.googleapis.com/v1beta';

// Discord
const GUILD_ID = '1543214998812102718';
const AI_TICKET_CATEGORY_ID = '1586378189301616704';            // kategoria na tickety z czatu AI
const STAFF_ROLE_IDS = ['1548633150870261791', '1548633079898316800']; // administracja, właściciel
const OWNER_DISCORD_ID = '398911896893521921';
const AI_TICKET_DELETE_AFTER_MS = 60 * 60 * 1000;               // kanał rozwiązanego ticketu AI znika po godzinie
const AI_TICKETS_PER_DAY = 3;                                   // max zgłoszeń z czatu AI dziennie na gracza

const apiKey = () => process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || process.env.GEMINI_KEY || process.env.GOOGLE_GEMINI_API_KEY || '';
const polandDay = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Warsaw' });
const plDate = d => d ? new Date(d).toLocaleString('pl-PL', { timeZone: 'Europe/Warsaw', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-';
const keyOf = u => String(u || '').trim().toLowerCase();
const r2 = v => Math.round((Number(v) || 0) * 100) / 100;

const AiUsageSchema = new mongoose.Schema({ userKey: String, day: String, count: { type: Number, default: 0 } });
AiUsageSchema.index({ userKey: 1, day: 1 }, { unique: true });
const AiUsage = mongoose.models.AiUsage || mongoose.model('AiUsage', AiUsageSchema);

const AiTicketSchema = new mongoose.Schema({
    username: String, discordId: String, number: Number, day: String, channelId: { type: String, default: null },
    status: { type: String, default: 'open' }, // open | resolved | deleted | failed
    resolvedBy: { type: String, default: '' }, deleteAt: { type: Date, default: null }, createdAt: { type: Date, default: Date.now }
});
AiTicketSchema.index({ username: 1, status: 1 });
AiTicketSchema.index({ status: 1, deleteAt: 1 });
const AiTicket = mongoose.models.AiTicket || mongoose.model('AiTicket', AiTicketSchema);

const LANG_NAMES = { en: 'English', pl: 'Polish', de: 'German', ru: 'Russian', kk: 'Kazakh (Cyrillic script)' };

// wiedza o stronie - AI odpowiada tylko na tej podstawie
const SYSTEM_PROMPT = `You are the friendly assistant of RBX Rewards (rbx-rewards.pl), a rewards website where players earn points for surveys and tasks.
Answer ONLY questions about RBX Rewards, how to use it and the player's own account. If someone asks about something unrelated, politely say you can only help with RBX Rewards.
Keep answers short (max ~6 sentences), clear and friendly. Use simple language. Never invent features, numbers or promises that are not listed below or in the PLAYER DATA.
Formatting: you may use **bold** and simple lists where each item starts with "- ". No headings, tables, code or markdown links.

FACTS ABOUT RBX REWARDS:
- Players earn R$ points by completing surveys and tasks from partners: CPX Research (paid surveys, most offers), TheoremReach (short surveys) and TimeWall (tasks, surveys, app tests; our top pick). Points are added after the partner confirms the task, usually within minutes, sometimes later.
- Partners can later reject a task (random answers, answering too fast, VPN, multiple accounts). Then the points and the related referral bonus are deducted (negative entries in the history). Every change is visible in the account history.
- R$ points are our own loyalty points, NOT Robux. RBX Rewards is not affiliated with Roblox Corporation.
- Rate: 1 R$ = $0.025. Minimum payout: 1 R$. Payouts go to Revolut (player gives their Revtag, it is locked to the account after the first payout). Players from Poland can also use BLIK transfer to a phone number (paid in PLN). Every payout is checked manually by the team, so it is not instant. Payout methods depend on the country chosen at registration. Changing a locked Revtag/BLIK number or the country is only possible through Support.
- Bundles: players can spend R$ on game bundles: Robux packs, War Thunder Golden Eagles gifts and Star Stable Star Coins gift cards. You pick a bundle and fill its progress bar with R$; when fully paid, the team delivers it. Prices include an activation fee. Some bundles may be unavailable in some countries.
- Goals: players can set savings goals in the Goals tab; new earnings fill them automatically.
- Referrals: each player has a referral link/code. The inviter gets an extra 15% of everything the invited friend earns, for life.
- Wheel of Fortune: earn at least 4.50 R$ from quests (surveys/tasks) in a day (Polish time) to unlock a spin; after spinning there is a 24h cooldown. Levels: every 1 R$ earned from quests gives 100 XP; level rewards in R$ must be claimed in the Levels tab. Promo codes can be redeemed in the Promo Codes tab (codes are posted on our Discord).
- Login: nickname + own 6-digit PIN. We never ask for a Roblox password. Forgot PIN -> contact us on Discord or rbxrewards.kontakt@gmail.com.
- Settings tab: connect Discord, change profile picture (checked by admins before it is visible; only your own photo, nothing vulgar or offensive), request a name change (approved by admins; the referral link changes too), light/dark mode. Currency selector next to the language (USD, PLN, EUR, NOK, KZT) only changes how amounts are displayed. Currency calculator tab converts R$ and currencies.
- Support: tickets on our Discord server (connect Discord in the Support tab, then create a ticket). Below this chat there is also a "report to admins" button that sends this conversation to the admins on Discord. Discord: discord.gg/ca8a9e33ke. E-mail: rbxrewards.kontakt@gmail.com.

RULES:
- You can READ the player's data below, but you cannot change anything (balance, payouts, bundles, bans). For problems that need an admin, tell the player to use the "report to admins" button below the chat or create a ticket in the Support tab.
- Use the PLAYER DATA only when it helps answer. Do the math for the player (e.g. how many R$ are missing for a bundle, the wheel or the next level) using the numbers given.
- Never ask for or accept PINs, passwords or private data. If someone shares them, tell them not to.
- Never promise that a payout, task or request will be approved, or when.
- Do not help with cheating, VPNs, multiple accounts or getting around rules.`;

let chosenModel = null, modelAt = 0;
async function pickModel() {
    if (process.env.GEMINI_MODEL) return process.env.GEMINI_MODEL;
    if (chosenModel && Date.now() - modelAt < 24 * 3600 * 1000) return chosenModel;
    const r = await fetch(`${API}/models?pageSize=200`, { headers: { 'x-goog-api-key': apiKey() } });
    if (!r.ok) throw new Error('lista modeli HTTP ' + r.status);
    const d = await r.json();
    const ok = (d.models || [])
        .filter(m => (m.supportedGenerationMethods || []).includes('generateContent'))
        .map(m => String(m.name || '').replace(/^models\//, ''))
        .filter(n => /flash/i.test(n) && !/(preview|exp|image|tts|live|audio|thinking|embedding|8b)/i.test(n));
    // najpierw "flash-lite" (zwykle większe darmowe limity), potem "flash"; nowsze wersje przed starszymi
    const ver = n => { const m = /gemini-(\d+(?:\.\d+)?)/.exec(n); return m ? parseFloat(m[1]) : 0; };
    ok.sort((a, b) => (/lite/.test(b) - /lite/.test(a)) || (ver(b) - ver(a)) || (a.length - b.length));
    if (!ok.length) throw new Error('brak pasującego modelu flash');
    chosenModel = ok[0]; modelAt = Date.now();
    console.log('[czat AI] wybrany model:', chosenModel);
    return chosenModel;
}

// zapytanie do Gemini: system = instrukcja, contents = [{role:'user'|'model', parts:[{text}]}]
async function gemini(system, contents, maxTokens) {
    const model = await pickModel();
    const r = await fetch(`${API}/models/${encodeURIComponent(model)}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey() },
        body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents, generationConfig: { temperature: 0.4, maxOutputTokens: maxTokens || 700 } })
    });
    if (r.status === 429) { const e = new Error('limit Google'); e.code = 'QUOTA'; throw e; }
    if (r.status === 404) { chosenModel = null; }
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error('Gemini HTTP ' + r.status + ' ' + (d.error && d.error.message ? d.error.message : ''));
    const cand = d.candidates && d.candidates[0];
    const text = cand && cand.content && (cand.content.parts || []).map(p => p.text || '').join('').trim();
    if (!text) { const e = new Error('pusta odpowiedź (' + (cand && cand.finishReason) + ')'); e.code = 'EMPTY'; throw e; }
    return text;
}

// ---------- dane gracza dla AI (bez numerów Revolut/BLIK, bez PIN-u) ----------
const PAYOUT_STATUS = { 'Pending Manual': 'waiting for manual check by the team', 'Completed': 'sent / completed', 'Rejected': 'rejected (R$ returned)', 'Refunded': 'rejected (R$ returned)' };
async function playerContext(user, deps) {
    const { Earning, Payout, Bundle, getPolandMidnight, LEVEL_THRESHOLDS } = deps;
    const name = user.username;
    const [earnings, payouts, bundles, todayAgg] = await Promise.all([
        Earning.find({ username: name }).sort({ createdAt: -1 }).limit(12).lean(),
        Payout.find({ username: name }).sort({ createdAt: -1 }).limit(5).lean(),
        Bundle.find({ username: name }).sort({ createdAt: -1 }).limit(6).lean(),
        Earning.aggregate([{ $match: { username: name, source: 'Survey', createdAt: { $gte: getPolandMidnight() } } }, { $group: { _id: null, t: { $sum: '$amount' } } }])
    ]);
    const xp = user.xp || 0;
    const lv = Object.keys(LEVEL_THRESHOLDS || {}).map(Number).sort((a, b) => a - b);
    const level = lv.filter(l => xp >= LEVEL_THRESHOLDS[l].xp).pop() || 0;
    const next = lv.find(l => xp < LEVEL_THRESHOLDS[l].xp);
    const claimable = lv.filter(l => xp >= LEVEL_THRESHOLDS[l].xp && !(user.claimedLevels || []).includes(l));
    const today = r2(todayAgg[0] ? todayAgg[0].t : 0);
    const nextSpin = user.lastWheelSpin ? new Date(new Date(user.lastWheelSpin).getTime() + 24 * 3600 * 1000) : null;
    const cooldown = nextSpin && nextSpin > new Date();
    const lines = [
        `Current date/time (Poland): ${plDate(new Date())}`,
        `Nickname: ${name}`,
        `Balance: ${r2(user.points)} R$ (= $${r2((user.points || 0) * 0.025)})`,
        `Country: ${user.country || 'not chosen'}`,
        `Revolut Revtag linked: ${user.linkedPayPal && String(user.linkedPayPal).startsWith('@') ? 'yes' : 'no'}; BLIK phone linked: ${user.linkedBlik ? 'yes' : 'no'} (numbers hidden on purpose, never ask for them)`,
        `Payouts blocked by admin: ${user.payoutBlocked ? 'YES (player must contact Support)' : 'no'}`,
        `Discord connected: ${user.discordLinkedId ? 'yes' : 'no'}`,
        `XP: ${Math.round(xp)}, level: ${level}` + (next ? `, next level ${next} at ${LEVEL_THRESHOLDS[next].xp} XP (missing ${Math.round(LEVEL_THRESHOLDS[next].xp - xp)} XP = ${r2((LEVEL_THRESHOLDS[next].xp - xp) / 100)} R$ from quests, reward ${LEVEL_THRESHOLDS[next].reward} R$)` : ', max level reached') + (claimable.length ? `. UNCLAIMED level rewards: ${claimable.join(', ')} (claim in Levels tab)` : ''),
        `Wheel of Fortune: earned today from quests ${today} / 4.50 R$` + (today >= 4.5 ? ' (unlocked)' : ` (missing ${r2(4.5 - today)} R$)`) + (cooldown ? `; on cooldown after last spin until ${plDate(nextSpin)}` : (user.lastWheelSpin ? '; no cooldown now' : '; never spun')) + `; streak ${user.wheelStreak || 0}`,
        `Invited friends (referrals): ${(user.referredUsers || []).length}` + (user.referredBy ? `; was invited by ${user.referredBy}` : ''),
        `Active goals: ` + ((user.goals || []).filter(g => g.status === 'active').map(g => `"${String(g.title || '').slice(0, 40)}" ${r2(g.current)}/${r2(g.target)} R$`).join('; ') || 'none'),
        `Bundles (newest first): ` + (bundles.map(b => `${String(b.title || '').slice(0, 50)} [${b.status === 'filling' ? `filling ${r2(b.depositedC / 100)}/${r2(b.priceC / 100)} R$, missing ${r2((b.priceC - b.depositedC) / 100)} R$` : b.status === 'paid' ? 'fully paid, waiting for delivery by the team' : b.status}] (${plDate(b.createdAt)})`).join('; ') || 'none'),
        `Recent payouts: ` + (payouts.map(p => `${r2(p.pointsWithdrawn)} R$ ($${r2(p.usdAmount)}${p.plnAmount ? `, ${r2(p.plnAmount)} PLN` : ''}) via ${p.payoutMethod || 'Revolut'}, status: ${PAYOUT_STATUS[p.status] || p.status}, requested ${plDate(p.createdAt)}${p.resolvedAt ? `, decided ${plDate(p.resolvedAt)}` : ''}`).join('; ') || 'none'),
        `Recent history (newest first; negative = deducted): ` + (earnings.map(e => `${e.amount > 0 ? '+' : ''}${r2(e.amount)} R$ ${e.source}${e.details ? ' (' + String(e.details).slice(0, 60) + ')' : ''} ${plDate(e.createdAt)}`).join('; ') || 'none')
    ];
    return lines.join('\n');
}

// ---------- Discord: tickety AI + tłumacz ----------
let client = null;
const isStaff = interaction => {
    if (interaction.user && interaction.user.id === OWNER_DISCORD_ID) return true;
    const roles = interaction.member && interaction.member.roles;
    if (!roles) return false;
    if (roles.cache) return STAFF_ROLE_IDS.some(id => roles.cache.has(id));
    if (Array.isArray(roles)) return STAFF_ROLE_IDS.some(id => roles.includes(id));
    return false;
};
const translateButton = () => new ButtonBuilder().setCustomId('tr_ticket').setLabel('🌐 Przetłumacz').setStyle(ButtonStyle.Secondary);
const aiResolveRow = id => new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId(`aitk_resolve_${id}`).setLabel('✅ Resolved').setStyle(ButtonStyle.Success), translateButton());

// dzieli długi tekst na kawałki do `size` znaków (limit wiadomości Discorda)
function chunks(text, size) {
    const out = []; let cur = '';
    for (const line of String(text).split('\n')) {
        let l = line;
        while (l.length > size) { if (cur) { out.push(cur); cur = ''; } out.push(l.slice(0, size)); l = l.slice(size); }
        if (cur && (cur + '\n' + l).length > size) { out.push(cur); cur = l; } else cur = cur ? cur + '\n' + l : l;
    }
    if (cur) out.push(cur);
    return out;
}

async function guild() { return client.guilds.cache.get(GUILD_ID) || await client.guilds.fetch(GUILD_ID); }

function initDiscord(discordClient) {
    client = discordClient;

    client.on('interactionCreate', async interaction => {
        if (!interaction.isButton()) return;
        const cid = interaction.customId || '';
        if (cid !== 'tr_ticket' && !cid.startsWith('aitk_')) return;
        if (!isStaff(interaction)) return interaction.reply({ content: '❌ Only the staff can click this.', flags: MessageFlags.Ephemeral }).catch(() => {});
        try {
            // ---- tłumaczenie całego ticketu na polski (widzi tylko klikający admin) ----
            if (cid === 'tr_ticket') {
                if (!apiKey()) return interaction.reply({ content: '❌ Brak klucza Gemini.', flags: MessageFlags.Ephemeral });
                await interaction.deferReply({ flags: MessageFlags.Ephemeral });
                const msgs = await interaction.channel.messages.fetch({ limit: 100 });
                const list = [...msgs.values()].reverse()
                    .filter(m => (m.content || '').trim())
                    .filter(m => !(m.author.bot && /^(✅ Ticket resolved|♻️ Ticket reopened|👆 Admins:|🔒 This player)/.test(m.content)))
                    .map(m => `[${m.member ? m.member.displayName : m.author.username}${m.author.bot ? ' (bot)' : ''}]: ${m.content}`);
                if (!list.length) return interaction.editReply('Brak wiadomości do przetłumaczenia.');
                const out = await gemini('You translate Discord support tickets for the admins of a Polish website. Translate every message into Polish. Keep the format "[name]: text", one line per message, keep names, numbers, nicknames, mentions and emojis unchanged. If a message is already in Polish, copy it unchanged. Output only the translation.',
                    [{ role: 'user', parts: [{ text: list.join('\n').slice(-12000) }] }], 3000);
                const parts = chunks('🌐 **Tłumaczenie ticketu (PL):**\n' + out, 1900);
                await interaction.editReply({ content: parts[0], allowedMentions: { parse: [] } });
                for (const p of parts.slice(1, 8)) await interaction.followUp({ content: p, flags: MessageFlags.Ephemeral, allowedMentions: { parse: [] } });
                return;
            }
            // ---- rozwiąż / przywróć ticket AI ----
            const isResolve = cid.startsWith('aitk_resolve_');
            const id = cid.replace(/^aitk_(resolve|restore)_/, '');
            if (isResolve) {
                const deleteAt = new Date(Date.now() + AI_TICKET_DELETE_AFTER_MS);
                const t = await AiTicket.findOneAndUpdate({ _id: id, status: 'open' }, { $set: { status: 'resolved', resolvedBy: interaction.user.id, deleteAt } }, { new: true });
                if (!t) return interaction.reply({ content: '⚠️ Ten ticket jest już rozwiązany.', flags: MessageFlags.Ephemeral });
                await interaction.update({ components: [new ActionRowBuilder().addComponents(translateButton())] }).catch(() => {});
                await interaction.channel.send({
                    content: `✅ Ticket resolved by <@${interaction.user.id}>.\n🗑️ This channel will be deleted <t:${Math.floor(deleteAt.getTime() / 1000)}:R>.`,
                    components: [new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId(`aitk_restore_${t._id}`).setLabel('♻️ Reopen').setStyle(ButtonStyle.Secondary))],
                    allowedMentions: { parse: [] }
                });
            } else {
                const t = await AiTicket.findOneAndUpdate({ _id: id, status: 'resolved' }, { $set: { status: 'open', resolvedBy: '', deleteAt: null } }, { new: true });
                if (!t) return interaction.reply({ content: '⚠️ Tego ticketu nie da się już przywrócić.', flags: MessageFlags.Ephemeral });
                await interaction.update({ content: `${interaction.message.content}\n♻️ Reopened by <@${interaction.user.id}>.`, components: [], allowedMentions: { parse: [] } }).catch(() => {});
                await interaction.channel.send({ content: `♻️ Ticket reopened. This channel won't be deleted.`, components: [aiResolveRow(t._id)], allowedMentions: { parse: [] } });
            }
        } catch (err) {
            console.error('[czat AI] przycisk:', err.message);
            const msg = err.code === 'QUOTA' ? '⚠️ Limit Gemini wyczerpany, spróbuj później.' : '❌ Something went wrong. Please try again.';
            if (interaction.deferred) interaction.editReply(msg).catch(() => {});
            else if (!interaction.replied) interaction.reply({ content: msg, flags: MessageFlags.Ephemeral }).catch(() => {});
        }
    });

    client.on('channelDelete', channel => {
        AiTicket.updateMany({ channelId: channel.id, status: { $in: ['open', 'resolved'] } }, { $set: { status: 'deleted' } }).catch(() => {});
    });

    // co minutę usuwamy kanały rozwiązanych ticketów AI, którym minęła godzina (termin w bazie - restart go nie gubi)
    setInterval(async () => {
        try {
            const due = await AiTicket.find({ status: 'resolved', deleteAt: { $lte: new Date() } }).limit(20);
            for (const t of due) {
                const claimed = await AiTicket.findOneAndUpdate({ _id: t._id, status: 'resolved' }, { $set: { status: 'deleted' } });
                if (!claimed || !t.channelId) continue;
                try {
                    const ch = await client.channels.fetch(t.channelId).catch(e => { if (e && e.code === 10003) return null; throw e; });
                    if (ch) await ch.delete('Ticket AI rozwiązany godzinę temu');
                } catch (e) { console.error('[czat AI] usuwanie kanału:', e.message); }
            }
        } catch (e) { console.error('[czat AI] sprzątanie ticketów:', e.message); }
    }, 60 * 1000).unref();
}

async function createAiTicketChannel(user, ticket, transcript) {
    if (!client || !client.isReady || !client.isReady()) { const e = new Error('bot niegotowy'); e.code = 'BOT_DOWN'; throw e; }
    const g = await guild();
    try { await g.members.fetch({ user: String(user.discordLinkedId), force: true }); }
    catch (e) { if (e && (e.code === 10007 || e.code === 10013)) { const er = new Error('nie ma na serwerze'); er.code = 'NOT_MEMBER'; throw er; } throw e; }
    const nick = String(user.username || '').toLowerCase().replace(/[^a-z0-9_-]/g, '') || 'player';
    const P = PermissionFlagsBits;
    const channel = await g.channels.create({
        name: `ai${String(ticket.number).padStart(4, '0')}-${nick}`.slice(0, 100),
        type: ChannelType.GuildText,
        parent: AI_TICKET_CATEGORY_ID,
        topic: `RBX Rewards AI chat report • player: ${user.username}`,
        reason: 'Zgłoszenie z czatu AI',
        permissionOverwrites: [
            { id: g.id, type: OverwriteType.Role, deny: [P.ViewChannel] },
            { id: client.user.id, type: OverwriteType.Member, allow: [P.ViewChannel, P.SendMessages, P.ReadMessageHistory, P.EmbedLinks, P.AttachFiles, P.ManageChannels] },
            { id: OWNER_DISCORD_ID, type: OverwriteType.Member, allow: [P.ViewChannel, P.SendMessages, P.ReadMessageHistory, P.EmbedLinks, P.AttachFiles] },
            ...STAFF_ROLE_IDS.map(id => ({ id, type: OverwriteType.Role, allow: [P.ViewChannel, P.SendMessages, P.ReadMessageHistory, P.EmbedLinks, P.AttachFiles] })),
            { id: String(user.discordLinkedId), type: OverwriteType.Member, allow: [P.ViewChannel, P.SendMessages, P.ReadMessageHistory, P.AttachFiles] }
        ]
    });
    try {
        await channel.send({
            content: `🤖 **AI chat report** • **User** <@${user.discordLinkedId}> / **${user.username}** (${user.country || '?'})\nThe player was not happy with the AI answer and sent the conversation to the admins.\n**Conversation:**`,
            allowedMentions: { users: [String(user.discordLinkedId)] }
        });
        for (const p of chunks(transcript, 1900).slice(0, 10)) await channel.send({ content: p, allowedMentions: { parse: [] } });
        await channel.send({ content: '👆 Admins: answer the player here.', components: [aiResolveRow(ticket._id)], allowedMentions: { parse: [] } });
    } catch (e) {
        await channel.delete('Nie udało się wysłać zgłoszenia').catch(() => {});
        throw e;
    }
    return channel;
}

// ---------- trasy ----------
function registerAiChatRoutes(app, deps) {
    const { findUserCI } = deps;
    if (!apiKey()) console.log('[czat AI] brak klucza GEMINI_API_KEY - czat wyłączony');

    // stan: ile wiadomości zostało dzisiaj (adres chroniony sesją)
    app.get('/api/ai-chat-status/:username', async (req, res) => {
        try {
            const user = await findUserCI(String(req.params.username || ''));
            if (!user) return res.status(404).json({ error: 'Brak użytkownika.' });
            const u = await AiUsage.findOne({ userKey: keyOf(user.username), day: polandDay() }).lean();
            res.json({ enabled: !!apiKey(), used: u ? u.count : 0, limit: DAILY_LIMIT, discord: !!user.discordLinkedId });
        } catch (e) { res.status(500).json({ error: 'Błąd serwera.' }); }
    });

    // wiadomość do AI (adres chroniony sesją)
    const busy = new Set();
    app.post('/api/ai-chat', async (req, res) => {
        if (!apiKey()) return res.status(503).json({ error: 'Czat AI jest wyłączony.', code: 'OFF' });
        let lockKey = '';
        try {
            const user = await findUserCI(String(req.body.username || ''));
            if (!user) return res.status(404).json({ error: 'Brak użytkownika.' });
            const lang = LANG_NAMES[req.body.lang] ? req.body.lang : 'en';
            const raw = Array.isArray(req.body.messages) ? req.body.messages : [];
            const history = raw.slice(-MAX_HISTORY).map(m => ({ role: m && m.role === 'ai' ? 'ai' : 'user', text: String((m && m.text) || '').slice(0, m && m.role === 'ai' ? 2000 : MAX_MSG_LEN).trim() })).filter(m => m.text);
            while (history.length && history[0].role !== 'user') history.shift(); // rozmowa musi zaczynać się od gracza
            const last = history[history.length - 1];
            if (!last || last.role !== 'user') return res.status(400).json({ error: 'Pusta wiadomość.', code: 'EMPTY_MSG' });

            lockKey = keyOf(user.username);
            if (busy.has(lockKey)) return res.status(429).json({ error: 'Poczekaj na odpowiedź.', code: 'BUSY' });
            busy.add(lockKey);

            const day = polandDay();
            const usage = await AiUsage.findOne({ userKey: lockKey, day }).lean();
            if (usage && usage.count >= DAILY_LIMIT) return res.status(429).json({ error: 'Dzienny limit wiadomości wykorzystany.', code: 'LIMIT', used: usage.count, limit: DAILY_LIMIT });

            let ctx = '';
            try { ctx = await playerContext(user, deps); } catch (e) { console.error('[czat AI] dane gracza:', e.message); ctx = 'Player data is temporarily unavailable.'; }
            const system = SYSTEM_PROMPT + `\n\nPLAYER DATA (the logged-in player you are talking to; do not say you got it as a list):\n${ctx}\n\nAlways reply in ${LANG_NAMES[lang]} unless the player clearly writes in another language.`;
            const reply = await gemini(system, history.map(m => ({ role: m.role === 'ai' ? 'model' : 'user', parts: [{ text: m.text }] })), 700);
            const upd = await AiUsage.findOneAndUpdate({ userKey: lockKey, day }, { $inc: { count: 1 } }, { upsert: true, new: true });
            res.json({ success: true, reply, used: upd.count, limit: DAILY_LIMIT });
        } catch (e) {
            if (e.code === 'QUOTA') return res.status(503).json({ error: 'Czat AI jest chwilowo przeciążony.', code: 'QUOTA' });
            console.error('[czat AI]', e.message);
            res.status(502).json({ error: 'Czat AI nie odpowiedział.', code: 'FAIL' });
        } finally { if (lockKey) busy.delete(lockKey); }
    });

    // zgłoszenie rozmowy adminom -> prywatny kanał na Discordzie (adres chroniony sesją)
    const ticketBusy = new Set();
    app.post('/api/ai-chat/ticket', async (req, res) => {
        let lockKey = '';
        try {
            const user = await findUserCI(String(req.body.username || ''));
            if (!user) return res.status(404).json({ error: 'Brak użytkownika.' });
            if (!user.discordLinkedId) return res.status(400).json({ error: 'Najpierw połącz konto z Discordem.', code: 'NO_DISCORD' });
            const raw = Array.isArray(req.body.messages) ? req.body.messages : [];
            const conv = raw.slice(-20).map(m => ({ role: m && m.role === 'ai' ? 'ai' : 'user', text: String((m && m.text) || '').slice(0, 2000).trim() })).filter(m => m.text);
            if (!conv.some(m => m.role === 'ai')) return res.status(400).json({ error: 'Brak rozmowy do zgłoszenia.', code: 'EMPTY' });

            lockKey = keyOf(user.username);
            if (ticketBusy.has(lockKey)) return res.status(429).json({ error: 'Poczekaj chwilę.', code: 'BUSY' });
            ticketBusy.add(lockKey);

            const open = await AiTicket.findOne({ username: user.username, status: 'open' }).lean();
            if (open) return res.status(400).json({ error: 'Masz już otwarte zgłoszenie z czatu AI.', code: 'OPEN', channelUrl: open.channelId ? `https://discord.com/channels/${GUILD_ID}/${open.channelId}` : '' });
            const day = polandDay();
            if (await AiTicket.countDocuments({ username: user.username, day, status: { $ne: 'failed' } }) >= AI_TICKETS_PER_DAY) return res.status(429).json({ error: 'Dzienny limit zgłoszeń wykorzystany.', code: 'TLIMIT' });

            const number = (await AiTicket.countDocuments({})) + 1;
            const ticket = await new AiTicket({ username: user.username, discordId: user.discordLinkedId, number, day }).save();
            const transcript = conv.map(m => (m.role === 'ai' ? '🤖 **AI:** ' : '👤 **Player:** ') + m.text.replace(/@(everyone|here)/g, '@\u200b$1')).join('\n\n');
            let channel;
            try { channel = await createAiTicketChannel(user, ticket, transcript); }
            catch (e) {
                await AiTicket.updateOne({ _id: ticket._id }, { $set: { status: 'failed' } }).catch(() => {});
                if (e.code === 'NOT_MEMBER') return res.status(400).json({ error: 'Nie ma Cię na naszym serwerze Discord.', code: 'NOT_MEMBER' });
                if (e.code === 'BOT_DOWN') return res.status(503).json({ error: 'Bot Discord jest niedostępny.', code: 'BOT_DOWN' });
                console.error('[czat AI] tworzenie ticketu:', e.message);
                return res.status(500).json({ error: 'Nie udało się utworzyć zgłoszenia.', code: 'FAIL' });
            }
            await AiTicket.updateOne({ _id: ticket._id }, { $set: { channelId: channel.id } });
            res.json({ success: true, channelUrl: `https://discord.com/channels/${GUILD_ID}/${channel.id}` });
        } catch (e) {
            console.error('[czat AI] ticket:', e.message);
            res.status(500).json({ error: 'Błąd serwera.', code: 'FAIL' });
        } finally { if (lockKey) ticketBusy.delete(lockKey); }
    });
}

module.exports = { registerAiChatRoutes, initDiscord, translateButton, AiUsage, AiTicket };
