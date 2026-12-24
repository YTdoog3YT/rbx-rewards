// =================== KRAJ GRACZA ===================
// Kraj wybierany przy rejestracji (stare konta wybierają go po zalogowaniu, okienko jest obowiązkowe).
// Zapisany w bazie na stałe w polu User.country (kod ISO, np. "PL"); zmiana tylko przez Support (ręcznie w MongoDB).
// Na tej podstawie strona pokaże metody wypłat dostępne w danym kraju (na razie Revolut wszędzie).

const COUNTRIES = ('AD AE AF AG AI AL AM AO AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BW BY BZ ' +
    'CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR ' +
    'GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GT GU GW GY HK HN HR HT HU ID IE IL IM IN IQ IR IS IT JE JM JO JP ' +
    'KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ ' +
    'NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW ' +
    'SA SB SC SD SE SG SH SI SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TG TH TJ TK TL TM TN TO TR TT TV TW TZ ' +
    'UA UG US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW').split(' ');
const COUNTRY_SET = new Set(COUNTRIES);

const cleanCountry = v => String(v || '').trim().toUpperCase();
const isValidCountry = v => COUNTRY_SET.has(cleanCountry(v));

// metody wypłat w danym kraju (na razie Revolut wszędzie; później dojdą inne, np. dla Polski)
const DEFAULT_PAYOUT_METHODS = ['revolut'];
const PAYOUT_METHODS_BY_COUNTRY = { PL: ['revolut', 'blik'] };
const payoutMethodsFor = country => PAYOUT_METHODS_BY_COUNTRY[cleanCountry(country)] || DEFAULT_PAYOUT_METHODS;

function registerCountryRoutes(app, { User, findUserCI, usdPln }) {
    // kraj zalogowanego gracza (adres chroniony sesją, server.js podmienia nick na zalogowanego)
    app.get('/api/account-country/:username', async (req, res) => {
        try {
            const user = await findUserCI(String(req.params.username || ''));
            if (!user) return res.status(404).json({ error: 'Brak użytkownika.' });
            let rate = null;
            if (user.country && payoutMethodsFor(user.country).includes('blik') && usdPln) { try { rate = (await usdPln()).rate || null; } catch (e) {} }
            res.json({ country: user.country || null, payoutMethods: user.country ? payoutMethodsFor(user.country) : [], usdPln: rate });
        } catch (e) { console.error('[kraj] odczyt:', e.message); res.status(500).json({ error: 'Błąd serwera.' }); }
    });

    // jednorazowy wybór kraju dla kont, które go jeszcze nie mają; zmiana później tylko przez Support
    app.post('/api/account-country', async (req, res) => {
        try {
            const country = cleanCountry(req.body.country);
            if (!isValidCountry(country)) return res.status(400).json({ error: 'Wybierz kraj z listy.' });
            const user = await findUserCI(String(req.body.username || ''));
            if (!user) return res.status(404).json({ error: 'Brak użytkownika.' });
            const updated = await User.findOneAndUpdate({ _id: user._id, country: null }, { $set: { country } }, { new: true });
            if (!updated) return res.status(409).json({ error: 'Kraj jest już ustawiony. Zmiana tylko przez Support.' });
            res.json({ success: true, country: updated.country, payoutMethods: payoutMethodsFor(updated.country) });
        } catch (e) { console.error('[kraj] zapis:', e.message); res.status(500).json({ error: 'Błąd serwera.' }); }
    });
}

// numer telefonu do BLIK-a (polski komórkowy, 9 cyfr; +48 / 48 na początku jest ucinane)
function normalizeBlikPhone(v) {
    let d = String(v || '').replace(/\D/g, '');
    if (d.length === 11 && d.startsWith('48')) d = d.slice(2);
    return /^[4-8]\d{8}$/.test(d) ? d : null;
}
const maskPhone = p => (p ? `${p.slice(0, 3)} *** ${p.slice(6)}` : '');

module.exports = { COUNTRIES, isValidCountry, cleanCountry, payoutMethodsFor, registerCountryRoutes, normalizeBlikPhone, maskPhone };
