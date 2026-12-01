// =================== PRZYPOMNIENIA OD BOTA (prywatne wiadomości) ===================
// Lista przypomnień poniżej. Bot sprawdza co minutę (czas polski), czy któreś trzeba wysłać.
// To, co już poszło, jest zapisane w bazie, więc restart serwera nie wyśle niczego drugi raz.
// Jeśli serwer nie działał o tej godzinie, przypomnienie pójdzie później tego samego dnia.
const mongoose = require('mongoose');

const MONTHS = ['styczeń', 'luty', 'marzec', 'kwiecień', 'maj', 'czerwiec', 'lipiec', 'sierpień', 'wrzesień', 'październik', 'listopad', 'grudzień'];

// Kiedy wysłać (jedno z dwóch):
//   day: N           - konkretny dzień miesiąca (np. 20 = 20. dnia miesiąca)
//   daysBeforeEnd: N - ile dni przed ostatnim dniem miesiąca (1 = przedostatni dzień: 29/30, w lutym 27 albo 28 w roku przestępnym)
// months: tylko w tych miesiącach (1-12). skipMonths: oprócz tych miesięcy.
// next: krótki opis przypomnienia - pokazuje się w zapowiedzi "Następne: ..." w poprzednim przypomnieniu (tylko u Brajana).
const ALEKS = '1211371515048894486';
const BRAJAN = '398911896893521921';

const REMINDERS = [
    // ---------- Aleks: wyciąg z konta Pro RBX Rewards, przedostatni dzień każdego miesiąca ----------
    {
        id: 'aleks-wyciag', discordId: ALEKS, daysBeforeEnd: 1, hour: 12, startFrom: '2026-12',
        text: ({ monthName, year }) => `📄 **Hej Aleks!** Do jutra wyślij proszę Brajanowi wyciąg z konta **Pro RBX Rewards** za ${monthName} ${year} – **nawet jeśli w tym miesiącu nikomu nic nie wypłaciłeś**. Dzięki!`
    },

    // ---------- Brajan ----------
    // przedostatni dzień każdego miesiąca: zbieranie papierów (w marcu dodatkowo info o PIT-ach w kwietniu)
    {
        id: 'brajan-dokumenty', discordId: BRAJAN, daysBeforeEnd: 1, hour: 12, startFrom: '2026-12',
        next: 'zbieranie faktur i wyciągów (w tym rachunków bez VAT do VAT-9M)',
        text: ({ monthName, year, m }) =>
            `📋 **Hej Brajan!** Jutro koniec miesiąca (${monthName} ${year}): zbierz wszystkie faktury, wyciągi i dowody i podeślij je Claude'owi do Excela.\n` +
            `🧾 **VAT-9M:** podeślij też faktury i rachunki za zakupy od zagranicznych firm **bez VAT** (np. giftcardy z Eneby).` +
            (m === 3 ? `\n📅 **W przyszłym miesiącu PIT!** 25.04 wysyłasz PIT-36 i PIT-38 (termin 30.04).` : '')
    },
    // 20. dnia każdego miesiąca: wysyłka VAT-UE i VAT-9M (termin 25.)
    {
        id: 'brajan-vat', discordId: BRAJAN, day: 20, hour: 12, startFrom: '2026-12',
        next: 'wysyłka VAT-UE i VAT-9M (termin 25.)',
        text: ({ m }) => `📤 **Hej Brajan!** Za 5 dni (25.${String(m).padStart(2, '0')}) mija termin: wyślij **VAT-UE** (jeśli w zeszłym miesiącu była faktura od CPX/AdSense) oraz **VAT-9M** z zapłatą (jeśli były zakupy usług od zagranicznych firm bez VAT). Jeśli nic takiego nie było, nic nie wysyłasz.`
    },
    // 25 kwietnia: PIT-36 i PIT-38 za poprzedni rok (termin 30.04)
    {
        id: 'brajan-pit', discordId: BRAJAN, day: 25, months: [4], hour: 12, startFrom: '2026-12',
        next: 'PIT-36 i PIT-38 – rozliczenie oszczędności i inwestycji (Belka 19%), termin 30.04',
        text: ({ year }) =>
            `🧾 **Hej Brajan!** Za 5 dni koniec kwietnia: **WYŚLIJ PIT-36 za ${year - 1}** (strona RBX Rewards i praca) oraz\n` +
            `📈 **PIT-38 – rozliczenie oszczędności i inwestycji (Belka 19%):** odsetki z Revoluta, dywidendy i sprzedaż akcji. Termin 30.04!`
    },
];

// wiadomości jednorazowe (wysyłane raz, zaraz po starcie bota; potem już nigdy)
const ONE_TIME = [
    {
        id: 'intro-aleks', discordId: ALEKS,
        text: '👋 **Cześć Aleks!** To wiadomość testowa od bota RBX Rewards.\nNa tym czacie będę Ci przypominał o dokumentach: pod koniec każdego miesiąca o wyciągu (w kwietniu 25.04).\n📤 Dokumenty wysyłaj **Brajanowi prywatnie**, nie tutaj – tu nikt ich nie odczyta.'
    },
    {
        id: 'intro-brajan', discordId: BRAJAN,
        text: '👋 **Cześć Brajan!** To wiadomość testowa od bota RBX Rewards.\nNa tym czacie będę Ci przypominał o dokumentach: pod koniec każdego miesiąca o VAT-R/VAT-UE i papierach do PIT-u, a co roku 25.04 o wysłaniu PIT-u.\n📤 Aleks dostał info, że wyciągi ma wysyłać **Tobie prywatnie**, nie botowi.'
    },
    {
        id: 'zmiany-2026-12-aleks', discordId: ALEKS,
        text: '📢 **Dzień dobry!** Doszły zmiany w terminach rozliczeń RBX Rewards:\n' +
            '• co miesiąc, **w przedostatni dzień miesiąca** (także w kwietniu), przypomnę Ci o wysłaniu Brajanowi wyciągu z konta **Pro RBX Rewards**,\n' +
            '• wyciąg wysyłaj **co miesiąc, nawet jeśli nikomu nic nie wypłaciłeś**.\n' +
            'Proszę oczekiwać na wiadomość odnośnie rozliczeń.'
    },
    {
        id: 'zmiany-2026-12-brajan', discordId: BRAJAN,
        text: '📢 **Dzień dobry!** Doszły zmiany w terminach rozliczeń RBX Rewards:\n' +
            '• **przedostatni dzień miesiąca:** zbierz faktury, wyciągi i rachunki za zakupy bez VAT (do VAT-9M) i podeślij je Claude\'owi,\n' +
            '• **20. dzień miesiąca:** wyślij **VAT-UE** i **VAT-9M** (termin 25.),\n' +
            '• **25.04:** wyślij **PIT-36** oraz **PIT-38** – rozliczenie oszczędności i inwestycji (Belka 19%) (termin 30.04).\n' +
            'Proszę oczekiwać na wiadomość odnośnie rozliczeń.'
    },
];

const ReminderSentSchema = new mongoose.Schema({ key: { type: String, unique: true }, sentAt: { type: Date, default: Date.now } });
const ReminderSent = mongoose.models.ReminderSent || mongoose.model('ReminderSent', ReminderSentSchema);

function warsawNow() {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Warsaw', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' })
        .formatToParts(new Date()).map(p => [p.type, p.value]));
    return { y: +parts.year, m: +parts.month, d: +parts.day, h: +parts.hour };
}
const lastDayOfMonth = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate(); // m: 1-12

// czy przypomnienie wypada w danym dniu (bez sprawdzania godziny)
function firesOn(r, y, m, d) {
    if (r.startFrom && `${y}-${String(m).padStart(2, '0')}` < r.startFrom) return false;
    if (r.months && !r.months.includes(m)) return false;
    if (r.skipMonths && r.skipMonths.includes(m)) return false;
    if (r.day) return d === r.day;
    return d === lastDayOfMonth(y, m) - r.daysBeforeEnd;
}

// zwraca klucz okresu (np. 'aleks-wyciag:2026-12'), jeśli przypomnienie wypada teraz
function dueKey(r, now) {
    if (now.h < r.hour || !firesOn(r, now.y, now.m, now.d)) return null;
    return `${r.id}:${now.y}-${String(now.m).padStart(2, '0')}`;
}

// zapowiedź następnego przypomnienia tej samej osoby, np. "⏭️ Następne: za 10 dni (30.12) – ..."
function nextInfo(current, now) {
    const start = Date.UTC(now.y, now.m - 1, now.d);
    for (let i = 1; i <= 62; i++) {
        const dt = new Date(start + i * 86400000);
        const y = dt.getUTCFullYear(), m = dt.getUTCMonth() + 1, d = dt.getUTCDate();
        const hit = REMINDERS.find(r => r.discordId === current.discordId && r.next && firesOn(r, y, m, d));
        if (hit) {
            const when = `${String(d).padStart(2, '0')}.${String(m).padStart(2, '0')}`;
            return `\n⏭️ Następne: **za ${i} ${i === 1 ? 'dzień' : 'dni'} (${when})** – ${hit.next}.`;
        }
    }
    return '';
}

// pełna treść przypomnienia (z zapowiedzią następnego, jeśli dotyczy)
function buildText(r, now) {
    const body = r.text({ monthName: MONTHS[now.m - 1], year: now.y, m: now.m });
    return r.next ? body + nextInfo(r, now) : body;
}

let busy = false;
async function tick(client) {
    if (busy || !client || !client.isReady || !client.isReady()) return;
    busy = true;
    try {
        for (const o of ONE_TIME) {
            const key = 'once:' + o.id;
            if (await ReminderSent.exists({ key })) continue;
            try {
                const user = await client.users.fetch(o.discordId);
                await user.send({ content: o.text, allowedMentions: { parse: [] } });
                await ReminderSent.create({ key });
                console.log(`[przypomnienia] wysłano ${key}`);
            } catch (e) { console.error(`[przypomnienia] nie wysłano ${key} (prywatna wiadomość do ${o.discordId}):`, e.message); }
        }
        const now = warsawNow();
        for (const r of REMINDERS) {
            const key = dueKey(r, now);
            if (!key || await ReminderSent.exists({ key })) continue;
            try {
                const user = await client.users.fetch(r.discordId);
                await user.send({ content: buildText(r, now), allowedMentions: { parse: [] } });
                await ReminderSent.create({ key });
                console.log(`[przypomnienia] wysłano ${key}`);
            } catch (e) { console.error(`[przypomnienia] nie wysłano ${key} (prywatna wiadomość do ${r.discordId}):`, e.message); }
        }
    } catch (e) { console.error('[przypomnienia] sprawdzanie:', e.message); }
    finally { busy = false; }
}

// wywołać, gdy bot Discord jest gotowy
function startReminders(client) {
    setTimeout(() => tick(client), 20 * 1000);
    setInterval(() => tick(client), 60 * 1000).unref();
}

module.exports = { startReminders, dueKey, lastDayOfMonth, buildText, REMINDERS };
