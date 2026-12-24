// =================== ZDJĘCIA PROFILOWE NA STRONIE ===================
// 1) przy każdym nicku (pasek aktywności, ranking, czat, wypłaty, górny pasek) pokazuje profilowe albo pad 🎮
// 2) w Ustawieniach -> Dane konta: wgrywanie zdjęcia (zmniejszane do 256x256 jeszcze w przeglądarce)
// 3) okienka: "czeka na weryfikację" oraz decyzja administracji (zaakceptowane / odrzucone)
(function () {
    const T = {
        en: { avAlreadyPending: 'Your previous picture is still waiting for verification. You can send a new one after our team decides.', avRules: 'Only your own photo. Nothing vulgar, sexual or offensive, no photos of other people.', avRulesLink: 'Picture rules →', avTitle: 'Profile picture', avChange: 'Change picture', avPending: '⏳ Waiting for verification', avPendingTitle: 'Picture sent!',
            avPendingText: 'Your new profile picture is waiting for verification by our team. Until then, everyone will see your current picture.',
            avOkTitle: 'Profile picture accepted ✅', avOkText: 'Your profile picture has been accepted and is now visible to everyone.',
            avNoTitle: 'Profile picture rejected ❌', avNoText: 'Your profile picture has been rejected by our team. You can upload a different one in Settings.',
            avBadFile: 'Choose a JPG, PNG or WEBP picture.', avLimit: 'Too many picture changes today. Try again tomorrow.', avBot: 'Could not send the picture for verification. Try again in a few minutes.',
            avOkBtn: 'OK', avSending: 'Sending...' },
        pl: { avAlreadyPending: 'Twoje poprzednie zdjęcie wciąż czeka na weryfikację. Nowe możesz wysłać, gdy administracja zdecyduje.', avRules: 'Tylko Twoje własne zdjęcie. Nic wulgarnego, erotycznego ani obraźliwego, żadnych zdjęć innych osób.', avRulesLink: 'Zasady zdjęć →', avTitle: 'Zdjęcie profilowe', avChange: 'Zmień zdjęcie', avPending: '⏳ Czeka na weryfikację', avPendingTitle: 'Zdjęcie wysłane!',
            avPendingText: 'Twoje nowe zdjęcie profilowe oczekuje na weryfikację przez naszą administrację. Do tego czasu wszyscy widzą Twoje obecne zdjęcie.',
            avOkTitle: 'Profilowe zaakceptowane ✅', avOkText: 'Twoje zdjęcie profilowe zostało zaakceptowane i jest już widoczne dla wszystkich.',
            avNoTitle: 'Profilowe odrzucone ❌', avNoText: 'Twoje zdjęcie profilowe zostało odrzucone przez administrację. Możesz wgrać inne w Ustawieniach.',
            avBadFile: 'Wybierz zdjęcie JPG, PNG albo WEBP.', avLimit: 'Za dużo zmian zdjęcia dzisiaj. Spróbuj jutro.', avBot: 'Nie udało się wysłać zdjęcia do weryfikacji. Spróbuj za kilka minut.',
            avOkBtn: 'OK', avSending: 'Wysyłanie...' },
        de: { avAlreadyPending: 'Dein vorheriges Bild wartet noch auf die Prüfung. Ein neues kannst du senden, sobald unser Team entschieden hat.', avRules: 'Nur ein Foto von dir selbst. Nichts Vulgäres, Sexuelles oder Beleidigendes, keine Fotos anderer Personen.', avRulesLink: 'Bildregeln →', avTitle: 'Profilbild', avChange: 'Bild ändern', avPending: '⏳ Wartet auf Prüfung', avPendingTitle: 'Bild gesendet!',
            avPendingText: 'Dein neues Profilbild wartet auf die Prüfung durch unser Team. Bis dahin sehen alle dein aktuelles Bild.',
            avOkTitle: 'Profilbild angenommen ✅', avOkText: 'Dein Profilbild wurde angenommen und ist jetzt für alle sichtbar.',
            avNoTitle: 'Profilbild abgelehnt ❌', avNoText: 'Dein Profilbild wurde von unserem Team abgelehnt. Du kannst in den Einstellungen ein anderes hochladen.',
            avBadFile: 'Wähle ein JPG-, PNG- oder WEBP-Bild.', avLimit: 'Zu viele Bildänderungen heute. Versuch es morgen wieder.', avBot: 'Das Bild konnte nicht zur Prüfung gesendet werden. Versuch es in ein paar Minuten.',
            avOkBtn: 'OK', avSending: 'Wird gesendet...' },
        ru: { avAlreadyPending: 'Ваше предыдущее фото ещё ожидает проверки. Новое можно отправить после решения администрации.', avRules: 'Только ваше собственное фото. Ничего непристойного, сексуального или оскорбительного, никаких фото других людей.', avRulesLink: 'Правила фото →', avTitle: 'Фото профиля', avChange: 'Сменить фото', avPending: '⏳ Ожидает проверки', avPendingTitle: 'Фото отправлено!',
            avPendingText: 'Ваше новое фото профиля ожидает проверки нашей командой. До этого все будут видеть ваше текущее фото.',
            avOkTitle: 'Фото профиля принято ✅', avOkText: 'Ваше фото профиля принято и теперь видно всем.',
            avNoTitle: 'Фото профиля отклонено ❌', avNoText: 'Ваше фото профиля отклонено администрацией. Вы можете загрузить другое в настройках.',
            avBadFile: 'Выберите фото JPG, PNG или WEBP.', avLimit: 'Слишком много смен фото за сегодня. Попробуйте завтра.', avBot: 'Не удалось отправить фото на проверку. Попробуйте через несколько минут.',
            avOkBtn: 'OK', avSending: 'Отправка...' }
    };
    try { Object.keys(T).forEach(l => { if (typeof translations !== 'undefined' && translations[l]) Object.assign(translations[l], T[l]); }); } catch (e) {}

    const $ = id => document.getElementById(id);
    const tr = k => (typeof bt === 'function' ? bt(k) : k);
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const me = () => { try { return localStorage.getItem('rbx_username') || ''; } catch (e) { return ''; } };
    const keyOf = u => String(u || '').trim().toLowerCase();
    const PAD = '🎮';
    const setText = (el, txt) => { if (el && el.innerText !== txt) el.innerText = txt; };

    const css = document.createElement('style');
    css.textContent = `
        .rbx-av { width: 22px; height: 22px; border-radius: 50%; object-fit: cover; vertical-align: middle; margin-right: 6px; display: inline-block; background: #14171d; }
        .rbx-av-pad { margin-right: 5px; }
        /* ranking: duże profilowe na podium, nick wyśrodkowany pod zdjęciem */
        .podium-step { height: auto !important; display: flex; flex-direction: column; align-items: center; }
        .podium-1 { min-height: 280px; } .podium-2 { min-height: 245px; } .podium-3 { min-height: 215px; }
        .podium-avatar { font-size: 2.2rem !important; margin-bottom: 6px !important; line-height: 1; }
        .podium-name { display: flex; flex-direction: column; align-items: center; gap: 10px; width: 100%; }
        .podium-name [data-player] { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .podium-name .rbx-av, .podium-name .rbx-av-pad { width: 96px; height: 96px; margin: 0; border-radius: 50%; border: 3px solid #c0c0c0; box-shadow: 0 8px 22px rgba(0, 0, 0, 0.45); }
        .podium-name .rbx-av-pad { display: flex; align-items: center; justify-content: center; font-size: 2.8rem; background: #14171d; }
        .podium-1 .podium-name .rbx-av, .podium-1 .podium-name .rbx-av-pad { width: 116px; height: 116px; border-color: #ffd700; box-shadow: 0 0 26px rgba(255, 215, 0, 0.35); }
        .podium-1 .podium-name .rbx-av-pad { font-size: 3.3rem; }
        .podium-3 .podium-name .rbx-av, .podium-3 .podium-name .rbx-av-pad { border-color: #cd7f32; }
        @media (max-width: 768px) {
            .podium-1 { min-height: 220px; } .podium-2 { min-height: 195px; } .podium-3 { min-height: 175px; }
            .podium-name .rbx-av, .podium-name .rbx-av-pad { width: 62px; height: 62px; font-size: 1.9rem; }
            .podium-1 .podium-name .rbx-av, .podium-1 .podium-name .rbx-av-pad { width: 74px; height: 74px; font-size: 2.2rem; }
        }
        .rbx-av-me { width: 38px; height: 38px; margin: 0; border: 2px solid #00e676; flex: 0 0 auto; align-self: center; }
        .av-set-preview { width: 64px; height: 64px; border-radius: 50%; object-fit: cover; border: 2px solid #00e676; background: #14171d; display: inline-flex; align-items: center; justify-content: center; font-size: 30px; }
        .av-set-pending { color: #ffb703; font-size: 0.85rem; font-weight: bold; }
        .av-set-rules { flex-basis: 100%; color: #8a90a0; font-size: 0.8rem; line-height: 1.45; }
        .av-set-rules a { color: #00e676; font-weight: bold; text-decoration: none; margin-left: 4px; white-space: nowrap; }
        .av-modal { position: fixed; inset: 0; background: rgba(0, 0, 0, 0.7); display: flex; align-items: center; justify-content: center; z-index: 100000; padding: 20px; }
        .av-modal-box { background: #181b22; border: 1px solid #2a2e39; border-radius: 14px; padding: 26px 24px; max-width: 380px; width: 100%; text-align: center; box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5); }
        .av-modal-box h3 { color: #fff; margin: 0 0 10px 0; font-size: 1.25rem; }
        .av-modal-box p { color: #a0a0b0; margin: 0 0 18px 0; line-height: 1.5; }
        .av-modal-box .av-modal-img { width: 84px; height: 84px; border-radius: 50%; object-fit: cover; margin-bottom: 12px; border: 3px solid #00e676; }
        .av-modal-box button { width: 100%; background: #00e676; color: #000; border: none; border-radius: 8px; padding: 11px; font-weight: bold; font-size: 1rem; cursor: pointer; }
    `;
    document.head.appendChild(css);

    // ===================== kto ma profilowe (pamięć podręczna) =====================
    const known = new Map();       // nick (małe litery) -> wersja (0 = brak profilowego)
    let queue = new Set(), timer = 0;
    const urlOf = (nick, v) => `/api/avatar/${encodeURIComponent(keyOf(nick))}?v=${v}`;

    async function lookup() {
        timer = 0;
        const names = [...queue].filter(n => !known.has(n)); queue.clear();
        for (let i = 0; i < names.length; i += 100) {
            const part = names.slice(i, i + 100);
            try {
                const r = await fetch('/api/avatars?u=' + encodeURIComponent(part.join(',')));
                const d = r.ok ? await r.json() : {};
                part.forEach(n => known.set(n, d[n] || 0));
            } catch (e) { part.forEach(n => known.set(n, 0)); }
        }
        decorateAll();
    }
    function want(nick) { const k = keyOf(nick); if (!k || known.has(k)) return; queue.add(k); if (!timer) timer = setTimeout(lookup, 120); }

    function imgEl(nick, v, cls) {
        const img = document.createElement('img');
        img.className = cls || 'rbx-av'; img.alt = ''; img.loading = 'lazy'; img.src = urlOf(nick, v);
        img.onerror = () => { const s = document.createElement('span'); s.className = 'rbx-av-pad'; s.textContent = PAD; img.replaceWith(s); };
        return img;
    }

    // przy nicku: profilowe albo pad. Stare ikonki 🎮 / 👤 przed nickiem zamieniamy, żeby nie było dwóch.
    function decorate(el) {
        const nick = el.getAttribute('data-player'); const k = keyOf(nick);
        if (!k) return;
        if (!known.has(k)) { want(nick); return; }
        const v = known.get(k);
        if (el.dataset.av === String(v)) return;
        el.dataset.av = String(v);
        const prev = el.previousSibling;
        if (prev && prev.nodeType === 1 && (prev.classList.contains('rbx-av') || prev.classList.contains('rbx-av-pad'))) prev.remove();
        else if (prev && prev.nodeType === 3 && /(🎮|👤)\s*$/.test(prev.textContent)) prev.textContent = prev.textContent.replace(/(🎮|👤)\s*$/, '');
        let node;
        if (v) node = imgEl(nick, v);
        else { node = document.createElement('span'); node.className = 'rbx-av-pad'; node.textContent = PAD; }
        el.parentNode.insertBefore(node, el);
    }
    function decorateMe() {
        const box = $('loggedUserName'); if (!box) return;
        const nick = me(); const k = keyOf(nick);
        const old = document.querySelector('.rbx-av-me');
        if (!k) { if (old) old.remove(); return; }
        if (!known.has(k)) { want(nick); return; }
        const v = known.get(k);
        if (old && old.dataset.v === String(v)) return;
        if (old) old.remove();
        if (!v) return;
        const img = imgEl(nick, v, 'rbx-av rbx-av-me'); img.dataset.v = String(v);
        const btn = $('logoutBtn') && $('logoutBtn').contains(box) ? $('logoutBtn') : box; // obok przycisku "Wyloguj", nie w środku
        btn.parentNode.insertBefore(img, btn);
    }
    function decorateAll() {
        document.querySelectorAll('[data-player]').forEach(el => { if (!el.closest('.av-skip')) decorate(el); });
        decorateMe();
        renderSettingsRow();
    }

    let moTimer = 0;
    new MutationObserver(() => { if (!moTimer) moTimer = setTimeout(() => { moTimer = 0; decorateAll(); }, 150); })
        .observe(document.documentElement, { childList: true, subtree: true });

    // ===================== okienka =====================
    function modal(title, text, imgSrc, onOk) {
        const old = $('avModal'); if (old) old.remove();
        const m = document.createElement('div'); m.className = 'av-modal'; m.id = 'avModal';
        m.innerHTML = `<div class="av-modal-box">${imgSrc ? `<img class="av-modal-img" src="${esc(imgSrc)}" alt="">` : ''}<h3>${esc(title)}</h3><p>${esc(text)}</p><button type="button">${esc(tr('avOkBtn'))}</button></div>`;
        m.querySelector('button').onclick = () => { m.remove(); if (onOk) onOk(); };
        document.body.appendChild(m);
    }

    // ===================== stan mojego profilowego + decyzje =====================
    let status = null, statusBusy = false, shownNotice = null;
    async function loadStatus() {
        const nick = me(); if (!nick || statusBusy) return;
        statusBusy = true;
        try {
            const r = await fetch('/api/avatar-status/' + encodeURIComponent(nick));
            if (r.ok) {
                status = await r.json();
                const k = keyOf(nick);
                if (known.get(k) !== status.v) { known.set(k, status.v || 0); decorateAll(); }
                if (status.notice && shownNotice !== status.notice) showNotice(status.notice);
            }
        } catch (e) {}
        statusBusy = false;
        renderSettingsRow();
    }
    function showNotice(kind) {
        shownNotice = kind;
        const ok = kind === 'approved';
        const v = known.get(keyOf(me()));
        modal(tr(ok ? 'avOkTitle' : 'avNoTitle'), tr(ok ? 'avOkText' : 'avNoText'), ok && v ? urlOf(me(), v) : '', async () => {
            try { await fetch('/api/avatar/notice-seen', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }); } catch (e) {}
            shownNotice = null; if (status) status.notice = null;
        });
    }
    setInterval(() => { if (document.visibilityState === 'visible' && me()) loadStatus(); }, 20000);

    // ===================== Ustawienia -> Dane konta -> Zdjęcie profilowe =====================
    function renderSettingsRow() {
        const nameRow = $('setAccName') ? $('setAccName').closest('.set-row') : null;
        if (!nameRow) return;
        let row = $('avSetRow');
        if (!row) {
            row = document.createElement('div'); row.className = 'set-row'; row.id = 'avSetRow';
            row.innerHTML = `<div class="set-label" data-lang="avTitle"></div><div class="set-value" style="display: flex; align-items: center; gap: 12px;"><span id="avSetPreview"></span><span id="avSetPending" class="av-set-pending"></span></div>
                <button class="set-btn" id="avSetBtn" data-lang="avChange"></button><input type="file" id="avSetFile" accept="image/jpeg,image/png,image/webp" style="display: none;">
                <div class="av-set-rules"><span id="avSetRules"></span><a href="/terms.html#avatars" target="_blank" rel="noopener" id="avSetRulesLink"></a></div>`;
            nameRow.parentNode.insertBefore(row, nameRow);
            $('avSetBtn').onclick = () => $('avSetFile').click();
            $('avSetFile').onchange = e => { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (f) upload(f); };
        }
        setText(row.querySelector('[data-lang="avTitle"]'), tr('avTitle'));
        setText($('avSetRules'), tr('avRules')); setText($('avSetRulesLink'), tr('avRulesLink'));
        const btn = $('avSetBtn');
        const waiting = !!(status && status.pending);
        if (btn.dataset.sending !== '1') { btn.disabled = waiting; setText(btn, tr('avChange')); }
        const v = known.get(keyOf(me())) || 0;
        const prev = $('avSetPreview');
        const want = v ? `img:${v}` : 'pad';
        if (prev.dataset.state !== want) {
            prev.dataset.state = want;
            prev.innerHTML = v ? `<img class="av-set-preview" src="${esc(urlOf(me(), v))}" alt="">` : `<span class="av-set-preview">${PAD}</span>`;
        }
        setText($('avSetPending'), status && status.pending ? tr('avPending') : '');
    }

    // zmniejszanie zdjęcia: środkowy kwadrat -> 256x256 JPEG (pod limitem rozmiaru)
    function shrink(file) {
        return new Promise((resolve, reject) => {
            if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return reject(new Error('BAD_FILE'));
            const url = URL.createObjectURL(file);
            const img = new Image();
            img.onload = () => {
                const side = Math.min(img.naturalWidth, img.naturalHeight);
                if (!side) { URL.revokeObjectURL(url); return reject(new Error('BAD_FILE')); }
                const c = document.createElement('canvas'); c.width = c.height = 256;
                const ctx = c.getContext('2d');
                ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 256, 256);
                ctx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, 256, 256);
                URL.revokeObjectURL(url);
                let q = 0.88, data = c.toDataURL('image/jpeg', q);
                while (data.length > 95000 && q > 0.4) { q -= 0.1; data = c.toDataURL('image/jpeg', q); }
                resolve(data);
            };
            img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('BAD_FILE')); };
            img.src = url;
        });
    }

    async function upload(file) {
        const btn = $('avSetBtn');
        let data;
        try { data = await shrink(file); } catch (e) { return modal(tr('avTitle'), tr('avBadFile')); }
        btn.disabled = true; btn.dataset.sending = '1'; btn.innerText = tr('avSending');
        try {
            const r = await fetch('/api/avatar/upload', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ image: data }) });
            const d = await r.json().catch(() => ({}));
            if (r.ok && d.success) {
                status = Object.assign(status || {}, { pending: true });
                modal(tr('avPendingTitle'), tr('avPendingText'), data);
            } else {
                if (d.code === 'PENDING') status = Object.assign(status || {}, { pending: true });
                const map = { BAD_FILE: 'avBadFile', TOO_BIG: 'avBadFile', LIMIT: 'avLimit', BOT_DOWN: 'avBot', PENDING: 'avAlreadyPending' };
                modal(tr('avTitle'), map[d.code] ? tr(map[d.code]) : (d.error || 'Error'));
            }
        } catch (e) { modal(tr('avTitle'), 'Connection Error'); }
        btn.dataset.sending = ''; btn.innerText = tr('avChange');
        renderSettingsRow();
    }

    // po zalogowaniu / starcie strony od razu sprawdzamy, czy czeka decyzja
    const origCheck = window.checkLoginStatus;
    if (typeof origCheck === 'function') {
        window.checkLoginStatus = function () {
            const r = origCheck.apply(this, arguments);
            if (me()) loadStatus(); else { status = null; decorateMe(); }
            return r;
        };
    }
    const origLang = window.changeLang;
    if (typeof origLang === 'function') window.changeLang = function () { const r = origLang.apply(this, arguments); renderSettingsRow(); return r; };

    document.addEventListener('DOMContentLoaded', () => decorateAll());
})();
