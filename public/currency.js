// =================== WALUTA NA STRONIE (USD / PLN / EUR / NOK) ===================
// Wybór obok języka. Domyślnie wg kraju z konta (PL -> PLN, NO -> NOK, kraje euro -> EUR, reszta -> USD),
// a jak gracz sam wybierze, to zapamiętujemy jego wybór.
// Wszystkie kwoty w dolarach na stronie ($3.09 albo 3.09 USD) są w locie zamieniane na wybraną walutę.
// W pakietach (prawdziwe ceny w dolarach, np. własna kwota Robux) zostaje dolar, a obok przeliczenie: $25 (≈ 92,50 zł).
// To tylko wyświetlanie: wypłaty, punkty R$ i Discord zostają w USD.
(function () {
    const CUR = ['USD', 'PLN', 'EUR', 'NOK', 'KZT'];
    const LABEL = { USD: '$ USD', PLN: 'zł PLN', EUR: '€ EUR', NOK: 'kr NOK', KZT: '₸ KZT' };
    const EURO = new Set('AT BE HR CY EE FI FR DE GR IE IT LV LT LU MT NL PT SK SI ES AD MC SM VA ME XK'.split(' '));
    const LOCALES = { en: 'en-GB', pl: 'pl-PL', de: 'de-DE', ru: 'ru-RU', kk: 'kk-KZ' };
    const SKIP = 'script, style, textarea, input, select, option, noscript, .chat-msg, .no-cur, #curSelect, [contenteditable="true"]';
    const KEEP_USD = '#tab-bundles, #bundleModal';       // tu zostaje dolar + przeliczenie w nawiasie

    const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
    let rates = null;                                      // ile danej waluty za 1 USD
    let current = 'USD';

    function defaultCurrency() {
        const c = String(ls.get('rbx_country') || '').toUpperCase();
        if (c === 'PL') return 'PLN';
        if (c === 'NO') return 'NOK';
        if (c === 'KZ') return 'KZT';
        if (EURO.has(c)) return 'EUR';
        return 'USD';
    }
    function pick() {
        const manual = ls.get('rbx_currency');
        return CUR.includes(manual) ? manual : defaultCurrency();
    }

    // kwota (w USD) -> tekst w wybranej walucie
    function fmt(usd, cur) {
        cur = cur || current;
        const has = rates && rates[cur];
        const val = cur === 'USD' || !has ? usd : usd * rates[cur];
        const realCur = has ? cur : 'USD';
        const lang = ls.get('rbx_lang') || 'en';
        const small = Math.abs(val) > 0 && Math.abs(val) < 0.1;
        const num = new Intl.NumberFormat(LOCALES[lang] || 'en-GB', { minimumFractionDigits: small ? 3 : 2, maximumFractionDigits: small ? 3 : 2 }).format(val);
        if (realCur === 'USD') return '$' + num;
        if (realCur === 'EUR') return lang === 'en' ? '€' + num : num + ' €';
        if (realCur === 'PLN') return num + ' zł';
        if (realCur === 'KZT') return num + ' ₸';
        return num + ' kr';
    }
    window.rbxMoney = usd => fmt(Number(usd) || 0);

    // "1,234.56" / "0,025" / "12.5" -> liczba
    function parseNum(s) {
        if (s.indexOf('.') !== -1) return parseFloat(s.replace(/,/g, ''));
        const m = /^(\d+),(\d+)$/.exec(s);
        if (m) return (m[1] === '0' || m[2].length !== 3) ? parseFloat(m[1] + '.' + m[2]) : parseFloat(m[1] + m[2]);
        return parseFloat(s.replace(/,/g, ''));
    }

    // $3.09 / $ 3.09 / $3.09 USD / 3.09 USD   (R$ to punkty - tego nie ruszamy)
    const NUM = '(\\d{1,3}(?:,\\d{3})+(?:\\.\\d+)?|\\d+(?:[.,]\\d+)?)';
    // (bez "lookbehind", żeby działało też na starszych iPhone'ach: znak przed kwotą łapiemy w grupie 1 / 3)
    const RE = new RegExp('(^|[^A-Za-z0-9])\\$\\s?' + NUM + '(?:\\s?USD\\b)?|(^|[^A-Za-z0-9$.,])' + NUM + '\\s?USD\\b', 'g');

    function render(span) {
        const usd = parseFloat(span.dataset.usd);
        if (span.dataset.keep === '1') span.textContent = current === 'USD' || !rates ? span.dataset.orig : `${span.dataset.orig} (≈ ${fmt(usd)})`;
        else span.textContent = fmt(usd);
    }

    function wrapTextNode(node) {
        const text = node.nodeValue;
        if (!text || (text.indexOf('$') === -1 && text.indexOf('USD') === -1)) return;
        RE.lastIndex = 0;
        if (!RE.test(text)) return;
        RE.lastIndex = 0;
        const parent = node.parentElement;
        const keep = !!(parent && parent.closest(KEEP_USD));
        const frag = document.createDocumentFragment();
        let last = 0, m;
        while ((m = RE.exec(text))) {
            const pre = (m[1] !== undefined ? m[1] : m[3]) || '';
            const start = m.index + pre.length, matched = m[0].slice(pre.length);
            const usd = parseNum(m[2] || m[4]);
            if (!isFinite(usd)) continue;
            if (start > last) frag.appendChild(document.createTextNode(text.slice(last, start)));
            const span = document.createElement('span');
            span.className = 'rbx-cur'; span.dataset.usd = String(usd); span.dataset.orig = matched;
            if (keep) span.dataset.keep = '1';
            render(span);
            frag.appendChild(span);
            last = start + matched.length;
            if (pre.length) RE.lastIndex = last; // znak przed kwotą nie może zjeść następnej kwoty
        }
        if (last === 0) return;
        if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
        node.parentNode.replaceChild(frag, node);
    }

    function scan(root) {
        if (!root) return;
        if (root.nodeType === 3) { const p = root.parentElement; if (p && !p.closest(SKIP) && !p.closest('.rbx-cur')) wrapTextNode(root); return; }
        if (root.nodeType !== 1 || root.closest(SKIP) || root.closest('.rbx-cur')) return;
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
            acceptNode: n => { const p = n.parentElement; return !p || p.closest(SKIP) || p.closest('.rbx-cur') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; }
        });
        const list = []; while (walker.nextNode()) list.push(walker.currentNode);
        list.forEach(wrapTextNode);
    }
    function rerenderAll() { document.querySelectorAll('.rbx-cur').forEach(render); }

    // obserwujemy zmiany na stronie (nowe kwoty dopisywane przez skrypty)
    let pending = new Set(), timer = 0, observer = null;
    function flush() {
        timer = 0;
        const list = [...pending]; pending.clear();
        list.forEach(n => { if (n.isConnected) scan(n); });
        if (observer) observer.takeRecords();
    }
    function observe() {
        observer = new MutationObserver(recs => {
            for (const r of recs) {
                if (r.type === 'characterData') pending.add(r.target);
                else r.addedNodes.forEach(n => { if (n.nodeType === 1 || n.nodeType === 3) pending.add(n); });
            }
            if (pending.size && !timer) timer = setTimeout(flush, 30);
        });
        observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    }

    // ===================== wybór waluty obok języka =====================
    function buildSelect() {
        const lang = document.querySelector('header .lang-selector');
        if (!lang || document.getElementById('curSelect')) return;
        lang.style.display = 'flex'; lang.style.gap = '8px'; lang.style.flexWrap = 'wrap'; lang.style.justifyContent = 'center';
        const sel = document.createElement('select');
        sel.id = 'curSelect'; sel.setAttribute('aria-label', 'Currency');
        sel.innerHTML = CUR.map(c => `<option value="${c}">${LABEL[c]}</option>`).join('');
        sel.value = current;
        sel.onchange = () => { ls.set('rbx_currency', sel.value); setCurrency(sel.value); };
        lang.appendChild(sel);
    }
    function setCurrency(c) {
        current = CUR.includes(c) ? c : 'USD';
        const sel = document.getElementById('curSelect'); if (sel && sel.value !== current) sel.value = current;
        rerenderAll();
    }

    async function loadRates() {
        try {
            const r = await fetch('/api/fx');
            if (r.ok) { const d = await r.json(); if (d && d.rates) rates = d.rates; }
        } catch (e) {}
        rerenderAll();
    }

    // po zalogowaniu kraj może się pojawić dopiero po chwili (country.js) - wtedy ustawiamy domyślną walutę
    const origCheck = window.checkLoginStatus;
    if (typeof origCheck === 'function') {
        window.checkLoginStatus = function () {
            const r = origCheck.apply(this, arguments);
            setTimeout(() => { if (!CUR.includes(ls.get('rbx_currency'))) setCurrency(pick()); }, 1500);
            return r;
        };
    }
    const origLang = window.changeLang;
    if (typeof origLang === 'function') window.changeLang = function () { const r = origLang.apply(this, arguments); rerenderAll(); return r; };
    window.addEventListener('storage', e => { if (e.key === 'rbx_country' && !CUR.includes(ls.get('rbx_currency'))) setCurrency(pick()); });

    current = pick();
    buildSelect();
    scan(document.body);
    observe();
    loadRates();
})();
