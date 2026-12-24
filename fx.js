// =================== KURSY WALUT DO WYŚWIETLANIA NA STRONIE ===================
// Strona pokazuje kwoty w walucie wybranej przez gracza (USD / PLN / EUR / NOK).
// To tylko wyświetlanie - wypłaty, punkty R$ i powiadomienia na Discordzie zostają w USD.
// Kursy: NBP tabela A (średnie kursy w złotówkach), przeliczone na "ile danej waluty za 1 USD", w pamięci na 3 godziny.

const CURRENCIES = ['USD', 'PLN', 'EUR', 'NOK'];
let cache = { at: 0, data: null };

async function loadRates() {
    if (cache.data && Date.now() - cache.at < 3 * 3600 * 1000) return cache.data;
    try {
        const r = await fetch('https://api.nbp.pl/api/exchangerates/tables/a/?format=json', { headers: { Accept: 'application/json' } });
        if (!r.ok) throw new Error('NBP HTTP ' + r.status);
        const t = (await r.json())[0];
        const mid = code => { const x = (t.rates || []).find(v => v.code === code); return x && x.mid > 0 ? x.mid : null; };
        const usd = mid('USD'), eur = mid('EUR'), nok = mid('NOK');
        if (!usd || !eur || !nok) throw new Error('brak kursów w tabeli NBP');
        cache = { at: Date.now(), data: { base: 'USD', date: t.effectiveDate || '', rates: { USD: 1, PLN: usd, EUR: usd / eur, NOK: usd / nok } } };
    } catch (e) {
        console.error('[kursy] NBP:', e.message);
        if (!cache.data) return null; // nie ma nawet starych kursów
    }
    return cache.data;
}

function registerFxRoutes(app) {
    app.get('/api/fx', async (req, res) => {
        const data = await loadRates();
        if (!data) return res.status(503).json({ error: 'Kursy chwilowo niedostępne.' });
        res.set('Cache-Control', 'public, max-age=1800');
        res.json({ ...data, currencies: CURRENCIES });
    });
}

module.exports = { registerFxRoutes, loadRates, CURRENCIES };
