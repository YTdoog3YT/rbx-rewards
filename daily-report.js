// =================== DZIENNY I MIESIĘCZNY RAPORT NA DISCORDA ===================
// Po północy (czasu polskiego) bot wysyła podsumowanie poprzedniego dnia na kanał raportów.
// 1. dnia miesiąca dochodzi druga wiadomość z podsumowaniem całego poprzedniego miesiąca.
// Daty ostatnich raportów są w bazie, więc restart serwera nie wyśle ich drugi raz.
// Gdy serwer śpi o północy (Render), raporty pójdą zaraz po jego obudzeniu.
const mongoose = require('mongoose');
const merch = require('./merch'); // zatwierdzony merch do raportu

const CHANNEL_ID = '1574874377068093481';

// właściciel: liczymy tylko jego ankiety z CPX i redeemy z TimeWalla (z cofnięciami);
// cały przychód z nich jest jego i zostaje w czystym zysku strony
const OWNER = 'xdoog3';
const OWNER_LABEL = 'xDoog3';
const OWNER_TX = /^(cpx|cpx-rev|tw|tw-cb):/;
// VIP-y: z ich ankiet (razem z bonusem od właściciela) pokazujemy, ile zostało dla Ciebie, a ile dla nich
const VIPS = [{ name: 'unikt_game', label: 'Aleks' }, { name: 'rusekmaczity1', label: 'Albert' }];
const VIP_NAMES = VIPS.map(v => v.name);

const SURVEY = ['Survey', 'Reversal'];
const SURVEY_BONUS = ['OwnerBonus', 'OwnerBonusReversal'];
const COSTS = [
    { label: 'Polecenia', sources: ['Referral', 'ReferralReversal', 'ReferralFix'] },
    { label: 'Koło', sources: ['Wheel', 'Spinner'] },
    { label: 'Poziomy', sources: ['LevelUp'] },
    { label: 'Kody promocyjne', sources: ['Promo'] }
];
const ACTIVE_SOURCES = ['Survey', 'Wheel', 'Spinner', 'Promo', 'LevelUp', 'AdMob Video']; // coś zrobił sam
const RS_USD = 0.025;   // 1 R$ = $0,025
const REV_PER_RS = 15;  // przychód strony: 15 R$ gracza = $1 od partnera

const MONTHS = ['Styczeń', 'Luty', 'Marzec', 'Kwiecień', 'Maj', 'Czerwiec', 'Lipiec', 'Sierpień', 'Wrzesień', 'Październik', 'Listopad', 'Grudzień'];
const LINE = '━━━━━━━━━━━━━━━━━━━━━━━━━━━━';

const ReportStateSchema = new mongoose.Schema({ key: { type: String, unique: true }, value: String });
const ReportState = mongoose.models.ReportState || mongoose.model('ReportState', ReportStateSchema);

const ymdWarsaw = d => new Date(d).toLocaleDateString('sv-SE', { timeZone: 'Europe/Warsaw' }); // 2026-11-23
const plDate = ymd => ymd.split('-').reverse().join('.'); // 23.11.2026
function warsawStart(ymd) { // początek dnia (00:00 w Polsce) jako chwila UTC
    const [y, m, d] = ymd.split('-').map(Number);
    const guess = new Date(Date.UTC(y, m - 1, d));
    const off = new Date(guess.toLocaleString('en-US', { timeZone: 'Europe/Warsaw' })) - new Date(guess.toLocaleString('en-US', { timeZone: 'UTC' }));
    return new Date(guess.getTime() - off);
}
const nextDay = ymd => ymdWarsaw(warsawStart(ymd).getTime() + 36 * 3600 * 1000);
const prevDay = ymd => ymdWarsaw(warsawStart(ymd).getTime() - 12 * 3600 * 1000);
const monthStart = ym => ym + '-01'; // '2026-11' -> '2026-11-01'
function shiftMonth(ym, k) { const [y, m] = ym.split('-').map(Number); const d = new Date(Date.UTC(y, m - 1 + k, 1)); return d.toISOString().slice(0, 7); }
const usd = n => { const v = Math.round((n || 0) * 100) / 100; return (v < 0 ? '-$' : '$') + Math.abs(v).toFixed(2); };
const theirsTxt = n => { const v = Math.round((n || 0) * 100) / 100; return (v < 0 ? '+$' : '−$') + Math.abs(v).toFixed(2); }; // dla niego: zawsze z minusem, chyba że cofnięcia przeważyły
const signed = n => { const v = Math.round((n || 0) * 100) / 100; return (v < 0 ? '−$' : '+$') + Math.abs(v).toFixed(2); };

// ---------- liczenie statystyk dla dowolnego okresu [from, to) ----------
async function computeStats(models, from, to) {
    const { Earning, Payout, Bundle, User } = models;
    const range = { $gte: from, $lt: to };
    const who = { $let: { vars: { u: { $toLower: '$username' } }, in: { $cond: [{ $eq: ['$$u', OWNER] }, 'owner', { $cond: [{ $in: ['$$u', VIP_NAMES] }, '$$u', 'other'] }] } } };
    const prefix = { $arrayElemAt: [{ $split: [{ $ifNull: ['$txId', ''] }, ':'] }, 0] };

    const rows = await Earning.aggregate([
        { $match: { createdAt: range } },
        { $group: { _id: { who, source: '$source', prefix }, total: { $sum: '$amount' }, n: { $sum: 1 } } }
    ]);
    const ownerSurvey = r => r._id.who === 'owner' && SURVEY.includes(r._id.source) && OWNER_TX.test(r._id.prefix + ':');
    const counted = rows.filter(r => r._id.who !== 'owner' || ownerSurvey(r)); // z konta właściciela tylko CPX/TimeWall
    const sum = (list, f) => list.filter(f).reduce((s, r) => s + r.total, 0);

    // przychód strony = wszystko, co zapłacili partnerzy
    const revenue = sum(counted, r => SURVEY.includes(r._id.source)) / REV_PER_RS;

    // VIP
    const ownerUsd = sum(counted, r => r._id.who === 'owner') / REV_PER_RS;
    const vips = VIPS.map(v => {
        const surveyRs = sum(counted, r => r._id.who === v.name && SURVEY.includes(r._id.source));
        const theirs = (surveyRs + sum(counted, r => r._id.who === v.name && SURVEY_BONUS.includes(r._id.source))) * RS_USD;
        return { label: v.label, theirs, yours: surveyRs / REV_PER_RS - theirs };
    });
    // koszty: zwykli gracze za ankiety + bonusy wszystkich (bez właściciela);
    // część Aleksa i Alberta (ich ankiety z większym procentem) liczy się do kosztu ankiet graczy
    const vipTheirs = vips.reduce((s, v) => s + v.theirs, 0);
    const costLines = [{ label: 'Ankiety graczy', usd: sum(counted, r => r._id.who === 'other' && (SURVEY.includes(r._id.source) || SURVEY_BONUS.includes(r._id.source))) * RS_USD + vipTheirs }];
    for (const c of COSTS) costLines.push({ label: c.label, usd: sum(counted, r => r._id.who !== 'owner' && c.sources.includes(r._id.source)) * RS_USD });
    // merch: punkty gracza są już w kosztach (liczone, gdy je zarobił). Tu dochodzi tylko różnica:
    // realny koszt u dostawcy minus wartość wydanych R$ (na minusie = merch nam zarobił)
    const merchRows = await merch.merchStats(from, to);
    if (merchRows.length) costLines.push({ label: 'Merch (realny koszt − wartość R$)', usd: merchRows.reduce((s, m) => s + m.costUsd - m.valueUsd, 0) });
    const cost = costLines.reduce((s, c) => s + c.usd, 0);
    const profit = revenue - cost;

    // gracze
    const activeAgg = await Earning.aggregate([
        { $match: { createdAt: range, source: { $in: ACTIVE_SOURCES } } },
        { $group: { _id: { $toLower: '$username' } } }, { $count: 'n' }
    ]);
    const newAgg = await User.aggregate([
        { $match: { $expr: { $and: [{ $gte: [{ $toDate: '$_id' }, from] }, { $lt: [{ $toDate: '$_id' }, to] }] } } }, { $count: 'n' }
    ]);
    const reversed = counted.filter(r => r._id.source === 'Reversal');
    const reversals = { n: reversed.reduce((s, r) => s + r.n, 0), usd: -reversed.reduce((s, r) => s + r.total, 0) / REV_PER_RS };

    // partnerzy
    const NAMES = { cpx: 'CPX Research', 'cpx-rev': 'CPX Research', tr: 'TheoremReach', tw: 'TimeWall', 'tw-cb': 'TimeWall' };
    const partners = {};
    for (const r of counted.filter(r => SURVEY.includes(r._id.source))) {
        const name = NAMES[r._id.prefix]; if (!name) continue;
        const p = partners[name] || (partners[name] = { surveys: 0, usd: 0 });
        if (r._id.source === 'Survey') p.surveys += r.n;
        p.usd += r.total / REV_PER_RS;
    }

    // wypłaty i pakiety
    const payoutGroup = async match => { const a = await Payout.aggregate([{ $match: match }, { $group: { _id: null, n: { $sum: 1 }, usd: { $sum: '$usdAmount' } } }]); return a[0] || { n: 0, usd: 0 }; };
    const bundleGroup = async match => { if (!Bundle) return { n: 0, usd: 0 }; const a = await Bundle.aggregate([{ $match: match }, { $group: { _id: null, n: { $sum: 1 }, c: { $sum: '$priceC' } } }]); return a[0] ? { n: a[0].n, usd: a[0].c / 100 * RS_USD } : { n: 0, usd: 0 }; };

    return {
        revenue, cost, costLines, ownerUsd, vips, profit, merchRows,
        newPlayers: newAgg[0] ? newAgg[0].n : 0, active: activeAgg[0] ? activeAgg[0].n : 0, reversals, partners,
        pDone: await payoutGroup({ status: 'Completed', resolvedAt: range }),
        pRej: await payoutGroup({ status: 'Rejected', resolvedAt: range }),
        bDone: await bundleGroup({ status: 'done', doneAt: range }),
        bRej: await bundleGroup({ status: 'rejected', doneAt: range }),
        pending: async () => ({ p: await payoutGroup({ status: 'Pending Manual' }), b: await bundleGroup({ status: 'paid' }) })
    };
}

// sekcja merchu: per produkt sztuki, R$, wartość, realny koszt i zarobek (USD i PLN z NBP)
async function merchLines(rows, pendingNow) {
    const f = await merch.usdPln();
    const both = n => usd(n) + (f.rate ? ` / ${(Math.round(n * f.rate * 100) / 100).toFixed(2)} zł` : '');
    const out = ['🛒 **Merch**'];
    if (!rows.length) out.push('• Brak zatwierdzonych zamówień');
    for (const m of rows) out.push(`• ${m.label}: **${m.n}** szt. • ${Math.round(m.rs * 100) / 100} R$ = ${both(m.valueUsd)} • koszt ${both(m.costUsd)} • zarobek **${both(m.valueUsd - m.costUsd)}**`);
    if (rows.length > 1) {
        const t = rows.reduce((a, m) => ({ n: a.n + m.n, v: a.v + m.valueUsd, c: a.c + m.costUsd }), { n: 0, v: 0, c: 0 });
        out.push(`• Razem: **${t.n}** szt. • ${both(t.v)} • koszt ${both(t.c)} • zarobek **${both(t.v - t.c)}**`);
    }
    if (pendingNow != null) out.push(`• Czeka na zatwierdzenie (teraz): **${pendingNow}**`);
    return out;
}

function compare(now, before, label) {
    if (!(before > 0)) return `(${label}: ${usd(before)})`;
    const pct = Math.round((now - before) / before * 100);
    return `${pct > 0 ? '📈 +' : pct < 0 ? '📉 ' : '➖ '}${pct}% vs ${label}`;
}

function statLines(s, prevProfit, prevLabel) {
    const partnerLines = ['CPX Research', 'TimeWall', 'TheoremReach']
        .filter(n => n !== 'TheoremReach' || s.partners[n])
        .map(n => { const p = s.partners[n] || { surveys: 0, usd: 0 }; return `• ${n}: **${p.surveys}** ankiet • **${usd(p.usd)}**`; });
    return [
        `💰 Przychód strony: **${usd(s.revenue)}**`,
        '',
        `💸 Koszty: **${usd(s.cost)}**`,
        ...s.costLines.map(c => `• ${c.label}: ${usd(c.usd)}`),
        '',
        '⭐ **VIP**',
        `• ${OWNER_LABEL}: **${signed(s.ownerUsd)}** (wliczone w zysk)`,
        ...s.vips.map(v => `• ${v.label}: **${signed(v.yours)}** dla Ciebie • **${theirsTxt(v.theirs)}** dla niego`),
        '',
        `👑 Czysty zysk strony: **${usd(s.profit)}**  ${compare(s.profit, prevProfit, prevLabel)}`,
        '',
        `👤 Nowi gracze: **${s.newPlayers}**`,
        `🎮 Aktywni gracze: **${s.active}**`,
        `↩️ Cofnięte ankiety: **${s.reversals.n}** • zabrali nam: **${usd(s.reversals.usd)}**`,
        '',
        '🤝 **Partnerzy**',
        ...partnerLines
    ];
}

async function buildReport(models, ymd) {
    const s = await computeStats(models, warsawStart(ymd), warsawStart(nextDay(ymd)));
    const prev = await computeStats(models, warsawStart(prevDay(ymd)), warsawStart(ymd));
    const pend = await s.pending();
    return [
        `## 📊 Raport dzienny – ${plDate(ymd)}`,
        '',
        ...statLines(s, prev.profit, 'wczoraj'),
        '',
        '💳 **Wypłaty**',
        `• Zrealizowane: **${s.pDone.n}** • ${usd(s.pDone.usd)}`,
        `• Odrzucone: **${s.pRej.n}** • ${usd(s.pRej.usd)}`,
        `• Oczekujące (teraz): **${pend.p.n}** • ${usd(pend.p.usd)}`,
        '',
        '📦 **Pakiety**',
        `• Zrealizowane: **${s.bDone.n}** • ${usd(s.bDone.usd)}`,
        `• Odrzucone: **${s.bRej.n}** • ${usd(s.bRej.usd)}`,
        `• Oczekujące (teraz): **${pend.b.n}** • ${usd(pend.b.usd)}`,
        '',
        ...(await merchLines(s.merchRows, await merch.merchPendingCount().catch(() => null)))
    ].join('\n');
}

async function buildMonthReport(models, ym) { // ym = '2026-11'
    const s = await computeStats(models, warsawStart(monthStart(ym)), warsawStart(monthStart(shiftMonth(ym, 1))));
    const prevYm = shiftMonth(ym, -1);
    const prev = await computeStats(models, warsawStart(monthStart(prevYm)), warsawStart(monthStart(ym)));
    const mName = m => MONTHS[Number(m.slice(5, 7)) - 1];
    return [
        LINE, LINE,
        '# 📅 PODSUMOWANIE MIESIĄCA',
        `## 🗓️ ${mName(ym)} ${ym.slice(0, 4)}`,
        LINE,
        '',
        ...statLines(s, prev.profit, mName(prevYm).toLowerCase()),
        '',
        '💳 **Wypłaty**',
        `• Zrealizowane: **${s.pDone.n}** • ${usd(s.pDone.usd)}`,
        `• Odrzucone: **${s.pRej.n}** • ${usd(s.pRej.usd)}`,
        '',
        '📦 **Pakiety**',
        `• Zrealizowane: **${s.bDone.n}** • ${usd(s.bDone.usd)}`,
        `• Odrzucone: **${s.bRej.n}** • ${usd(s.bRej.usd)}`,
        '',
        ...(await merchLines(s.merchRows, null))
    ].join('\n');
}

// Discord przyjmuje max 2000 znaków w wiadomości, dłuższy raport idzie w kilku częściach (po całych liniach)
async function sendLong(ch, text) {
    const parts = []; let cur = '';
    for (const line of text.split('\n')) {
        if (cur && cur.length + line.length + 1 > 1900) { parts.push(cur); cur = ''; }
        cur += (cur ? '\n' : '') + line;
    }
    if (cur) parts.push(cur);
    for (const part of parts) await ch.send({ content: part, allowedMentions: { parse: [] } });
}

let busy = false;
async function tick(client, models) {
    if (busy || !client || !client.isReady || !client.isReady()) return;
    busy = true;
    try {
        const today = ymdWarsaw(Date.now());
        const reportDay = prevDay(today); // dzień przed dzisiejszym (w Polsce)
        const getCh = async () => client.channels.cache.get(CHANNEL_ID) || await client.channels.fetch(CHANNEL_ID).catch(() => null);

        const state = await ReportState.findOne({ key: 'lastDailyReport' }).lean();
        if (!state || state.value < reportDay) {
            const text = await buildReport(models, reportDay);
            const ch = await getCh();
            if (!ch) { console.error('[raport] nie mam dostępu do kanału raportów ' + CHANNEL_ID); return; }
            await sendLong(ch, text);
            await ReportState.updateOne({ key: 'lastDailyReport' }, { $set: { value: reportDay } }, { upsert: true });
        }

        // 1. dnia miesiąca: podsumowanie poprzedniego miesiąca, zaraz pod raportem dziennym
        if (today.endsWith('-01')) {
            const month = reportDay.slice(0, 7);
            const mState = await ReportState.findOne({ key: 'lastMonthlyReport' }).lean();
            if (!mState || mState.value < month) {
                const text = await buildMonthReport(models, month);
                const ch = await getCh();
                if (!ch) { console.error('[raport] nie mam dostępu do kanału raportów ' + CHANNEL_ID); return; }
                await sendLong(ch, text);
                await ReportState.updateOne({ key: 'lastMonthlyReport' }, { $set: { value: month } }, { upsert: true });
            }
        }
    } catch (e) { console.error('[raport] raport nie wyszedł:', e.message); }
    finally { busy = false; }
}

// wywołać, gdy bot Discord jest gotowy; sprawdza co minutę, czy już po północy i raport jeszcze nie poszedł
function startDailyReport(client, models) {
    setTimeout(() => tick(client, models), 15 * 1000);
    setInterval(() => tick(client, models), 60 * 1000).unref();
}

module.exports = { startDailyReport, buildReport, buildMonthReport };
