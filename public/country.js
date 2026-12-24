// =================== KRAJ GRACZA NA STRONIE ===================
// 1) lista krajów w okienku rejestracji (pole #countryInput, widoczne tylko przy zakładaniu konta)
// 2) obowiązkowe okienko wyboru kraju dla zalogowanych kont, które jeszcze nie mają kraju
(function () {
    const T = {
        en: { phCountry: 'Choose your country', countryInvalid: 'Choose your country from the list.', countryModalTitle: '🌍 Choose your country', countryModalText: 'Pick the country you live in. It decides which payout methods are available to you.', countryLockNote: 'You choose it once. To change it later, contact Support.', btnCountrySave: 'Save', countrySaved: 'Country saved!', payMethodRevolut: '💳 Revolut', payMethodBlik: '📱 BLIK (transfer to phone)', phBlikPhone: 'Phone number (e.g. 600123456)', blikWarningInfo: '⚠️ Note: This phone number will be permanently linked to your account. It must be registered for BLIK phone transfers in your banking app. Payout is sent in PLN.', bundleUnavailable: 'Unavailable in your country', blikInvalidPhone: 'Invalid phone number. Enter 9 digits (e.g. 600123456).' },
        pl: { phCountry: 'Wybierz swój kraj', countryInvalid: 'Wybierz swój kraj z listy.', countryModalTitle: '🌍 Wybierz swój kraj', countryModalText: 'Wybierz kraj, w którym mieszkasz. Od niego zależy, jakie metody wypłat będą dla Ciebie dostępne.', countryLockNote: 'Wybierasz go raz. Zmiana później tylko przez Support.', btnCountrySave: 'Zapisz', countrySaved: 'Kraj zapisany!', payMethodRevolut: '💳 Revolut', payMethodBlik: '📱 BLIK (przelew na telefon)', phBlikPhone: 'Numer telefonu (np. 600123456)', blikWarningInfo: '⚠️ Uwaga: ten numer telefonu zostanie na stałe przypisany do konta. Musi być zarejestrowany do przelewów BLIK na telefon w Twojej aplikacji bankowej. Wypłata idzie w złotówkach.', bundleUnavailable: 'Niedostępne w Twoim kraju', blikInvalidPhone: 'Nieprawidłowy numer telefonu. Podaj 9 cyfr (np. 600123456).' },
        de: { phCountry: 'Wähle dein Land', countryInvalid: 'Wähle dein Land aus der Liste.', countryModalTitle: '🌍 Wähle dein Land', countryModalText: 'Wähle das Land, in dem du lebst. Davon hängt ab, welche Auszahlungsmethoden dir zur Verfügung stehen.', countryLockNote: 'Du wählst es einmal. Änderungen später nur über den Support.', btnCountrySave: 'Speichern', countrySaved: 'Land gespeichert!', payMethodRevolut: '💳 Revolut', payMethodBlik: '📱 BLIK (Überweisung aufs Handy)', phBlikPhone: 'Telefonnummer (z. B. 600123456)', blikWarningInfo: '⚠️ Hinweis: Diese Telefonnummer wird dauerhaft mit deinem Konto verknüpft. Sie muss in deiner Banking-App für BLIK-Überweisungen aufs Handy registriert sein. Auszahlung erfolgt in PLN.', bundleUnavailable: 'In deinem Land nicht verfügbar', blikInvalidPhone: 'Ungültige Telefonnummer. Gib 9 Ziffern ein (z. B. 600123456).' },
        ru: { phCountry: 'Выберите свою страну', countryInvalid: 'Выберите страну из списка.', countryModalTitle: '🌍 Выберите свою страну', countryModalText: 'Выберите страну, в которой вы живёте. От неё зависят доступные вам способы выплат.', countryLockNote: 'Страна выбирается один раз. Изменить её потом можно только через поддержку.', btnCountrySave: 'Сохранить', countrySaved: 'Страна сохранена!', payMethodRevolut: '💳 Revolut', payMethodBlik: '📱 BLIK (перевод на телефон)', phBlikPhone: 'Номер телефона (напр. 600123456)', blikWarningInfo: '⚠️ Внимание: этот номер телефона будет навсегда привязан к аккаунту. Он должен быть зарегистрирован для переводов BLIK на телефон в вашем банковском приложении. Выплата в злотых.', bundleUnavailable: 'Недоступно в вашей стране', blikInvalidPhone: 'Неверный номер телефона. Введите 9 цифр (напр. 600123456).' }
    };
    try { Object.keys(T).forEach(l => { if (typeof translations !== 'undefined' && translations[l]) Object.assign(translations[l], T[l]); }); } catch (e) {}

    const COUNTRIES = ('AD AE AF AG AI AL AM AO AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BW BY BZ ' +
        'CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR ' +
        'GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GT GU GW GY HK HN HR HT HU ID IE IL IM IN IQ IR IS IT JE JM JO JP ' +
        'KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ ' +
        'NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW ' +
        'SA SB SC SD SE SG SH SI SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TG TH TJ TK TL TM TN TO TR TT TV TW TZ ' +
        'UA UG US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW').split(' ');
    const $ = id => document.getElementById(id);
    const tr = k => (typeof bt === 'function' ? bt(k) : k);
    const lang = () => localStorage.getItem('rbx_lang') || 'en';
    const flag = cc => String.fromCodePoint(...[...cc].map(c => 0x1F1E6 + c.charCodeAt(0) - 65));

    function optionsHtml(selected) {
        let names;
        try { const dn = new Intl.DisplayNames([lang()], { type: 'region' }); names = COUNTRIES.map(cc => ({ cc, name: dn.of(cc) || cc })); }
        catch (e) { names = COUNTRIES.map(cc => ({ cc, name: cc })); }
        names.sort((a, b) => a.name.localeCompare(b.name, lang()));
        return `<option value="">${tr('phCountry')}</option>` + names.map(o => `<option value="${o.cc}"${o.cc === selected ? ' selected' : ''}>${flag(o.cc)} ${o.name}</option>`).join('');
    }
    function fillSelect(sel) { if (sel) { const v = sel.value; sel.innerHTML = optionsHtml(v); } }

    // ---------- okienko rejestracji ----------
    const origSetMode = window.setLoginMode;
    if (typeof origSetMode === 'function') {
        window.setLoginMode = function (mode) {
            const r = origSetMode.apply(this, arguments);
            const sel = $('countryInput');
            if (sel) { fillSelect(sel); sel.style.display = mode === 'register' ? '' : 'none'; }
            return r;
        };
    }

    // ---------- obowiązkowe okienko dla kont bez kraju ----------
    function buildModal() {
        if ($('countryModal')) return;
        const m = document.createElement('div');
        m.className = 'modal'; m.id = 'countryModal';
        m.innerHTML = `<div class="modal-content">
            <h3 style="color: #fff; margin-bottom: 10px;" id="countryModalTitle"></h3>
            <p style="color: #a0a0b0; font-size: 0.9rem; margin-bottom: 15px;" id="countryModalText"></p>
            <select id="countryModalSelect"></select>
            <p style="color: #ffb703; font-size: 0.8rem; text-align: left; margin-bottom: 12px;" id="countryLockNote"></p>
            <button class="btn-action" id="countryModalBtn" style="width: 100%;"></button>
        </div>`;
        document.body.appendChild(m);
        $('countryModalBtn').onclick = saveCountry;
    }
    function modalTexts() {
        if (!$('countryModal')) return;
        $('countryModalTitle').innerText = tr('countryModalTitle');
        $('countryModalText').innerText = tr('countryModalText');
        $('countryLockNote').innerText = tr('countryLockNote');
        $('countryModalBtn').innerText = tr('btnCountrySave');
        fillSelect($('countryModalSelect'));
    }

    let checking = false;
    async function ensureCountry() {
        const user = localStorage.getItem('rbx_username');
        if (!user || checking) return;
        checking = true;
        try {
            const r = await fetch('/api/account-country/' + encodeURIComponent(user));
            if (!r.ok) return;
            const d = await r.json();
            if (d.country) { localStorage.setItem('rbx_country', d.country); return; }
            buildModal(); modalTexts();
            $('countryModal').style.display = 'flex';
        } catch (e) {} finally { checking = false; }
    }

    async function saveCountry() {
        const country = $('countryModalSelect').value;
        if (!country) return alert(tr('countryInvalid'));
        const btn = $('countryModalBtn'); btn.disabled = true;
        try {
            const r = await fetch('/api/account-country', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ country }) });
            const d = await r.json().catch(() => ({}));
            if (r.ok && d.success) {
                localStorage.setItem('rbx_country', d.country);
                $('countryModal').style.display = 'none';
                try { bundleOffersData = null; } catch (e) {} // ceny pakietów zależą od kraju
                alert('✅ ' + tr('countrySaved'));
            } else if (r.status === 409) {
                $('countryModal').style.display = 'none';
            } else alert('❌ ' + (d.error || 'Error'));
        } catch (e) { alert('Connection Error'); }
        btn.disabled = false;
    }

    // po każdym sprawdzeniu logowania (start strony, zalogowanie) sprawdzamy kraj
    const origCheck = window.checkLoginStatus;
    if (typeof origCheck === 'function') {
        window.checkLoginStatus = function () {
            const r = origCheck.apply(this, arguments);
            ensureCountry();
            return r;
        };
    }
    const origLang = window.changeLang;
    if (typeof origLang === 'function') {
        window.changeLang = function () { const r = origLang.apply(this, arguments); fillSelect($('countryInput')); modalTexts(); return r; };
    }
})();
