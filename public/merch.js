// =================== MERCH NA STRONIE (zakładka Pakiety -> kafelek Merch) ===================
// Gracz wybiera produkt, wpisuje adres, sprawdza cenę w R$ (produkt + wysyłka do jego kraju) i zamawia.
// R$ schodzą od razu, a zamówienie sprawdza administracja na Discordzie.
(function () {
    const T = {
        en: { merchCat: 'Merch', merchCatDesc: 'Caps, keychains & more', merchTitle: 'RBX Rewards merch', merchIntro: 'Real RBX Rewards merch shipped to your door, worldwide. The price in R$ covers the product and shipping to your country. Our team approves every order before it goes to print.', merchSoon: 'Coming soon', merchPick: 'Order', merchMyTitle: 'Your merch orders', merchEmpty: 'No merch orders yet.', merchModalTitle: 'Shipping address', merchFirst: 'First name', merchLast: 'Last name', merchEmail: 'E-mail (optional, for tracking)', merchPhone: 'Phone (optional)', merchCountry: 'Country', merchState: 'State / region', merchCity: 'City', merchZip: 'Postal code', merchAddr1: 'Street and number', merchAddr2: 'Apartment, floor (optional)', merchCheck: 'Check price', merchOrderBtn: 'Order for {rs} R$', merchDelivery: 'Delivery: about {a}–{b} days', merchCustoms: '⚠️ Outside the EU your post office may charge customs or import VAT on delivery. You pay those yourself.', merchPrivacy: 'We use your address only to ship this order.', merchDone: 'Order placed! Our team will check it soon.', merchQuoteExpired: 'The price has expired, check it again.', merchStPending: 'WAITING FOR APPROVAL', merchStProcessing: 'WAITING FOR APPROVAL', merchStApproved: 'APPROVED - IN PRODUCTION', merchStCanceled: 'CANCELED - R$ REFUNDED', historyMerch: 'Merch order', historyMerchRefund: 'Merch refund', merchFill: 'Fill in the address first.' },
        pl: { merchCat: 'Merch', merchCatDesc: 'Czapki, breloczki i więcej', merchTitle: 'Merch RBX Rewards', merchIntro: 'Prawdziwy merch RBX Rewards z wysyłką do Twoich drzwi, na cały świat. Cena w R$ obejmuje produkt i wysyłkę do Twojego kraju. Każde zamówienie sprawdza nasz zespół, zanim pójdzie do druku.', merchSoon: 'Wkrótce', merchPick: 'Zamów', merchMyTitle: 'Twoje zamówienia merchu', merchEmpty: 'Brak zamówień merchu.', merchModalTitle: 'Adres wysyłki', merchFirst: 'Imię', merchLast: 'Nazwisko', merchEmail: 'E-mail (opcjonalnie, do śledzenia)', merchPhone: 'Telefon (opcjonalnie)', merchCountry: 'Kraj', merchState: 'Stan / region', merchCity: 'Miasto', merchZip: 'Kod pocztowy', merchAddr1: 'Ulica i numer', merchAddr2: 'Mieszkanie, piętro (opcjonalnie)', merchCheck: 'Sprawdź cenę', merchOrderBtn: 'Zamów za {rs} R$', merchDelivery: 'Dostawa: ok. {a}–{b} dni', merchCustoms: '⚠️ Poza UE poczta może pobrać przy odbiorze cło lub VAT importowy. Płacisz je sam.', merchPrivacy: 'Twojego adresu używamy tylko do wysyłki tego zamówienia.', merchDone: 'Zamówienie złożone! Nasz zespół wkrótce je sprawdzi.', merchQuoteExpired: 'Cena wygasła, sprawdź ją jeszcze raz.', merchStPending: 'CZEKA NA ZATWIERDZENIE', merchStProcessing: 'CZEKA NA ZATWIERDZENIE', merchStApproved: 'ZATWIERDZONE - W PRODUKCJI', merchStCanceled: 'ANULOWANE - ZWRÓCONO R$', historyMerch: 'Zamówienie merchu', historyMerchRefund: 'Zwrot za merch', merchFill: 'Najpierw uzupełnij adres.' },
        de: { merchCat: 'Merch', merchCatDesc: 'Caps, Schlüsselanhänger & mehr', merchTitle: 'RBX Rewards Merch', merchIntro: 'Echter RBX-Rewards-Merch, weltweit direkt zu dir nach Hause. Der Preis in R$ deckt Produkt und Versand in dein Land. Unser Team prüft jede Bestellung, bevor sie gedruckt wird.', merchSoon: 'Bald verfügbar', merchPick: 'Bestellen', merchMyTitle: 'Deine Merch-Bestellungen', merchEmpty: 'Noch keine Merch-Bestellungen.', merchModalTitle: 'Lieferadresse', merchFirst: 'Vorname', merchLast: 'Nachname', merchEmail: 'E-Mail (optional, für Sendungsverfolgung)', merchPhone: 'Telefon (optional)', merchCountry: 'Land', merchState: 'Bundesstaat / Region', merchCity: 'Stadt', merchZip: 'Postleitzahl', merchAddr1: 'Straße und Hausnummer', merchAddr2: 'Wohnung, Etage (optional)', merchCheck: 'Preis prüfen', merchOrderBtn: 'Für {rs} R$ bestellen', merchDelivery: 'Lieferung: ca. {a}–{b} Tage', merchCustoms: '⚠️ Außerhalb der EU können bei der Zustellung Zoll oder Einfuhrumsatzsteuer anfallen. Diese zahlst du selbst.', merchPrivacy: 'Deine Adresse nutzen wir nur für den Versand dieser Bestellung.', merchDone: 'Bestellung aufgegeben! Unser Team prüft sie bald.', merchQuoteExpired: 'Der Preis ist abgelaufen, prüfe ihn erneut.', merchStPending: 'WARTET AUF FREIGABE', merchStProcessing: 'WARTET AUF FREIGABE', merchStApproved: 'FREIGEGEBEN - IN PRODUKTION', merchStCanceled: 'STORNIERT - R$ ZURÜCKERSTATTET', historyMerch: 'Merch-Bestellung', historyMerchRefund: 'Merch-Rückerstattung', merchFill: 'Fülle zuerst die Adresse aus.' },
        ru: { merchCat: 'Мерч', merchCatDesc: 'Кепки, брелоки и другое', merchTitle: 'Мерч RBX Rewards', merchIntro: 'Настоящий мерч RBX Rewards с доставкой до двери по всему миру. Цена в R$ включает товар и доставку в вашу страну. Каждый заказ проверяет наша команда перед печатью.', merchSoon: 'Скоро', merchPick: 'Заказать', merchMyTitle: 'Ваши заказы мерча', merchEmpty: 'Заказов мерча пока нет.', merchModalTitle: 'Адрес доставки', merchFirst: 'Имя', merchLast: 'Фамилия', merchEmail: 'E-mail (необязательно, для отслеживания)', merchPhone: 'Телефон (необязательно)', merchCountry: 'Страна', merchState: 'Штат / регион', merchCity: 'Город', merchZip: 'Почтовый индекс', merchAddr1: 'Улица и дом', merchAddr2: 'Квартира, этаж (необязательно)', merchCheck: 'Узнать цену', merchOrderBtn: 'Заказать за {rs} R$', merchDelivery: 'Доставка: примерно {a}–{b} дней', merchCustoms: '⚠️ За пределами ЕС почта может взять пошлину или импортный НДС при получении. Их оплачиваете вы.', merchPrivacy: 'Ваш адрес используется только для доставки этого заказа.', merchDone: 'Заказ оформлен! Наша команда скоро его проверит.', merchQuoteExpired: 'Цена устарела, проверьте её снова.', merchStPending: 'ЖДЁТ ПОДТВЕРЖДЕНИЯ', merchStProcessing: 'ЖДЁТ ПОДТВЕРЖДЕНИЯ', merchStApproved: 'ПОДТВЕРЖДЁН - В ПРОИЗВОДСТВЕ', merchStCanceled: 'ОТМЕНЁН - R$ ВОЗВРАЩЕНЫ', historyMerch: 'Заказ мерча', historyMerchRefund: 'Возврат за мерч', merchFill: 'Сначала заполните адрес.' }
    };
    try { Object.keys(T).forEach(l => { if (typeof translations !== 'undefined' && translations[l]) Object.assign(translations[l], T[l]); }); } catch (e) {}

    const COUNTRIES = 'AD AE AR AT AU BA BE BG BR CA CH CL CO CY CZ DE DK EE ES FI FR GB GE GR HK HR HU ID IE IL IN IS IT JP KR LI LT LU LV MA MC MD ME MK MT MX MY NL NO NZ PE PH PL PT RO RS SA SE SG SI SK SM TH TR TW UA US UY VN ZA'.split(' ');
    const STATE_NEEDED = ['US', 'CA', 'AU'];
    const $ = id => document.getElementById(id);
    const tr = k => (typeof bt === 'function' ? bt(k) : k);
    const esc = s => (typeof escHtml === 'function' ? escHtml(s) : String(s));
    const lang = () => localStorage.getItem('rbx_lang') || 'en';
    let products = null, orders = [], current = null, quote = null, open = false;

    function countryName(cc) {
        try { return new Intl.DisplayNames([lang()], { type: 'region' }).of(cc) || cc; } catch (e) { return cc; }
    }

    // ---------- wstawienie kafelka, pudełka i okienka ----------
    // MERCH UKRYTY: true = karta Merch nie pojawia się na stronie (tłumaczenia do historii zostają). Włączenie: false tu i w merch.js
    const MERCH_HIDDEN = true;

    function inject() {
        if (MERCH_HIDDEN) return;
        const cats = document.querySelector('#tab-bundles .bundle-cats');
        if (!cats || $('merchCatCard')) return;
        const card = document.createElement('div');
        card.className = 'bundle-cat-card'; card.id = 'merchCatCard'; card.dataset.cat = 'merch';
        card.onclick = () => window.openMerch();
        card.innerHTML = '<div class="card-icon">🧢</div><h3 style="color: #fff;" id="merchCatName"></h3><p style="color: #a0a0b0; font-size: 0.85rem; margin-top: 5px;" id="merchCatDesc"></p>';
        cats.appendChild(card);

        const box = document.createElement('div');
        box.id = 'merchBox'; box.style.display = 'none'; box.style.textAlign = 'left';
        const offers = $('bundleOffersBox');
        offers.parentNode.insertBefore(box, offers.nextSibling);

        const modal = document.createElement('div');
        modal.className = 'modal'; modal.id = 'merchModal';
        modal.innerHTML = '<div class="modal-content" style="max-height: 90vh; overflow-y: auto;"><div id="merchModalBody"></div></div>';
        modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
        document.body.appendChild(modal);
        texts();
    }

    function texts() {
        if ($('merchCatName')) $('merchCatName').innerText = tr('merchCat');
        if ($('merchCatDesc')) $('merchCatDesc').innerText = tr('merchCatDesc');
    }

    // ---------- zakładka ----------
    async function loadProducts() {
        if (products) return;
        try { const r = await fetch('/api/merch/products'); products = (await r.json()).products || []; } catch (e) { products = []; }
    }
    async function loadOrders() {
        const u = localStorage.getItem('rbx_username'); if (!u) return;
        try { const r = await fetch('/api/merch-orders/' + encodeURIComponent(u)); orders = (await r.json()).orders || []; } catch (e) {}
    }

    window.openMerch = async function () {
        open = true;
        document.querySelectorAll('.bundle-cat-card').forEach(el => el.classList.toggle('active', el.dataset.cat === 'merch'));
        const offers = $('bundleOffersBox'); if (offers) offers.style.display = 'none';
        try { if (typeof bundleCategory !== 'undefined') bundleCategory = null; } catch (e) {}
        $('merchBox').style.display = 'block';
        render();
        await Promise.all([loadProducts(), loadOrders()]);
        render();
    };

    function render() {
        const box = $('merchBox'); if (!box || !open) return;
        const stMap = { pending: ['merchStPending', '#ffb703'], processing: ['merchStProcessing', '#ffb703'], approved: ['merchStApproved', '#00e676'], canceled: ['merchStCanceled', '#ff3333'] };
        let html = `<h3 style="color: #00e676; margin-top: 20px;">🧢 ${esc(tr('merchTitle'))}</h3>
            <p style="color: #a0a0b0; font-size: 0.85rem; margin-top: 5px;">${esc(tr('merchIntro'))}</p><div class="bundle-offers">`;
        (products || []).forEach(p => {
            const btn = p.available
                ? `<button class="btn-action" style="margin-top: 10px; padding: 8px 16px;" onclick="openMerchOrder('${esc(p.id)}')">${esc(tr('merchPick'))}</button>`
                : `<div style="color: #888; margin-top: 10px; font-weight: bold;">${esc(tr('merchSoon'))}</div>`;
            const imgs = (p.images && p.images.length ? p.images : [p.image]);
            const thumbs = imgs.length > 1 ? `<div style="display: flex; gap: 6px; justify-content: center; margin-bottom: 8px;">${imgs.map(u => `<img src="${esc(u)}" alt="" onclick="document.getElementById('merchImg_${esc(p.id)}').src=this.src" style="width: 44px; height: 44px; object-fit: cover; border-radius: 6px; border: 1px solid #333947; cursor: pointer;">`).join('')}</div>` : '';
            html += `<div class="bundle-offer" style="cursor: default;"><img id="merchImg_${esc(p.id)}" src="${esc(imgs[0])}" alt="" style="width: 100%; max-width: 220px; aspect-ratio: 1; object-fit: cover; border-radius: 10px; margin-bottom: 8px;">${thumbs}<h4>${esc(p.emoji)} ${esc(p.title)}</h4>${btn}</div>`;
        });
        html += `</div><h3 style="color: #fff; margin: 25px 0 12px;">${esc(tr('merchMyTitle'))}</h3>`;
        if (!orders.length) html += `<p style="color: #888;">${esc(tr('merchEmpty'))}</p>`;
        orders.forEach(o => {
            const st = stMap[o.status] || stMap.pending;
            const d = new Date(o.createdAt).toLocaleDateString();
            html += `<div class="bundle-card"><div style="display: flex; justify-content: space-between; gap: 10px; flex-wrap: wrap;">
                <h4 style="color: #fff; margin: 0;">${esc(o.emoji)} ${esc(o.title)}</h4>
                <span style="font-weight: bold; font-size: 0.8rem; color: ${st[1]};">${esc(tr(st[0]))}</span></div>
                <div class="goal-meta" style="margin-top: 6px;">${o.priceRs} R$ &nbsp;|&nbsp; ${esc(countryName(o.country))}, ${esc(o.city)} &nbsp;|&nbsp; ${esc(d)}</div></div>`;
        });
        box.innerHTML = html;
    }

    // ---------- okienko zamówienia ----------
    function field(id, key, attrs) { return `<input type="text" id="${id}" placeholder="${esc(tr(key))}" ${attrs || ''}>`; }

    window.openMerchOrder = function (productId) {
        current = (products || []).find(p => p.id === productId); if (!current) return;
        quote = null;
        const opts = COUNTRIES.map(cc => ({ cc, name: countryName(cc) })).sort((a, b) => a.name.localeCompare(b.name));
        const guess = lang() === 'pl' ? 'PL' : (lang() === 'de' ? 'DE' : '');
        $('merchModalBody').innerHTML = `
            <h3 style="color: #fff; margin-bottom: 5px;">${esc(tr('merchModalTitle'))}</h3>
            <p style="color: #00e676; font-weight: bold; margin-bottom: 15px;">${esc(current.emoji)} ${esc(current.title)}</p>
            <div style="display: flex; gap: 8px;">${field('mFirst', 'merchFirst', 'maxlength="25"')}${field('mLast', 'merchLast', 'maxlength="25"')}</div>
            <select id="mCountry"><option value="">${esc(tr('merchCountry'))}</option>${opts.map(o => `<option value="${o.cc}" ${o.cc === guess ? 'selected' : ''}>${esc(o.name)}</option>`).join('')}</select>
            <div id="mStateWrap" style="display: none;">${field('mState', 'merchState', 'maxlength="30"')}</div>
            ${field('mAddr1', 'merchAddr1', 'maxlength="35"')}
            ${field('mAddr2', 'merchAddr2', 'maxlength="35"')}
            <div style="display: flex; gap: 8px;">${field('mZip', 'merchZip', 'maxlength="15"')}${field('mCity', 'merchCity', 'maxlength="30"')}</div>
            ${field('mEmail', 'merchEmail', 'maxlength="80" inputmode="email"')}
            ${field('mPhone', 'merchPhone', 'maxlength="25" inputmode="tel"')}
            <p style="color: #a0a0b0; font-size: 0.8rem; text-align: left; margin-bottom: 10px;">${esc(tr('merchPrivacy'))}</p>
            <div id="mQuote" style="text-align: left; margin-bottom: 10px;"></div>
            <button class="btn-action" id="mBtn" style="width: 100%;" onclick="merchQuoteOrOrder()">${esc(tr('merchCheck'))}</button>
            <button style="background: transparent; color: #888; border: none; margin-top: 15px; cursor: pointer; width: 100%;" onclick="closeMerchModal()">${esc(tr('btnCancel'))}</button>`;
        const sel = $('mCountry');
        const syncState = () => { $('mStateWrap').style.display = STATE_NEEDED.includes(sel.value) ? 'block' : 'none'; };
        sel.onchange = () => { syncState(); resetQuote(); };
        syncState();
        $('merchModalBody').querySelectorAll('input').forEach(i => i.addEventListener('input', resetQuote));
        $('merchModal').style.display = 'flex';
    };

    function resetQuote() {
        if (!quote) return;
        quote = null; $('mQuote').innerHTML = ''; $('mBtn').innerText = tr('merchCheck');
    }
    function closeModal() { $('merchModal').style.display = 'none'; quote = null; }
    window.closeMerchModal = closeModal;

    function readAddress() {
        const v = id => ($(id) ? $(id).value.trim() : '');
        return { firstName: v('mFirst'), lastName: v('mLast'), country: v('mCountry'), state: v('mState'), addressLine1: v('mAddr1'), addressLine2: v('mAddr2'), postCode: v('mZip'), city: v('mCity'), email: v('mEmail'), phone: v('mPhone') };
    }

    window.merchQuoteOrOrder = async function () {
        const btn = $('mBtn'); if (!current || btn.disabled) return;
        btn.disabled = true;
        try {
            if (!quote) {
                const address = readAddress();
                if (!address.firstName || !address.lastName || !address.country || !address.addressLine1 || !address.city || !address.postCode) { alert(tr('merchFill')); return; }
                $('mQuote').innerHTML = '<p style="color: #a0a0b0;">...</p>';
                const r = await fetch('/api/merch/quote', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ productId: current.id, address }) });
                const d = await r.json();
                if (!r.ok || d.error) { $('mQuote').innerHTML = ''; alert('❌ ' + (d.error || 'Error')); return; }
                quote = d;
                const days = d.minDays ? `<p style="color: #a0a0b0; font-size: 0.85rem;">${esc(tr('merchDelivery').replace('{a}', d.minDays).replace('{b}', d.maxDays))}</p>` : '';
                const customs = d.outsideEu ? `<p style="color: #ffb703; font-size: 0.8rem; margin-top: 6px;">${esc(tr('merchCustoms'))}</p>` : '';
                $('mQuote').innerHTML = `<div class="bundle-price" style="color: #ffb703; font-weight: 900; font-size: 1.4rem;">${d.priceRs} R$</div>${days}${customs}`;
                btn.innerText = tr('merchOrderBtn').replace('{rs}', d.priceRs);
            } else {
                const r = await fetch('/api/merch/order', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ quoteId: quote.quoteId }) });
                const d = await r.json();
                if (!r.ok || d.error) { alert('❌ ' + (d.error || 'Error')); resetQuote(); return; }
                const bal = Math.floor(d.newBalance * 100) / 100;
                localStorage.setItem('rbx_points', d.newBalance);
                const pts = $('userPoints'); if (pts) pts.innerText = bal.toFixed(2);
                closeModal();
                alert('✅ ' + tr('merchDone'));
                await loadOrders(); render();
            }
        } catch (e) { alert('Connection Error'); }
        finally { btn.disabled = false; }
    };

    // ---------- współpraca z resztą strony ----------
    const origCat = window.openBundleCategory;
    if (typeof origCat === 'function') {
        window.openBundleCategory = async function (cat) {
            open = false;
            if ($('merchBox')) $('merchBox').style.display = 'none';
            return origCat.apply(this, arguments);
        };
    }
    const origLang = window.changeLang;
    if (typeof origLang === 'function') {
        window.changeLang = function () { const r = origLang.apply(this, arguments); texts(); render(); return r; };
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', inject); else inject();
})();
