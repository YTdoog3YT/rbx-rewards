// =================== MERCH (czapki, breloczki) ===================
// Gracz wymienia R$ na prawdziwy gadżet z logo RBX Rewards:
//  - czapka z Gelato, breloczek z Printify (print on demand, wysyłka prosto do gracza, cały świat)
//  - cena w R$ = produkt + wysyłka do kraju gracza (+ narzut MERCH_MARKUP), liczona na żywo z API dostawcy
//  - R$ schodzą od razu, zamówienie czeka na kanale adminów: ZATWIERDŹ = leci do druku, ANULUJ = zwrot R$
//  - po zatwierdzeniu publiczny wpis na kanale proof
// Klucze i ID produktów są w zmiennych środowiskowych na Renderze (opis na dole pliku).
const mongoose = require('mongoose');
const crypto = require('crypto');
const { ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags } = require('discord.js');

const KANAL_MERCH_ZATWIERDZANIE = '1583765727997993071'; // tylko admini: zamówienia z przyciskami
const KANAL_MERCH_PROOF = '1583766752230375424';         // publiczny: "xyz ordered a cap"
const ADMIN_DISCORD_ID = '398911896893521921';
const RS_USD = 0.025;      // 1 R$ = $0,025
const MERCH_MARKUP = 0;    // narzut na merch: 0 = po kosztach, 0.2 = +20%
const MAX_OPEN_ORDERS = 2; // ile niezatwierdzonych zamówień może mieć jeden gracz naraz
const QUOTE_TTL_MS = 15 * 60 * 1000;
const CONTACT_EMAIL = 'rbxrewards.kontakt@gmail.com'; // gdy gracz nie poda maila, dostawca dostaje nasz
const SITE = 'https://rbx-rewards.pl';

const PRODUCTS = {
    cap: {
        provider: 'gelato', emoji: '🧢', title: 'RBX Rewards Cap',
        file: SITE + '/merch/rbx_rewards_logo.png',
        link: 'https://dashboard.gelato.com/',
        productUid: () => String(process.env.GELATO_CAP_UID || '').trim()
    },
    keychain: {
        provider: 'printify', emoji: '🔑', title: 'RBX Rewards Keychain',
        file: SITE + '/merch/rbx_keychain_design.png', // okrągły projekt z ciemnym tłem (sublimacja nie drukuje bieli)
        link: 'https://printify.com/app/orders',
        images: ['/merch/keychain_1.jpg', '/merch/keychain_2.jpg', '/merch/keychain_3.jpg'], // zdjęcia na stronie (mockupy z Printify)
        spec: () => String(process.env.PRINTIFY_KEYCHAIN || '').trim(),          // "blueprint:provider:variant"
        costUsd: () => Number(process.env.PRINTIFY_KEYCHAIN_COST_USD || 0)       // cena produktu bez wysyłki, z katalogu Printify
    }
};

const EU = new Set(['AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE']);
const STATE_REQUIRED = new Set(['US', 'CA', 'AU']);

// --------------------------------------------------------------------------
const MerchOrderSchema = new mongoose.Schema({
    username: String, productId: String, title: String, provider: String,
    priceRs: Number, valueUsd: Number, quotedCostUsd: Number, actualCostUsd: { type: Number, default: null },
    shipmentMethodUid: { type: String, default: '' }, minDays: Number, maxDays: Number,
    address: { type: mongoose.Schema.Types.Mixed, default: {} },
    status: { type: String, default: 'pending' }, // pending | processing | approved | canceled
    providerOrderId: { type: String, default: '' }, resolvedBy: { type: String, default: '' }, resolvedAt: { type: Date, default: null },
    balanceBefore: Number, balanceAfter: Number,
    createdAt: { type: Date, default: Date.now }
});
MerchOrderSchema.index({ username: 1, status: 1 });
MerchOrderSchema.index({ status: 1, resolvedAt: 1 });
const MerchOrder = mongoose.models.MerchOrder || mongoose.model('MerchOrder', MerchOrderSchema);

// --------------------------------------------------------------------------
const round2 = v => Math.round(v * 100) / 100;
const flag = cc => /^[A-Z]{2}$/.test(cc) ? String.fromCodePoint(...[...cc].map(c => 0x1F1E6 + c.charCodeAt(0) - 65)) : '';
const productReady = id => {
    const p = PRODUCTS[id]; if (!p) return false;
    if (p.provider === 'gelato') return !!process.env.GELATO_API_KEY && !!p.productUid();
    return !!process.env.PRINTIFY_API_TOKEN && /^\d+:\d+:\d+$/.test(p.spec()) && p.costUsd() > 0;
};

async function api(url, { method = 'GET', headers = {}, body } = {}) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 25000);
    try {
        const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json', ...headers }, body: body ? JSON.stringify(body) : undefined, signal: ctrl.signal });
        const text = await res.text();
        let data = null; try { data = text ? JSON.parse(text) : {}; } catch (e) { data = { raw: text }; }
        if (!res.ok) {
            const msg = (data && (data.message || data.error || (data.errors && JSON.stringify(data.errors)))) || text;
            const err = new Error(`HTTP ${res.status}: ${String(msg).slice(0, 300)}`); err.status = res.status; throw err;
        }
        return data;
    } finally { clearTimeout(timer); }
}
const gelatoHeaders = () => ({ 'X-API-KEY': String(process.env.GELATO_API_KEY || '') });
const printifyHeaders = () => ({ Authorization: 'Bearer ' + String(process.env.PRINTIFY_API_TOKEN || ''), 'User-Agent': 'RBX-Rewards' });

// kurs USD -> PLN z NBP (tabela A), w pamięci na 3 godziny
let fx = { at: 0, rate: null, date: '' };
async function usdPln() {
    if (fx.rate && Date.now() - fx.at < 3 * 3600 * 1000) return fx;
    try {
        const d = await api('https://api.nbp.pl/api/exchangerates/rates/a/usd/?format=json');
        const r = d && d.rates && d.rates[0];
        if (r && r.mid > 0) fx = { at: Date.now(), rate: r.mid, date: r.effectiveDate || '' };
    } catch (e) { console.error('[merch] kurs NBP:', e.message); }
    return fx;
}

// ---------- Gelato ----------
const gelatoAddr = a => ({
    firstName: a.firstName, lastName: a.lastName, addressLine1: a.addressLine1, addressLine2: a.addressLine2 || '',
    city: a.city, postCode: a.postCode, state: a.state || '', country: a.country, email: a.email || CONTACT_EMAIL, phone: a.phone || ''
});
async function gelatoQuote(p, addr, ref) {
    const d = await api('https://order.gelatoapis.com/v4/orders:quote', {
        method: 'POST', headers: gelatoHeaders(),
        body: {
            orderReferenceId: ref, customerReferenceId: ref, currency: 'USD', allowMultipleQuotes: false,
            recipient: gelatoAddr(addr),
            products: [{ itemReferenceId: ref + '-1', productUid: p.productUid(), files: [{ type: 'default', url: p.file }], quantity: 1 }]
        }
    });
    const q = (d.quotes || [])[0];
    if (!q) throw new Error('Gelato nie zwróciło wyceny');
    const productUsd = (q.products || []).reduce((s, x) => s + Number(x.price || 0), 0);
    const methods = (q.shipmentMethods || []).filter(m => m.type !== 'pallet' && !m.isBusiness && Number(m.price) >= 0).sort((a, b) => a.price - b.price);
    const m = methods[0];
    if (!m) throw new Error('Gelato: brak wysyłki do tego kraju');
    if ((m.currency && m.currency !== 'USD') || ((q.products || [])[0] || {}).currency && q.products[0].currency !== 'USD') throw new Error('Gelato zwróciło inną walutę niż USD');
    return { costUsd: round2(productUsd + Number(m.price)), shipmentMethodUid: m.shipmentMethodUid, minDays: m.minDeliveryDays, maxDays: m.maxDeliveryDays };
}
async function gelatoOrder(p, order) {
    const ref = String(order._id);
    const d = await api('https://order.gelatoapis.com/v4/orders', {
        method: 'POST', headers: gelatoHeaders(),
        body: {
            orderType: 'order', orderReferenceId: ref, customerReferenceId: order.username, currency: 'USD',
            items: [{ itemReferenceId: ref + '-1', productUid: p.productUid(), files: [{ type: 'default', url: p.file }], quantity: 1 }],
            shipmentMethodUid: order.shipmentMethodUid || undefined,
            shippingAddress: gelatoAddr(order.address)
        }
    });
    return { id: String(d.id || ''), costUsd: null };
}

// ---------- Printify ----------
let printifyShop = null;
async function printifyShopId() {
    if (process.env.PRINTIFY_SHOP_ID) return String(process.env.PRINTIFY_SHOP_ID).trim();
    if (printifyShop) return printifyShop;
    const shops = await api('https://api.printify.com/v1/shops.json', { headers: printifyHeaders() });
    const list = Array.isArray(shops) ? shops : (shops.data || []);
    if (!list.length) throw new Error('Printify: brak sklepu na koncie (utwórz sklep typu API)');
    printifyShop = String(list[0].id);
    return printifyShop;
}
const printifyAddr = a => ({
    first_name: a.firstName, last_name: a.lastName, email: a.email || CONTACT_EMAIL, phone: a.phone || '',
    country: a.country, region: a.state || '', address1: a.addressLine1, address2: a.addressLine2 || '', city: a.city, zip: a.postCode
});
function printifyItem(p, withArt) {
    const [blueprint_id, print_provider_id, variant_id] = p.spec().split(':').map(Number);
    const item = { blueprint_id, print_provider_id, variant_id, quantity: 1 };
    if (withArt) item.print_areas = { front: p.file };
    return item;
}
async function printifyQuote(p, addr) {
    const shop = await printifyShopId();
    const d = await api(`https://api.printify.com/v1/shops/${shop}/orders/shipping.json`, {
        method: 'POST', headers: printifyHeaders(), body: { line_items: [printifyItem(p, false)], address_to: printifyAddr(addr) }
    });
    if (!(Number(d.standard) >= 0)) throw new Error('Printify: brak wysyłki do tego kraju');
    return { costUsd: round2(p.costUsd() + Number(d.standard) / 100), shipmentMethodUid: 'standard', minDays: null, maxDays: null };
}
async function printifyOrder(p, order) {
    const shop = await printifyShopId();
    const created = await api(`https://api.printify.com/v1/shops/${shop}/orders.json`, {
        method: 'POST', headers: printifyHeaders(),
        body: {
            external_id: String(order._id), label: `RBX ${order.username}`, line_items: [printifyItem(p, true)],
            shipping_method: 1, send_shipping_notification: false, address_to: printifyAddr(order.address)
        }
    });
    const id = String(created.id || '');
    await api(`https://api.printify.com/v1/shops/${shop}/orders/${id}/send_to_production.json`, { method: 'POST', headers: printifyHeaders(), body: {} });
    let costUsd = null;
    try {
        const o = await api(`https://api.printify.com/v1/shops/${shop}/orders/${id}.json`, { headers: printifyHeaders() });
        if (Number(o.total_price) >= 0) costUsd = round2((Number(o.total_price) + Number(o.total_shipping || 0) + Number(o.total_tax || 0)) / 100);
    } catch (e) { console.error('[merch] Printify koszt zamówienia:', e.message); }
    return { id, costUsd };
}

const quoteFor = (p, addr, ref) => p.provider === 'gelato' ? gelatoQuote(p, addr, ref) : printifyQuote(p, addr);
const placeOrder = (p, order) => p.provider === 'gelato' ? gelatoOrder(p, order) : printifyOrder(p, order);

// ---------- adres od gracza ----------
function cleanAddress(raw) {
    const s = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, max);
    const a = {
        firstName: s(raw.firstName, 25), lastName: s(raw.lastName, 25),
        addressLine1: s(raw.addressLine1, 35), addressLine2: s(raw.addressLine2, 35),
        city: s(raw.city, 30), postCode: s(raw.postCode, 15), state: s(raw.state, 30),
        country: s(raw.country, 2).toUpperCase(), email: s(raw.email, 80), phone: s(raw.phone, 25)
    };
    if (!a.firstName || !a.lastName) return { error: 'Podaj imię i nazwisko.' };
    if (!a.addressLine1 || !a.city || !a.postCode) return { error: 'Podaj ulicę, miasto i kod pocztowy.' };
    if (!/^[A-Z]{2}$/.test(a.country)) return { error: 'Wybierz kraj.' };
    if (STATE_REQUIRED.has(a.country) && !a.state) return { error: 'W tym kraju trzeba podać stan / region.' };
    if (a.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(a.email)) return { error: 'Nieprawidłowy e-mail.' };
    if (a.phone && !/^[+0-9 ()-]{5,25}$/.test(a.phone)) return { error: 'Nieprawidłowy numer telefonu.' };
    return { address: a };
}

function orderView(o) {
    return {
        id: String(o._id), productId: o.productId, title: o.title, emoji: (PRODUCTS[o.productId] || {}).emoji || '📦',
        priceRs: o.priceRs, status: o.status, country: (o.address || {}).country || '', city: (o.address || {}).city || '',
        minDays: o.minDays, maxDays: o.maxDays, createdAt: o.createdAt, resolvedAt: o.resolvedAt
    };
}

// ===================== ADRESY DLA STRONY =====================
const quotes = new Map(); // quoteId -> { username, productId, address, costUsd, valueUsd, priceRs, ..., expires }
setInterval(() => { const now = Date.now(); for (const [k, q] of quotes) if (q.expires < now) quotes.delete(k); }, 5 * 60 * 1000).unref();

let discordClient = null;

// MERCH UKRYTY: true = sklep znika ze strony i nie da się złożyć zamówienia (kod zostaje). Żeby włączyć z powrotem: false tu i w public/merch.js
const MERCH_HIDDEN = true;
const MERCH_OFF = { error: 'Merch jest chwilowo niedostępny.' };

function registerMerchRoutes(app, { User, Earning, Payout, findUserCI }) {
    app.get('/api/merch/products', (req, res) => {
        res.json({
            products: Object.entries(PRODUCTS).map(([id, p]) => ({ id, emoji: p.emoji, title: p.title, image: (p.images || [])[0] || p.file, images: p.images || [p.file], available: productReady(id) })),
            markupPct: Math.round(MERCH_MARKUP * 100), rsUsd: RS_USD
        });
    });

    app.get('/api/merch-orders/:username', async (req, res) => {
        try {
            const user = await findUserCI(String(req.params.username || ''));
            if (!user) return res.json({ orders: [] });
            const list = await MerchOrder.find({ username: user.username }).sort({ createdAt: -1 }).limit(20).lean();
            res.json({ orders: list.map(orderView) });
        } catch (e) { console.error('[merch] lista:', e.message); res.json({ orders: [] }); }
    });

    app.post('/api/merch/quote', async (req, res) => {
        if (MERCH_HIDDEN) return res.status(403).json(MERCH_OFF);
        try {
            const productId = String(req.body.productId || '');
            const p = PRODUCTS[productId];
            if (!p || !productReady(productId)) return res.status(400).json({ error: 'Ten produkt jest jeszcze niedostępny.' });
            const { address, error } = cleanAddress(req.body.address || {});
            if (error) return res.status(400).json({ error });
            const user = await findUserCI(String(req.body.username || ''));
            if (!user) return res.status(404).json({ error: 'Brak użytkownika.' });
            if (user.payoutBlocked) return res.status(403).json({ error: 'Wypłaty na tym koncie są zablokowane. Napisz do Supportu.' });
            const open = await MerchOrder.countDocuments({ username: user.username, status: { $in: ['pending', 'processing'] } });
            if (open >= MAX_OPEN_ORDERS) return res.status(400).json({ error: `Masz już ${open} zamówienia czekające na zatwierdzenie. Poczekaj, aż je sprawdzimy.` });

            const ref = 'q' + crypto.randomBytes(6).toString('hex');
            let q;
            try { q = await quoteFor(p, address, ref); }
            catch (e) { console.error(`[merch] wycena ${productId} (${address.country}):`, e.message); return res.status(502).json({ error: 'Nie udało się policzyć ceny wysyłki do tego adresu. Sprawdź adres albo spróbuj później.' }); }

            const valueUsd = round2(q.costUsd * (1 + MERCH_MARKUP));
            const priceRs = Math.ceil(valueUsd / RS_USD);
            const quoteId = crypto.randomBytes(16).toString('hex');
            quotes.set(quoteId, { username: user.username, productId, address, ...q, valueUsd, priceRs, expires: Date.now() + QUOTE_TTL_MS });
            res.json({ quoteId, priceRs, valueUsd, minDays: q.minDays, maxDays: q.maxDays, outsideEu: !EU.has(address.country), expiresInMin: QUOTE_TTL_MS / 60000 });
        } catch (e) { console.error('[merch] quote:', e.message); res.status(500).json({ error: 'Błąd serwera.' }); }
    });

    app.post('/api/merch/order', async (req, res) => {
        if (MERCH_HIDDEN) return res.status(403).json(MERCH_OFF);
        try {
            const quoteId = String(req.body.quoteId || '');
            const q = quotes.get(quoteId);
            const user = await findUserCI(String(req.body.username || ''));
            if (!user) return res.status(404).json({ error: 'Brak użytkownika.' });
            if (!q || q.expires < Date.now() || q.username !== user.username) return res.status(400).json({ error: 'Wycena wygasła. Sprawdź cenę jeszcze raz.' });
            quotes.delete(quoteId); // jedna wycena = jedno zamówienie
            if (user.payoutBlocked) return res.status(403).json({ error: 'Wypłaty na tym koncie są zablokowane. Napisz do Supportu.' });
            const open = await MerchOrder.countDocuments({ username: user.username, status: { $in: ['pending', 'processing'] } });
            if (open >= MAX_OPEN_ORDERS) return res.status(400).json({ error: `Masz już ${open} zamówienia czekające na zatwierdzenie.` });

            const p = PRODUCTS[q.productId];
            const charged = await User.findOneAndUpdate({ _id: user._id, points: { $gte: q.priceRs } }, { $inc: { points: -q.priceRs } }, { new: true });
            if (!charged) return res.status(400).json({ error: `Nie masz tylu R$! Potrzebujesz ${q.priceRs} R$.` });

            let order;
            try {
                order = await new MerchOrder({
                    username: user.username, productId: q.productId, title: p.title, provider: p.provider,
                    priceRs: q.priceRs, valueUsd: q.valueUsd, quotedCostUsd: q.costUsd, shipmentMethodUid: q.shipmentMethodUid || '',
                    minDays: q.minDays, maxDays: q.maxDays, address: q.address,
                    balanceBefore: round2(charged.points + q.priceRs), balanceAfter: round2(charged.points)
                }).save();
                await new Earning({ username: user.username, amount: -q.priceRs, source: 'MerchOrder', details: p.title }).save();
            } catch (e) {
                console.error('[merch] zapis zamówienia, zwracam R$:', e.message);
                await User.updateOne({ _id: user._id }, { $inc: { points: q.priceRs } }).catch(() => {});
                if (order) await MerchOrder.deleteOne({ _id: order._id }).catch(() => {});
                return res.status(500).json({ error: 'Błąd serwera, R$ wróciły na konto.' });
            }

            try { await sendMerchAlert(order, charged, { Earning, Payout }); }
            catch (e) { console.error('[merch] alert Discord:', e.message); }
            res.json({ success: true, newBalance: charged.points, order: orderView(order) });
        } catch (e) { console.error('[merch] order:', e.message); res.status(500).json({ error: 'Błąd serwera.' }); }
    });
}

// ===================== DISCORD =====================
const plDate = d => new Date(d).toLocaleDateString('pl-PL', { timeZone: 'Europe/Warsaw' });
const money = (usd, f) => `$${usd.toFixed(2)}${f.rate ? ` ≈ ${(usd * f.rate).toFixed(2)} zł` : ''}`;
const getChannel = async id => discordClient && (discordClient.channels.cache.get(id) || await discordClient.channels.fetch(id).catch(() => null));

async function sendMerchAlert(order, user, { Earning, Payout }) {
    const ch = await getChannel(KANAL_MERCH_ZATWIERDZANIE);
    if (!ch) { console.error('[merch] brak dostępu do kanału zatwierdzania ' + KANAL_MERCH_ZATWIERDZANIE); return; }
    const p = PRODUCTS[order.productId] || {};
    const f = await usdPln();
    const a = order.address || {};

    // dane pod oszustwa
    const uname = order.username;
    const since7 = new Date(Date.now() - 7 * 24 * 3600 * 1000);
    const [earned, rev7, payouts] = await Promise.all([
        Earning.aggregate([{ $match: { username: uname, source: { $in: ['Survey', 'Reversal'] } } }, { $group: { _id: null, s: { $sum: '$amount' } } }]).catch(() => []),
        Earning.countDocuments({ username: uname, source: 'Reversal', createdAt: { $gte: since7 } }).catch(() => 0),
        Payout.countDocuments({ username: uname, status: 'Completed' }).catch(() => 0)
    ]);
    const created = user && user._id && user._id.getTimestamp ? user._id.getTimestamp() : null;
    const ageDays = created ? Math.floor((Date.now() - created.getTime()) / 86400000) : null;
    const discordTxt = user && user.discordLinkedId ? `<@${user.discordLinkedId}> (\`${user.discordLinkedName || ''}\`)` : (user && user.discordName ? `\`${user.discordName}\` (niepołączony)` : '⚠️ brak');
    const costUsd = order.quotedCostUsd || 0;
    const valueUsd = order.priceRs * RS_USD;
    const days = order.minDays ? ` • dostawa ok. ${order.minDays}–${order.maxDays} dni` : '';

    const lines = [
        `**Produkt:** ${p.emoji || '📦'} **${order.title}**`,
        `**Dostawca:** ${order.provider === 'gelato' ? 'Gelato' : 'Printify'} – [otwórz panel](${p.link || SITE})`,
        '',
        `**Gracz (strona):** \`${uname}\``,
        `**Discord:** ${discordTxt}`,
        `**Weryfikacja:** ${user && user.verified ? '✅ zweryfikowany' : '⚠️ niezweryfikowany'}`,
        `**Wysyłka do:** ${flag(a.country)} ${a.country}, ${a.city}${days}`,
        '',
        `💰 **Koszt w punktach:** ${order.priceRs} R$ (wartość ${money(valueUsd, f)})`,
        `💵 **Realny koszt (produkt + wysyłka):** ${money(costUsd, f)}`,
        `📈 **Zarobek:** ${money(valueUsd - costUsd, f)}`,
        f.rate ? `*Kurs NBP: 1 USD = ${f.rate.toFixed(4)} zł (${f.date})*` : '*Kurs NBP chwilowo niedostępny*',
        '',
        '🕵️ **Kontrola gracza**',
        `• Saldo: ${order.balanceBefore} R$ → ${order.balanceAfter} R$`,
        `• Łącznie z ankiet: ${round2((earned[0] && earned[0].s) || 0)} R$`,
        `• Konto od: ${created ? `${plDate(created)} (${ageDays} dni)` : '?'}`,
        `• Zrealizowane wypłaty: ${payouts}`,
        `• Cofnięte ankiety (7 dni): ${rev7}${rev7 > 0 ? ' ⚠️' : ''}`,
        '',
        `**ID zamówienia:** \`${order._id}\``,
        '*ZATWIERDŹ = zamówienie idzie do druku (płacisz kartą u dostawcy). ANULUJ = zwrot R$ graczowi.*'
    ];
    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(`merch_approve_${order._id}`).setLabel('✅ ZATWIERDŹ (do druku)').setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId(`merch_cancel_${order._id}`).setLabel('❌ ANULUJ (zwrot R$)').setStyle(ButtonStyle.Danger)
    );
    await ch.send({ embeds: [{ title: '🛒 NOWE ZAMÓWIENIE MERCH – do zatwierdzenia', description: lines.join('\n'), color: 0xFF9900, thumbnail: { url: p.file } }], components: [row], allowedMentions: { parse: [] } });
}

function isStaff(interaction) {
    return interaction.user.id === ADMIN_DISCORD_ID || (interaction.member && interaction.member.permissions && interaction.member.permissions.has('Administrator'));
}

async function handleButton(interaction, models) {
    const [, action, orderId] = interaction.customId.split('_');
    if (action !== 'approve' && action !== 'cancel') return;
    if (!isStaff(interaction)) return interaction.reply({ content: '❌ Brak uprawnień!', flags: MessageFlags.Ephemeral });
    if (!mongoose.Types.ObjectId.isValid(orderId)) return interaction.reply({ content: 'Złe ID zamówienia.', flags: MessageFlags.Ephemeral });
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const who = interaction.user.username;
    const embed = interaction.message.embeds[0];
    const editMsg = (title, color) => interaction.message.edit({ embeds: [{ ...embed.data, title, color }], components: [] }).catch(() => {});

    if (action === 'cancel') {
        const o = await MerchOrder.findOneAndUpdate({ _id: orderId, status: 'pending' }, { $set: { status: 'canceled', resolvedBy: who, resolvedAt: new Date() } }, { new: true });
        if (!o) return interaction.editReply('⚠️ To zamówienie zostało już przetworzone.');
        try {
            const r = await models.User.findOneAndUpdate({ username: o.username }, { $inc: { points: o.priceRs } });
            if (!r) throw new Error('nie znaleziono gracza ' + o.username);
            await new models.Earning({ username: o.username, amount: o.priceRs, source: 'MerchRefund', details: o.title }).save().catch(e => console.error('[merch] historia zwrotu:', e.message));
        } catch (e) {
            console.error('[merch] zwrot R$:', e.message);
            await MerchOrder.updateOne({ _id: orderId }, { $set: { status: 'pending', resolvedBy: '', resolvedAt: null } }).catch(() => {});
            return interaction.editReply('❌ Nie udało się zwrócić R$, zamówienie wróciło do oczekujących. Spróbuj ponownie.');
        }
        await editMsg(`❌ ANULOWANE przez ${who} (zwrot ${o.priceRs} R$)`, 0xff3333);
        return interaction.editReply(`Anulowane, ${o.username} dostał z powrotem ${o.priceRs} R$.`);
    }

    // approve: najpierw blokada "processing", żeby dwa kliknięcia nie zamówiły dwa razy
    const o = await MerchOrder.findOneAndUpdate({ _id: orderId, status: 'pending' }, { $set: { status: 'processing', resolvedBy: who } }, { new: true });
    if (!o) return interaction.editReply('⚠️ To zamówienie zostało już przetworzone.');
    const p = PRODUCTS[o.productId];
    let placed;
    try {
        if (!p || !productReady(o.productId)) throw new Error('produkt nie jest skonfigurowany na serwerze');
        placed = await placeOrder(p, o);
    } catch (e) {
        console.error(`[merch] zamówienie u dostawcy (${o._id}):`, e.message);
        await MerchOrder.updateOne({ _id: orderId }, { $set: { status: 'pending', resolvedBy: '' } }).catch(() => {});
        return interaction.editReply(`❌ Dostawca odrzucił zamówienie, nic nie zostało zamówione i zamówienie dalej czeka.\n\`${String(e.message).slice(0, 400)}\``);
    }
    await MerchOrder.updateOne({ _id: orderId }, { $set: { status: 'approved', providerOrderId: placed.id, actualCostUsd: placed.costUsd != null ? placed.costUsd : o.quotedCostUsd, resolvedAt: new Date() } });
    await editMsg(`✅ ZATWIERDZONE przez ${who} – wysłane do druku (nr u dostawcy: ${placed.id || '?'})`, 0x00FFAA);

    try {
        const pub = await getChannel(KANAL_MERCH_PROOF);
        const cc = (o.address || {}).country || '';
        if (pub) await pub.send({
            embeds: [{ title: `${p.emoji} MERCH ORDERED!`, description: `👤 **${o.username}** just ordered an **${o.title}** ${flag(cc)}\nIt's being made and shipped straight to their door! 📦`, color: 0x00FFAA, thumbnail: { url: p.file } }],
            allowedMentions: { parse: [] }
        });
    } catch (e) { console.error('[merch] proof:', e.message); }
    return interaction.editReply(`✅ Zamówione u ${o.provider === 'gelato' ? 'Gelato' : 'Printify'} (nr ${placed.id || '?'}).`);
}

// !merchinfo - pomoc przy wpisywaniu ID produktów (tylko właściciel)
async function handleInfoCommand(message) {
    const args = message.content.trim().split(/\s+/).slice(1);
    const out = [];
    const send = async text => { for (let i = 0; i < text.length; i += 1900) await message.reply({ content: text.slice(i, i + 1900), allowedMentions: { parse: [] } }); };
    try {
        const what = (args[0] || '').toLowerCase();
        if (what === 'gelato') {
            if (!process.env.GELATO_API_KEY) return send('Brak GELATO_API_KEY na Renderze.');
            if (!args[1]) {
                const d = await api('https://product.gelatoapis.com/v3/catalogs', { headers: gelatoHeaders() });
                const list = d.data || d.catalogs || d || [];
                out.push('**Katalogi Gelato** (wpisz `!merchinfo gelato <catalogUid>`):', ...list.map(c => `• \`${c.catalogUid}\` – ${c.title}`));
            } else {
                const d = await api(`https://product.gelatoapis.com/v3/catalogs/${encodeURIComponent(args[1])}/products:search`, { method: 'POST', headers: gelatoHeaders(), body: { limit: 40, offset: 0 } });
                out.push(`**Produkty w \`${args[1]}\`** (UID wpisz do GELATO_CAP_UID):`, ...(d.products || []).map(x => `• \`${x.productUid}\``));
            }
        } else if (what === 'printify') {
            if (!process.env.PRINTIFY_API_TOKEN) return send('Brak PRINTIFY_API_TOKEN na Renderze.');
            const h = printifyHeaders();
            if (!args[1]) {
                const shops = await api('https://api.printify.com/v1/shops.json', { headers: h });
                const bps = await api('https://api.printify.com/v1/catalog/blueprints.json', { headers: h });
                const keys = (Array.isArray(bps) ? bps : bps.data || []).filter(b => /key\s?chain|keyring|key ring/i.test(b.title || ''));
                out.push('**Sklepy Printify:**', ...((Array.isArray(shops) ? shops : shops.data || []).map(s => `• id \`${s.id}\` – ${s.title} (${s.sales_channel})`)));
                out.push('', '**Breloczki w katalogu** (wpisz `!merchinfo printify <blueprint>`):', ...keys.slice(0, 25).map(b => `• \`${b.id}\` – ${b.title}`));
            } else if (!args[2]) {
                const pr = await api(`https://api.printify.com/v1/catalog/blueprints/${Number(args[1])}/print_providers.json`, { headers: h });
                out.push(`**Drukarnie dla ${args[1]}** (wpisz \`!merchinfo printify ${args[1]} <drukarnia>\`):`, ...((Array.isArray(pr) ? pr : pr.data || []).map(x => `• \`${x.id}\` – ${x.title}${x.location ? ` (${x.location.country || ''})` : ''}`)));
            } else {
                const v = await api(`https://api.printify.com/v1/catalog/blueprints/${Number(args[1])}/print_providers/${Number(args[2])}/variants.json`, { headers: h });
                out.push(`**Warianty** → do PRINTIFY_KEYCHAIN wpisz \`${Number(args[1])}:${Number(args[2])}:<wariant>\``, ...((v.variants || []).slice(0, 40).map(x => `• \`${x.id}\` – ${x.title}`)));
            }
        } else if (what === 'test') {
            const cc = String(args[1] || 'PL').toUpperCase();
            const addr = { firstName: 'Test', lastName: 'Test', addressLine1: cc === 'US' ? '350 5th Ave' : 'Testowa 1', city: cc === 'US' ? 'New York' : 'Warszawa', postCode: cc === 'US' ? '10118' : '00-001', state: cc === 'US' ? 'NY' : '', country: cc };
            for (const [id, p] of Object.entries(PRODUCTS)) {
                if (!productReady(id)) { out.push(`${p.emoji} ${p.title}: ⚙️ nieskonfigurowany`); continue; }
                try { const q = await quoteFor(p, addr, 'test' + Date.now()); out.push(`${p.emoji} ${p.title} → ${cc}: $${q.costUsd} = ${Math.ceil(q.costUsd * (1 + MERCH_MARKUP) / RS_USD)} R$${q.minDays ? ` (${q.minDays}–${q.maxDays} dni)` : ''}`); }
                catch (e) { out.push(`${p.emoji} ${p.title}: ❌ ${e.message}`); }
            }
        } else {
            out.push('**!merchinfo** – pomoc przy konfiguracji merchu:',
                '• `!merchinfo gelato` – katalogi Gelato, potem `!merchinfo gelato <catalogUid>` – UID produktów',
                '• `!merchinfo printify` – sklepy i breloczki, potem `!merchinfo printify <blueprint>` i `!merchinfo printify <blueprint> <drukarnia>`',
                '• `!merchinfo test PL` – wycena każdego produktu do danego kraju',
                '', '**Stan:** ' + Object.entries(PRODUCTS).map(([id, p]) => `${p.emoji} ${productReady(id) ? '✅' : '⚙️ brak konfiguracji'}`).join(' • '));
        }
    } catch (e) { out.push('❌ ' + e.message); }
    return send(out.join('\n') || 'Pusto.');
}

function initDiscord(client, models) {
    discordClient = client;
    client.on('interactionCreate', async interaction => {
        if (!interaction.isButton() || !String(interaction.customId || '').startsWith('merch_')) return;
        try { await handleButton(interaction, models); }
        catch (e) {
            console.error('[merch] przycisk:', e.message);
            const msg = '❌ Błąd: ' + e.message;
            if (interaction.deferred || interaction.replied) interaction.editReply(msg).catch(() => {}); else interaction.reply({ content: msg, flags: MessageFlags.Ephemeral }).catch(() => {});
        }
    });
    client.on('messageCreate', async message => {
        if (message.author.bot || !message.content.startsWith('!merchinfo')) return;
        if (message.author.id !== ADMIN_DISCORD_ID) return;
        handleInfoCommand(message).catch(e => console.error('[merch] !merchinfo:', e.message));
    });
}

// ===================== DO RAPORTU (daily-report.js) =====================
// zatwierdzony merch w okresie: per produkt liczba, R$, wartość R$, realny koszt
async function merchStats(from, to) {
    const rows = await MerchOrder.aggregate([
        { $match: { status: 'approved', resolvedAt: { $gte: from, $lt: to } } },
        { $group: { _id: '$productId', n: { $sum: 1 }, rs: { $sum: '$priceRs' }, cost: { $sum: { $ifNull: ['$actualCostUsd', '$quotedCostUsd'] } } } }
    ]);
    return rows.map(r => {
        const p = PRODUCTS[r._id] || { emoji: '📦', title: r._id };
        return { label: `${p.emoji} ${p.title}`, n: r.n, rs: r.rs, valueUsd: r.rs * RS_USD, costUsd: r.cost || 0 };
    });
}
const merchPendingCount = () => MerchOrder.countDocuments({ status: { $in: ['pending', 'processing'] } });

module.exports = { MerchOrder, registerMerchRoutes, initDiscord, merchStats, merchPendingCount, usdPln, RS_USD };

/* ===================== ZMIENNE NA RENDERZE (Environment) =====================
   GELATO_API_KEY              klucz z Gelato: Developer -> API Keys
   GELATO_CAP_UID              UID czapki (strona produktu w katalogu Gelato albo !merchinfo gelato)
   PRINTIFY_API_TOKEN          token z Printify: profil -> Connections -> API tokens
   PRINTIFY_KEYCHAIN           blueprint:drukarnia:wariant breloczka, np. z !merchinfo printify
   PRINTIFY_KEYCHAIN_COST_USD  cena breloczka bez wysyłki w USD (z katalogu Printify), np. 4.5
   PRINTIFY_SHOP_ID            (opcjonalnie) gdy masz kilka sklepów w Printify
   Produkt bez kompletu zmiennych jest na stronie widoczny jako "wkrótce".
*/
