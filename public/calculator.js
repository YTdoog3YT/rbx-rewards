// =================== ZAKŁADKA "KALKULATOR WALUT" ===================
// Wpisujesz kwotę w R$, USD, PLN, EUR albo NOK -> od razu widać ją we wszystkich pozostałych.
// R$ liczone po stałym przeliczniku wypłat (1 R$ = 0,025 USD), waluty po średnim kursie NBP (/api/fx).
(function () {
    const RS_USD = 0.025;
    const UNITS = ['RS', 'USD', 'PLN', 'EUR', 'NOK', 'KZT'];
    const NAME = { RS: 'R$', USD: 'USD', PLN: 'PLN', EUR: 'EUR', NOK: 'NOK', KZT: 'KZT' };
    const FLAG = { RS: '💎', USD: '🇺🇸', PLN: '🇵🇱', EUR: '🇪🇺', NOK: '🇳🇴', KZT: '🇰🇿' };
    const LOCALES = { en: 'en-GB', pl: 'pl-PL', de: 'de-DE', ru: 'ru-RU', kk: 'kk-KZ' };
    const T = {
        en: { navCalc: 'Currency calculator', navCalcMob: 'Calculator', calcTitle: 'Currency calculator', calcAmount: 'Amount', calcFrom: 'Currency',
            calcIntro: 'Check how much your R$ points are worth, or convert between USD, PLN, EUR, NOK and KZT.',
            calcRate: 'Rates: National Bank of Poland (NBP), table from {d}. R$: 1 R$ = $0.025 (payout rate, without promotions).',
            calcNoRates: 'Exchange rates are unavailable right now. Only R$ ⇄ USD is shown.', calcNote: 'Average exchange rates for information only. Your bank or Revolut may use a slightly different rate.' },
        pl: { navCalc: 'Kalkulator walut', navCalcMob: 'Kalkulator', calcTitle: 'Kalkulator walut', calcAmount: 'Kwota', calcFrom: 'Waluta',
            calcIntro: 'Sprawdź, ile są warte Twoje punkty R$, albo przelicz między USD, PLN, EUR, NOK i KZT.',
            calcRate: 'Kursy: Narodowy Bank Polski (NBP), tabela z {d}. R$: 1 R$ = 0,025 USD (przelicznik wypłat, bez promocji).',
            calcNoRates: 'Kursy walut są chwilowo niedostępne. Pokazujemy tylko R$ ⇄ USD.', calcNote: 'Średnie kursy, tylko do orientacji. Twój bank lub Revolut mogą przeliczyć minimalnie inaczej.' },
        de: { navCalc: 'Währungsrechner', navCalcMob: 'Rechner', calcTitle: 'Währungsrechner', calcAmount: 'Betrag', calcFrom: 'Währung',
            calcIntro: 'Prüfe, wie viel deine R$-Punkte wert sind, oder rechne zwischen USD, PLN, EUR, NOK und KZT um.',
            calcRate: 'Kurse: Polnische Nationalbank (NBP), Tabelle vom {d}. R$: 1 R$ = 0,025 USD (Auszahlungskurs, ohne Aktionen).',
            calcNoRates: 'Wechselkurse sind gerade nicht verfügbar. Es wird nur R$ ⇄ USD angezeigt.', calcNote: 'Durchschnittskurse nur zur Orientierung. Deine Bank oder Revolut kann leicht anders umrechnen.' },
        ru: { navCalc: 'Калькулятор валют', navCalcMob: 'Калькулятор', calcTitle: 'Калькулятор валют', calcAmount: 'Сумма', calcFrom: 'Валюта',
            calcIntro: 'Узнайте, сколько стоят ваши баллы R$, или пересчитайте между USD, PLN, EUR, NOK и KZT.',
            calcRate: 'Курсы: Национальный банк Польши (NBP), таблица от {d}. R$: 1 R$ = 0,025 USD (курс выплат, без акций).',
            calcNoRates: 'Курсы валют сейчас недоступны. Показан только пересчёт R$ ⇄ USD.', calcNote: 'Средние курсы только для ориентира. Ваш банк или Revolut могут пересчитать немного иначе.' }
    };
    try { Object.keys(T).forEach(l => { if (typeof translations !== 'undefined' && translations[l]) Object.assign(translations[l], T[l]); }); } catch (e) {}

    const $ = id => document.getElementById(id);
    const tr = k => (typeof bt === 'function' ? bt(k) : k);
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const lang = () => { try { return localStorage.getItem('rbx_lang') || 'en'; } catch (e) { return 'en'; } };

    let fx = null, loading = null;
    async function loadFx() {
        if (fx) return fx;
        if (!loading) loading = fetch('/api/fx').then(r => r.ok ? r.json() : null).then(d => { fx = d && d.rates ? d : null; loading = null; return fx; }).catch(() => { loading = null; return null; });
        return loading;
    }
    // ile USD to 1 jednostka
    const usdPer = u => u === 'RS' ? RS_USD : (u === 'USD' ? 1 : (fx && fx.rates[u] ? 1 / fx.rates[u] : null));

    const css = document.createElement('style');
    css.textContent = `
        .calc-box { text-align: left; }
        .calc-intro { color: #a0a0b0; margin: 0 0 18px 0; }
        .calc-input { display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 18px; }
        .calc-input label { display: block; color: #a0a0b0; font-size: 0.8rem; margin-bottom: 5px; font-weight: bold; text-transform: uppercase; letter-spacing: 0.5px; }
        .calc-input .calc-field { flex: 1 1 200px; }
        .calc-input .calc-cur { flex: 0 0 150px; }
        .calc-input input, .calc-input select { width: 100%; padding: 12px; border-radius: 8px; border: 1px solid #333947; background: #0f1115; color: #fff; font-size: 1.1rem; font-weight: bold; box-sizing: border-box; }
        .calc-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 12px; }
        .calc-card { background: #14171d; border: 1px solid #2a2e39; border-radius: 10px; padding: 14px 16px; }
        .calc-card.is-src { border-color: #00e676; }
        .calc-card .calc-code { color: #a0a0b0; font-size: 0.85rem; font-weight: bold; }
        .calc-card .calc-val { color: #fff; font-size: 1.35rem; font-weight: 900; margin-top: 4px; word-break: break-all; }
        .calc-card.is-rs .calc-val { color: #ffb703; }
        .calc-foot { color: #8a90a0; font-size: 0.8rem; margin-top: 16px; line-height: 1.5; }
        .side-nav .nav-item span[data-lang="navCalc"]::before, #mob-nav-calc > span::before, .section-title[data-lang="calcTitle"]::before {
            content: ''; display: inline-block; flex-shrink: 0; background-color: currentColor;
            --ico: url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23000%22 stroke-width=%222%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Crect x=%225%22 y=%222.5%22 width=%2214%22 height=%2219%22 rx=%222%22/%3E%3Cpath d=%22M8 6.5h8v3H8z%22/%3E%3Cpath d=%22M8.5 13h.01M12 13h.01M15.5 13h.01M8.5 16.5h.01M12 16.5h.01M15.5 16.5h.01%22/%3E%3C/svg%3E");
            -webkit-mask: var(--ico) center / contain no-repeat; mask: var(--ico) center / contain no-repeat; }
        .side-nav .nav-item span[data-lang="navCalc"]::before { width: 18px; height: 18px; vertical-align: -3px; margin-right: 10px; }
        #mob-nav-calc > span::before { display: block; width: 22px; height: 22px; margin: 0 auto 4px auto; }
        .section-title[data-lang="calcTitle"]::before { width: 0.95em; height: 0.95em; vertical-align: -0.12em; margin-right: 0.45em; background-color: #00e676; }
    `;
    document.head.appendChild(css);

    function inject() {
        const lb = $('nav-leaderboard');
        if (lb && !$('nav-calc')) lb.insertAdjacentHTML('afterend', `<a id="nav-calc" class="nav-item" onclick="switchTab('calc')"><span data-lang="navCalc">${esc(tr('navCalc'))}</span></a>`);
        const mlb = $('mob-nav-leaderboard');
        if (mlb && !$('mob-nav-calc')) mlb.insertAdjacentHTML('afterend', `<div class="nav-item" id="mob-nav-calc" onclick="switchTab('calc')"><span></span> <div data-lang="navCalcMob">${esc(tr('navCalcMob'))}</div></div>`);
        const anchor = $('tab-leaderboard');
        if (anchor && !$('tab-calc')) anchor.insertAdjacentHTML('afterend', `
      <main id="tab-calc" style="display: none;">
        <h2 class="section-title" data-lang="calcTitle">${esc(tr('calcTitle'))}</h2>
        <div class="content-box calc-box no-cur">
          <p class="calc-intro" data-lang="calcIntro">${esc(tr('calcIntro'))}</p>
          <div class="calc-input">
            <div class="calc-field"><label data-lang="calcAmount">${esc(tr('calcAmount'))}</label><input type="number" id="calcAmount" min="0" step="any" value="100" inputmode="decimal"></div>
            <div class="calc-cur"><label data-lang="calcFrom">${esc(tr('calcFrom'))}</label><select id="calcFrom">${UNITS.map(u => `<option value="${u}">${FLAG[u]} ${NAME[u]}</option>`).join('')}</select></div>
          </div>
          <div class="calc-grid" id="calcGrid"></div>
          <p class="calc-foot" id="calcFoot"></p>
        </div>
      </main>`);
        const a = $('calcAmount'), f = $('calcFrom');
        if (a && !a.dataset.ready) {
            a.dataset.ready = '1';
            a.addEventListener('input', render);
            f.addEventListener('change', render);
        }
    }

    function fmt(v, u) {
        const small = Math.abs(v) > 0 && Math.abs(v) < 1;
        const num = new Intl.NumberFormat(LOCALES[lang()] || 'en-GB', { minimumFractionDigits: 2, maximumFractionDigits: small ? 4 : 2 }).format(v);
        return u === 'RS' ? num + ' R$' : num + ' ' + u;
    }

    function render() {
        const grid = $('calcGrid'); if (!grid) return;
        const amount = Math.max(0, parseFloat(String($('calcAmount').value).replace(',', '.')) || 0);
        const from = $('calcFrom').value;
        const fromUsd = usdPer(from);
        const units = fx ? UNITS.filter(u => usdPer(u) != null) : ['RS', 'USD'];
        if (fromUsd == null) { grid.innerHTML = ''; $('calcFoot').innerText = tr('calcNoRates'); return; }
        const usd = amount * fromUsd;
        grid.innerHTML = units.map(u => {
            const val = usd / usdPer(u);
            return `<div class="calc-card${u === from ? ' is-src' : ''}${u === 'RS' ? ' is-rs' : ''}"><div class="calc-code">${FLAG[u]} ${NAME[u]}</div><div class="calc-val">${esc(fmt(val, u))}</div></div>`;
        }).join('');
        let d = fx && fx.date ? fx.date : '';
        try { if (d) d = new Date(d + 'T12:00:00').toLocaleDateString(LOCALES[lang()] || 'en-GB'); } catch (e) {}
        $('calcFoot').innerText = fx ? tr('calcRate').replace('{d}', d) + ' ' + tr('calcNote') : tr('calcNoRates');
    }

    async function open() {
        const f = $('calcFrom');
        if (f && !f.dataset.init) { f.dataset.init = '1'; f.value = 'RS'; } // na start: ile są warte punkty R$
        render();
        await loadFx();
        render();
    }

    const origSwitch = window.switchTab;
    if (typeof origSwitch === 'function') {
        window.switchTab = function (tabId) {
            const t = $('tab-calc'); if (t) t.style.display = 'none';
            const r = origSwitch.apply(this, arguments);
            if (tabId === 'calc') open();
            return r;
        };
    }
    const origLang = window.changeLang;
    if (typeof origLang === 'function') window.changeLang = function () { const r = origLang.apply(this, arguments); render(); return r; };

    inject();
})();
