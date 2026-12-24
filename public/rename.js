// =================== ZMIANA NAZWY KONTA NA STRONIE ===================
// Ustawienia -> Dane konta -> "Poproś o zmianę nazwy": pole na nową nazwę + Wyślij.
// Prośba leci do administracji na Discord. Decyzja przychodzi jako okienko + wpis pod dzwonkiem.
// Po akceptacji strona sama przełącza się na nową nazwę.
(function () {
    const T = {
        en: { rnPlaceholder: 'New account name', rnSend: 'Send request', rnCancel: 'Cancel', rnHint: '3-20 characters: letters, digits and _. Your referral link will change too, and your old name will become free for others. Finish tasks you started with our partners before changing your name - they are credited by nickname.',
            rnPending: '⏳ Waiting for approval: {name}', rnLocked: 'The name of this account can only be changed by the site owner.',
            rnSentTitle: 'Request sent!', rnSentText: 'Your request to change your name to {name} is waiting for our team. You will get a notification when it is decided.',
            rnOkTitle: 'Name changed ✅', rnOkText: 'Your account name is now {name}. Use it to log in from now on.', rnNoTitle: 'Name change rejected ❌', rnNoText: 'Your request to change your name to {name} has been rejected by our team.',
            rnTakenText: 'The name {name} was taken by someone else before your request was approved. Try a different one.',
            rnErrTaken: 'This name is already taken.', rnErrPending: 'Your previous request is still waiting for a decision.', rnErrBot: 'Could not send the request. Try again in a few minutes.' },
        pl: { rnPlaceholder: 'Nowa nazwa konta', rnSend: 'Wyślij prośbę', rnCancel: 'Anuluj', rnHint: '3-20 znaków: litery, cyfry i _. Zmieni się też Twój link polecający, a stara nazwa będzie wolna dla innych. Dokończ zadania rozpoczęte u partnerów przed zmianą nazwy - są zaliczane po nicku.',
            rnPending: '⏳ Czeka na akceptację: {name}', rnLocked: 'Nazwę tego konta może zmienić tylko właściciel strony.',
            rnSentTitle: 'Prośba wysłana!', rnSentText: 'Twoja prośba o zmianę nazwy na {name} czeka na administrację. Dostaniesz powiadomienie, gdy zapadnie decyzja.',
            rnOkTitle: 'Nazwa zmieniona ✅', rnOkText: 'Twoje konto nazywa się teraz {name}. Od teraz logujesz się tą nazwą.', rnNoTitle: 'Zmiana nazwy odrzucona ❌', rnNoText: 'Twoja prośba o zmianę nazwy na {name} została odrzucona przez administrację.',
            rnTakenText: 'Nazwę {name} ktoś zajął, zanim Twoja prośba została zaakceptowana. Spróbuj innej.',
            rnErrTaken: 'Ta nazwa jest już zajęta.', rnErrPending: 'Twoja poprzednia prośba wciąż czeka na decyzję.', rnErrBot: 'Nie udało się wysłać prośby. Spróbuj za kilka minut.' },
        de: { rnPlaceholder: 'Neuer Kontoname', rnSend: 'Anfrage senden', rnCancel: 'Abbrechen', rnHint: '3-20 Zeichen: Buchstaben, Ziffern und _. Dein Empfehlungslink ändert sich ebenfalls und dein alter Name wird für andere frei. Schließe begonnene Partner-Aufgaben vor der Namensänderung ab - sie werden per Nickname gutgeschrieben.',
            rnPending: '⏳ Wartet auf Freigabe: {name}', rnLocked: 'Der Name dieses Kontos kann nur vom Seiteninhaber geändert werden.',
            rnSentTitle: 'Anfrage gesendet!', rnSentText: 'Deine Anfrage, den Namen in {name} zu ändern, wartet auf unser Team. Du bekommst eine Benachrichtigung, sobald entschieden wurde.',
            rnOkTitle: 'Name geändert ✅', rnOkText: 'Dein Konto heißt jetzt {name}. Melde dich ab jetzt mit diesem Namen an.', rnNoTitle: 'Namensänderung abgelehnt ❌', rnNoText: 'Deine Anfrage, den Namen in {name} zu ändern, wurde von unserem Team abgelehnt.',
            rnTakenText: 'Der Name {name} wurde von jemand anderem belegt, bevor deine Anfrage angenommen wurde. Versuch einen anderen.',
            rnErrTaken: 'Dieser Name ist bereits vergeben.', rnErrPending: 'Deine vorherige Anfrage wartet noch auf eine Entscheidung.', rnErrBot: 'Die Anfrage konnte nicht gesendet werden. Versuch es in ein paar Minuten.' },
        ru: { rnPlaceholder: 'Новое имя аккаунта', rnSend: 'Отправить запрос', rnCancel: 'Отмена', rnHint: '3–20 символов: буквы, цифры и _. Ваша реферальная ссылка тоже изменится, а старое имя станет свободным для других. Завершите начатые задания у партнёров до смены имени — они засчитываются по нику.',
            rnPending: '⏳ Ожидает одобрения: {name}', rnLocked: 'Имя этого аккаунта может изменить только владелец сайта.',
            rnSentTitle: 'Запрос отправлен!', rnSentText: 'Ваш запрос на смену имени на {name} ожидает решения администрации. Вы получите уведомление, когда решение будет принято.',
            rnOkTitle: 'Имя изменено ✅', rnOkText: 'Теперь ваш аккаунт называется {name}. Входите под этим именем.', rnNoTitle: 'Смена имени отклонена ❌', rnNoText: 'Ваш запрос на смену имени на {name} отклонён администрацией.',
            rnTakenText: 'Имя {name} занял кто-то другой до одобрения вашего запроса. Попробуйте другое.',
            rnErrTaken: 'Это имя уже занято.', rnErrPending: 'Ваш предыдущий запрос ещё ожидает решения.', rnErrBot: 'Не удалось отправить запрос. Попробуйте через несколько минут.' }
    };
    try { Object.keys(T).forEach(l => { if (typeof translations !== 'undefined' && translations[l]) Object.assign(translations[l], T[l]); }); } catch (e) {}

    const $ = id => document.getElementById(id);
    const tr = k => (typeof bt === 'function' ? bt(k) : k);
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const me = () => { try { return localStorage.getItem('rbx_username') || ''; } catch (e) { return ''; } };
    const setText = (el, txt) => { if (el && el.innerText !== txt) el.innerText = txt; };

    const css = document.createElement('style');
    css.textContent = `
        .rn-form { flex-basis: 100%; display: none; margin-top: 6px; }
        .rn-form.open { display: block; }
        .rn-form input { width: 100%; padding: 10px; border-radius: 6px; border: 1px solid #333947; background: #0f1115; color: #fff; margin-bottom: 8px; box-sizing: border-box; }
        .rn-form .rn-btns { display: flex; gap: 8px; flex-wrap: wrap; }
        .rn-form .rn-hint { color: #8a90a0; font-size: 0.8rem; line-height: 1.45; margin: 0 0 10px 0; }
        .rn-send { background: #00e676 !important; color: #000 !important; border-color: #00e676 !important; }
        .rn-pending { flex-basis: 100%; color: #ffb703; font-size: 0.85rem; font-weight: bold; }
        .rn-locked { flex-basis: 100%; color: #8a90a0; font-size: 0.8rem; }
    `;
    document.head.appendChild(css);

    function modal(title, text, onOk) {
        const old = $('rnModal'); if (old) old.remove();
        const m = document.createElement('div'); m.className = 'av-modal'; m.id = 'rnModal';
        m.innerHTML = `<div class="av-modal-box"><h3>${esc(title)}</h3><p>${esc(text)}</p><button type="button">OK</button></div>`;
        m.querySelector('button').onclick = () => { m.remove(); if (onOk) onOk(); };
        document.body.appendChild(m);
    }

    let status = null, busy = false, shown = null;

    // wiersz "Nazwa konta" w Ustawieniach: pole do wpisania + stan prośby
    function renderRow() {
        const nameEl = $('setAccName'); if (!nameEl) return;
        const row = nameEl.closest('.set-row'); if (!row) return;
        const btn = row.querySelector('button.set-btn');
        let form = $('rnForm');
        if (!form) {
            form = document.createElement('div'); form.className = 'rn-form'; form.id = 'rnForm';
            form.innerHTML = `<input type="text" id="rnInput" maxlength="20" autocomplete="off" autocapitalize="none" spellcheck="false">
                <p class="rn-hint" id="rnHint"></p>
                <div class="rn-btns"><button class="set-btn rn-send" id="rnSend"></button><button class="set-btn" id="rnCancel"></button></div>`;
            row.appendChild(form);
            const info = document.createElement('div'); info.id = 'rnInfo'; row.appendChild(info);
            $('rnSend').onclick = send;
            $('rnCancel').onclick = () => form.classList.remove('open');
            $('rnInput').addEventListener('keydown', e => { if (e.key === 'Enter') send(); });
        }
        $('rnInput').placeholder = tr('rnPlaceholder');
        setText($('rnHint'), tr('rnHint')); setText($('rnSend'), tr('rnSend')); setText($('rnCancel'), tr('rnCancel'));
        const info = $('rnInfo');
        const want = status && status.locked ? 'locked' : (status && status.pending ? 'pending:' + status.pending : '');
        if (info.dataset.state !== want) {
            info.dataset.state = want;
            info.className = want === 'locked' ? 'rn-locked' : (want ? 'rn-pending' : '');
            info.innerText = want === 'locked' ? tr('rnLocked') : (want ? tr('rnPending').replace('{name}', status.pending) : '');
        }
        if (btn) btn.disabled = !!(status && (status.locked || status.pending));
        if (btn && btn.disabled) form.classList.remove('open');
    }

    window.settingsRename = function () {
        if (status && (status.locked || status.pending)) return;
        const form = $('rnForm'); if (!form) return;
        form.classList.toggle('open');
        if (form.classList.contains('open')) { $('rnInput').value = ''; $('rnInput').focus(); }
    };

    async function send() {
        const name = $('rnInput').value.trim();
        if (!/^[A-Za-z0-9_]{3,20}$/.test(name)) return modal(tr('setAccName'), tr('nickInvalid'));
        const b = $('rnSend'); b.disabled = true;
        try {
            const r = await fetch('/api/name-change/request', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ newName: name }) });
            const d = await r.json().catch(() => ({}));
            if (r.ok && d.success) {
                status = Object.assign(status || {}, { pending: d.newName });
                $('rnForm').classList.remove('open');
                modal(tr('rnSentTitle'), tr('rnSentText').replace('{name}', d.newName));
            } else {
                const map = { BAD_NAME: 'nickInvalid', SAME: 'setRenameSame', TAKEN: 'rnErrTaken', PENDING: 'rnErrPending', BOT_DOWN: 'rnErrBot', PROTECTED: 'rnLocked' };
                modal(tr('setAccName'), map[d.code] ? tr(map[d.code]) : (d.error || 'Error'));
                if (d.code === 'PENDING') loadStatus();
            }
        } catch (e) { modal(tr('setAccName'), 'Connection Error'); }
        b.disabled = false;
        renderRow();
    }

    // po zmianie nazwy przełączamy stronę na nową nazwę
    function switchToName(name) {
        try {
            localStorage.setItem('rbx_username', name);
            localStorage.setItem('rbx_last_username', name);
        } catch (e) {}
        window.location.reload();
    }

    function showNotice(n) {
        shown = n.status;
        const name = n.newName || '';
        const ok = n.status === 'approved';
        const title = tr(ok ? 'rnOkTitle' : 'rnNoTitle');
        const text = (ok ? tr('rnOkText') : (n.status === 'taken' ? tr('rnTakenText') : tr('rnNoText'))).replace('{name}', name);
        modal(title, text, async () => {
            try { await fetch('/api/name-change/notice-seen', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }); } catch (e) {}
            shown = null; if (status) status.notice = null;
            if (ok && name && name !== me()) switchToName(name);
        });
    }

    async function loadStatus() {
        const nick = me(); if (!nick || busy) return;
        busy = true;
        try {
            const r = await fetch('/api/name-status/' + encodeURIComponent(nick));
            if (r.ok) {
                status = await r.json();
                if (status.notice && shown !== status.notice.status) showNotice(status.notice);
                else if (!status.notice && status.username && status.username !== nick) switchToName(status.username); // np. zmiana zaakceptowana na innym urządzeniu
            }
        } catch (e) {}
        busy = false;
        renderRow();
    }
    setInterval(() => { if (document.visibilityState === 'visible' && me()) loadStatus(); }, 20000);

    const origCheck = window.checkLoginStatus;
    if (typeof origCheck === 'function') {
        window.checkLoginStatus = function () { const r = origCheck.apply(this, arguments); if (me()) loadStatus(); else status = null; return r; };
    }
    const origSwitch = window.switchTab;
    if (typeof origSwitch === 'function') {
        window.switchTab = function (tabId) { const r = origSwitch.apply(this, arguments); if (tabId === 'settings') { renderRow(); loadStatus(); } return r; };
    }
    const origLang = window.changeLang;
    if (typeof origLang === 'function') window.changeLang = function () { const r = origLang.apply(this, arguments); renderRow(); return r; };

    // wiersz w Ustawieniach powstaje po wczytaniu - dorysowujemy formularz, gdy się pojawi
    new MutationObserver(() => { if ($('setAccName') && !$('rnForm')) renderRow(); }).observe(document.documentElement, { childList: true, subtree: true });
})();
