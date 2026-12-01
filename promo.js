// =================== PROMOCJE CZASOWE (bonusy dla graczy) ===================
// Żeby włączyć nową promocję: dopisz ją do listy PROMOS poniżej (daty od–do włącznie, czas polski).
//   payoutBonus:    dopłata do wypłat na Revoluta (0.15 = +15%)
//   bundleDiscount: zniżka na pakiety w danej kategorii (robux / wt / ss), np. 0.10 = −10%
// Gracze z owner-bonus.js (bonus od właściciela) NIE dostają promocji - mają już swój bonus.
// Gdy kilka promocji nachodzi na siebie, liczy się pierwsza z listy.
const { OWNER_BONUS_USERS } = require('./owner-bonus');

const PROMOS = [
    {
        id: 'grudzien-2026',
        name: { pl: '🎄 Bonus grudniowy', en: '🎄 December Bonus' },
        start: '2026-12-02', end: '2026-12-31',
        payoutBonus: 0.15,
        bundleDiscount: { robux: 0.15, wt: 0.10, ss: 0.10 },
    },
];

// dzisiejsza data w Polsce w formacie RRRR-MM-DD
function warsawToday(date = new Date()) {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Warsaw', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
}

const isExcluded = username => Object.prototype.hasOwnProperty.call(OWNER_BONUS_USERS, String(username || '').toLowerCase());

// aktywna promocja dla gracza (albo null)
function promoFor(username, date = new Date()) {
    if (!username || isExcluded(username)) return null;
    const today = warsawToday(date);
    return PROMOS.find(p => p.start <= today && today <= p.end) || null;
}

const payoutBonusFor = (username, date) => { const p = promoFor(username, date); return p && p.payoutBonus > 0 ? p.payoutBonus : 0; };
const bundleDiscountFor = (username, category, date) => {
    const p = promoFor(username, date);
    const d = p && p.bundleDiscount ? Number(p.bundleDiscount[category]) || 0 : 0;
    return d > 0 && d < 1 ? d : 0;
};

// to, co widzi strona (bez listy wykluczonych graczy)
function promoInfo(username, date) {
    const p = promoFor(username, date);
    if (!p) return { active: false };
    return { active: true, id: p.id, name: p.name, end: p.end, payoutBonus: p.payoutBonus || 0, bundleDiscount: p.bundleDiscount || {} };
}

module.exports = { PROMOS, promoFor, payoutBonusFor, bundleDiscountFor, promoInfo, warsawToday };
