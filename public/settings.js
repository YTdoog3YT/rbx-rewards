// =================== ZAKŁADKA "USTAWIENIA" + TRYB JASNY ===================
// Kategorie rozwijane/zwijane: "Dane konta" (nazwa konta, Discord) i "Wygląd" (tryb ciemny / jasny).
// Motyw zapisuje się przy koncie w bazie (zostaje po deployu) i w przeglądarce (żeby strona od razu wczytała się w dobrym trybie).
(function () {
    const T = {
        en: { navSettings: 'Settings', navSettingsMob: 'Settings', setTitle: 'Settings', setAccTitle: '👤 Account details', setLookTitle: '🎨 Appearance',
            setAccName: 'Account name', setRenameBtn: 'Request name change', setDiscord: 'Discord', setDiscordNone: 'Not connected', setDiscordAdd: 'Add',
            setDiscordLinked: 'Connected', setTheme: 'Site theme', setThemeDark: '🌙 Dark', setThemeLight: '☀️ Light', setThemeSaved: 'Theme saved for your account.',
            setRenamePrompt: 'Enter the new account name (3-20 characters: letters, digits, _):', setRenameSent: 'Name change request sent as a ticket:',
            setRenameSame: 'This is already your account name.', setRenameNeedDiscord: 'To send a request, first connect your Discord account (button "Add" above).', setLoading: 'Loading...' },
        pl: { navSettings: 'Ustawienia', navSettingsMob: 'Ustawienia', setTitle: 'Ustawienia', setAccTitle: '👤 Dane konta', setLookTitle: '🎨 Wygląd',
            setAccName: 'Nazwa konta', setRenameBtn: 'Poproś o zmianę nazwy', setDiscord: 'Discord', setDiscordNone: 'Nie połączono', setDiscordAdd: 'Dodaj',
            setDiscordLinked: 'Połączono', setTheme: 'Motyw strony', setThemeDark: '🌙 Ciemny', setThemeLight: '☀️ Jasny', setThemeSaved: 'Motyw zapisany dla Twojego konta.',
            setRenamePrompt: 'Wpisz nową nazwę konta (3-20 znaków: litery, cyfry, _):', setRenameSent: 'Prośba o zmianę nazwy wysłana jako ticket:',
            setRenameSame: 'To już jest nazwa Twojego konta.', setRenameNeedDiscord: 'Żeby wysłać prośbę, najpierw połącz konto z Discordem (przycisk "Dodaj" wyżej).', setLoading: 'Ładowanie...' },
        de: { navSettings: 'Einstellungen', navSettingsMob: 'Einstellungen', setTitle: 'Einstellungen', setAccTitle: '👤 Kontodaten', setLookTitle: '🎨 Aussehen',
            setAccName: 'Kontoname', setRenameBtn: 'Namensänderung anfragen', setDiscord: 'Discord', setDiscordNone: 'Nicht verbunden', setDiscordAdd: 'Hinzufügen',
            setDiscordLinked: 'Verbunden', setTheme: 'Design der Seite', setThemeDark: '🌙 Dunkel', setThemeLight: '☀️ Hell', setThemeSaved: 'Design für dein Konto gespeichert.',
            setRenamePrompt: 'Gib den neuen Kontonamen ein (3-20 Zeichen: Buchstaben, Ziffern, _):', setRenameSent: 'Anfrage zur Namensänderung als Ticket gesendet:',
            setRenameSame: 'Das ist bereits dein Kontoname.', setRenameNeedDiscord: 'Um eine Anfrage zu senden, verbinde zuerst dein Discord-Konto (Button "Hinzufügen" oben).', setLoading: 'Wird geladen...' },
        ru: { navSettings: 'Настройки', navSettingsMob: 'Настройки', setTitle: 'Настройки', setAccTitle: '👤 Данные аккаунта', setLookTitle: '🎨 Внешний вид',
            setAccName: 'Имя аккаунта', setRenameBtn: 'Запросить смену имени', setDiscord: 'Discord', setDiscordNone: 'Не подключён', setDiscordAdd: 'Добавить',
            setDiscordLinked: 'Подключён', setTheme: 'Тема сайта', setThemeDark: '🌙 Тёмная', setThemeLight: '☀️ Светлая', setThemeSaved: 'Тема сохранена для вашего аккаунта.',
            setRenamePrompt: 'Введите новое имя аккаунта (3–20 символов: буквы, цифры, _):', setRenameSent: 'Запрос на смену имени отправлен как тикет:',
            setRenameSame: 'Это уже имя вашего аккаунта.', setRenameNeedDiscord: 'Чтобы отправить запрос, сначала подключите Discord (кнопка «Добавить» выше).', setLoading: 'Загрузка...' }
    };
    try { Object.keys(T).forEach(l => { if (typeof translations !== 'undefined' && translations[l]) Object.assign(translations[l], T[l]); }); } catch (e) {}

    const $ = id => document.getElementById(id);
    const tr = k => (typeof bt === 'function' ? bt(k) : k);
    const esc = s => (typeof escHtml === 'function' ? escHtml(s) : String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
    const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
    const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };

    // ===================== TRYB JASNY =====================
    // Strona ma kolory wpisane w wielu miejscach, więc tryb jasny przelicza je w locie:
    // ciemne tła -> jasne, jasny tekst -> ciemny, kolory akcentów (zielony itp.) zostają, tekst w akcentach jest przyciemniany.
    const PROPS_BG = ['background-color'];
    const PROPS_BORDER = ['border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color'];
    const SKIP_TAGS = new Set(['IMG', 'VIDEO', 'IFRAME', 'CANVAS', 'INS', 'SCRIPT', 'STYLE', 'svg', 'SVG', 'PICTURE', 'SOURCE', 'BR', 'HEAD', 'META', 'LINK', 'TITLE']);
    const touched = new Set();
    let lightOn = false, observer = null, pending = new Set(), pendingEl = new Set(), rafId = 0;

    function parseColor(s) {
        const m = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?\s*\)/.exec(s || '');
        if (!m) return null;
        return { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : +m[4] };
    }
    function toHsl({ r, g, b }) {
        r /= 255; g /= 255; b /= 255;
        const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
        let h = 0, s = 0;
        if (max !== min) {
            const d = max - min;
            s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
            h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
            h /= 6;
        }
        return { h, s, l };
    }
    function fromHsl(h, s, l, a) {
        const f = (p, q, t) => { if (t < 0) t += 1; if (t > 1) t -= 1; if (t < 1 / 6) return p + (q - p) * 6 * t; if (t < 1 / 2) return q; if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6; return p; };
        let r, g, b;
        if (s === 0) r = g = b = l;
        else { const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q; r = f(p, q, h + 1 / 3); g = f(p, q, h); b = f(p, q, h - 1 / 3); }
        const c = v => Math.round(v * 255);
        return a < 1 ? `rgba(${c(r)}, ${c(g)}, ${c(b)}, ${a})` : `rgb(${c(r)}, ${c(g)}, ${c(b)})`;
    }
    // ciemne, szare tła -> jasne. Tło strony i pola wpisywania = jasnoszare, karty i panele = białe,
    // jaśniejsze elementy z ciemnego (hover, wyróżnienia) = lekko szare, żeby było widać różnicę
    // tło strony = szare, wszystkie karty / tabelki = bardzo jasny szary, hover = odrobinę ciemniej
    function bgLight(l) {
        if (l <= 0.075) return 0.915;
        if (l <= 0.13) return 0.962;
        return Math.max(0.84, 0.962 - (l - 0.13) * 0.8);
    }
    function mapDark(str, minAlpha) {
        const c = parseColor(str); if (!c || c.a < minAlpha) return null;
        const { h, s, l } = toHsl(c);
        if (l > 0.45) return null;
        if (s > 0.35 && l > 0.2) return null;               // kolorowe akcenty (zielony, złoty...) zostają
        return fromHsl(h, Math.min(s, s > 0.35 ? 0.5 : 0.2), bgLight(l), c.a); // bardzo ciemne z odcieniem -> jasny odcień
    }
    // ramki: delikatne, jasnoszare
    function mapBorder(str) {
        const c = parseColor(str); if (!c || c.a < 0.2) return null;
        const { h, s, l } = toHsl(c);
        if (s > 0.35 || l > 0.45) return null;
        return fromHsl(h, Math.min(s, 0.2), Math.min(0.9, 0.93 - l * 0.4), c.a);
    }
    // jasny tekst -> ciemny; jasne kolorowe teksty (np. zielony) -> ciemniejsze, żeby były czytelne na jasnym tle
    function mapText(str) {
        const c = parseColor(str); if (!c || c.a === 0) return null;
        const { h, s, l } = toHsl(c);
        if (l <= 0.45) return null;
        if (s < 0.35) return fromHsl(h, s, Math.max(0.08, 1.02 - l), c.a);
        return fromHsl(h, s, 0.36, c.a);
    }

    function restoreEl(el) {
        const saved = el.__thm; if (!saved) return;
        for (const p in saved) { const [v, pr] = saved[p]; if (v) el.style.setProperty(p, v, pr); else el.style.removeProperty(p); }
        el.__thm = null; touched.delete(el);
    }
    function setProp(el, p, v) {
        if (!el.__thm) el.__thm = {};
        if (!(p in el.__thm)) el.__thm[p] = [el.style.getPropertyValue(p), el.style.getPropertyPriority(p)];
        el.style.setProperty(p, v, 'important');
        touched.add(el);
    }
    function themeEl(el) {
        if (el.nodeType !== 1 || SKIP_TAGS.has(el.tagName) || el instanceof SVGElement || el.closest('svg')) return;
        restoreEl(el);
        const cs = getComputedStyle(el);
        let ownBgAccent = false;
        const bg = cs.backgroundColor;
        const nb = mapDark(bg, 0.6);
        if (nb) setProp(el, 'background-color', nb);
        else { const c = parseColor(bg); if (c && c.a >= 0.6 && toHsl(c).s > 0.35) ownBgAccent = true; }
        const bi = cs.backgroundImage;
        if (bi && bi !== 'none' && bi.indexOf('gradient') !== -1) {
            let changed = false;
            const out = bi.replace(/rgba?\([^)]*\)/g, m => { const n = mapDark(m, 0.3); if (n) { changed = true; return n; } return m; });
            if (changed) setProp(el, 'background-image', out);
        }
        for (const p of PROPS_BORDER) { if (parseFloat(cs.getPropertyValue(p.replace('-color', '-width'))) > 0) { const n = mapBorder(cs.getPropertyValue(p)); if (n) setProp(el, p, n); } }
        if (!ownBgAccent) { const nt = mapText(cs.color); if (nt) setProp(el, 'color', nt); }
    }
    // na czas przeliczania wyłączamy animacje kolorów (transition), inaczej łapiemy kolor w połowie animacji
    let busyFrame = 0;
    function busy() {
        document.documentElement.classList.add('thm-busy');
        if (busyFrame) cancelAnimationFrame(busyFrame);
        busyFrame = requestAnimationFrame(() => { busyFrame = requestAnimationFrame(() => { busyFrame = 0; document.documentElement.classList.remove('thm-busy'); }); });
    }
    function themeTree(root) {
        if (!root || root.nodeType !== 1) return;
        busy();
        themeEl(root);
        root.querySelectorAll('*').forEach(themeEl);
    }
    function flush() {
        rafId = 0;
        if (!lightOn) { pending.clear(); pendingEl.clear(); return; }
        const list = [...pending]; pending.clear();
        const singles = [...pendingEl]; pendingEl.clear();
        list.forEach(n => { if (n.isConnected) themeTree(n); });
        if (singles.length) { busy(); singles.forEach(n => { if (n.isConnected) themeEl(n); }); }
        if (observer) observer.takeRecords(); // zmiany zrobione przez nas samych pomijamy
        for (const el of touched) if (!el.isConnected) { el.__thm = null; touched.delete(el); }
    }
    function onPointer(e) {
        if (!lightOn || !e.target || e.target.nodeType !== 1) return;
        pending.add(e.target);
        let p = e.target.parentElement;
        for (let i = 0; i < 3 && p && p !== document.body; i++, p = p.parentElement) pendingEl.add(p);
        if (!rafId) rafId = requestAnimationFrame(flush);
    }
    function startObserver() {
        if (observer) return;
        ['mouseover', 'mouseout', 'focusin', 'focusout'].forEach(ev => document.addEventListener(ev, onPointer, true));
        observer = new MutationObserver(records => {
            for (const r of records) {
                if (r.type === 'childList') r.addedNodes.forEach(n => { if (n.nodeType === 1) pending.add(n); });
                else if (r.target && r.target.nodeType === 1) pending.add(r.target);
            }
            if (pending.size && !rafId) rafId = requestAnimationFrame(flush);
        });
        observer.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style'] });
    }

    function applyTheme(theme) {
        const light = theme === 'light';
        document.documentElement.classList.toggle('theme-light', light);
        if (light && !lightOn) { lightOn = true; themeTree(document.documentElement); startObserver(); if (observer) observer.takeRecords(); }
        else if (!light && lightOn) { lightOn = false; busy(); [...touched].forEach(restoreEl); if (observer) observer.takeRecords(); }
        // tło pod całą stroną = kolor tła body (żeby na dole nie było innego pasa)
        if (light && document.body) document.documentElement.style.setProperty('background-color', getComputedStyle(document.body).backgroundColor, 'important');
        else document.documentElement.style.removeProperty('background-color');
        document.documentElement.classList.remove('theme-pending');
        document.querySelectorAll('.set-theme-btn').forEach(b => b.classList.toggle('active', b.dataset.theme === (light ? 'light' : 'dark')));
    }
    window.rbxApplyTheme = applyTheme;

    async function setTheme(theme) {
        applyTheme(theme);
        lsSet('rbx_theme', theme);
        if (!lsGet('rbx_username')) return;
        try {
            const r = await fetch('/api/account-settings/theme', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ theme }) });
            if (r.ok) setMsg('ok', tr('setThemeSaved'));
        } catch (e) {}
    }
    window.settingsSetTheme = setTheme;

    // ===================== ZAKŁADKA =====================
    const css = document.createElement('style');
    css.textContent = `
        html.thm-busy *, html.thm-busy *::before, html.thm-busy *::after { transition: none !important; }
        /* ikona zębatki w tym samym stylu co reszta menu (ui-extra.css) */
        .side-nav .nav-item span[data-lang="navSettings"]::before, #mob-nav-settings > span::before, .section-title[data-lang="setTitle"]::before {
            content: ''; display: inline-block; flex-shrink: 0; background-color: currentColor; --ico: url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23000%22 stroke-width=%222%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Ccircle cx=%2212%22 cy=%2212%22 r=%223%22/%3E%3Ccircle cx=%2212%22 cy=%2212%22 r=%226.5%22/%3E%3Cpath d=%22M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1%22/%3E%3C/svg%3E");
            -webkit-mask: var(--ico) center / contain no-repeat; mask: var(--ico) center / contain no-repeat; }
        .side-nav .nav-item span[data-lang="navSettings"]::before { width: 18px; height: 18px; vertical-align: -3px; margin-right: 10px; }
        #mob-nav-settings > span::before { display: block; width: 22px; height: 22px; margin: 0 auto 4px auto; }
        .section-title[data-lang="setTitle"]::before { width: 0.95em; height: 0.95em; vertical-align: -0.12em; margin-right: 0.45em; background-color: #00e676; }
        /* ===== TRYB JASNY: tło z poświatą, białe karty z cieniem, zielone akcenty ===== */
        html.theme-light, html.theme-light body { background-image:
            radial-gradient(1000px 620px at 8% -12%, rgba(0, 200, 100, 0.30), transparent 62%),
            radial-gradient(850px 520px at 98% 0%, rgba(255, 170, 0, 0.22), transparent 60%),
            radial-gradient(900px 600px at 70% 115%, rgba(0, 200, 120, 0.16), transparent 60%),
            radial-gradient(700px 500px at -5% 85%, rgba(88, 101, 242, 0.10), transparent 60%) !important;
            background-repeat: no-repeat !important; background-attachment: fixed !important; }
        html.theme-light body::before { background-image: radial-gradient(rgba(20, 30, 40, 0.16) 1px, transparent 1.3px) !important; }
        html.theme-light .content-box, html.theme-light header, html.theme-light .side-nav, html.theme-light .dash-card,
        html.theme-light .bundle-cat-card, html.theme-light .offer-card, html.theme-light .partner-card, html.theme-light .social-task-card,
        html.theme-light .step-card, html.theme-light .wheel-stat-box, html.theme-light .wheel-timer-box, html.theme-light .bundle-offer {
            box-shadow: 0 1px 2px rgba(16, 24, 40, 0.06), 0 10px 28px rgba(16, 24, 40, 0.08) !important; }
        html.theme-light .content-box .content-box, html.theme-light .content-box .dash-card { box-shadow: 0 1px 2px rgba(16, 24, 40, 0.05) !important; }
        html.theme-light header, html.theme-light .side-nav { border-top: 3px solid #00c853 !important; }
        html.theme-light .bundle-cat-card:hover, html.theme-light .offer-card:hover, html.theme-light .partner-card:hover, html.theme-light .social-task-card:hover, html.theme-light .bundle-offer:hover {
            box-shadow: 0 2px 4px rgba(16, 24, 40, 0.06), 0 16px 36px rgba(0, 160, 80, 0.16) !important; }
        html.theme-light .nav-item.active { background-image: linear-gradient(135deg, #00e676, #00c853) !important; box-shadow: 0 6px 18px rgba(0, 200, 100, 0.35) !important; }
        html.theme-light .section-title { text-shadow: 0 1px 0 rgba(255, 255, 255, 0.6); }
        html.theme-light img[src*="cpx-logo"] { filter: brightness(0.25); } /* białe logo CPX byłoby niewidoczne */
        .set-box { padding: 0; overflow: hidden; }
        .set-section { border-bottom: 1px solid #2a2e39; }
        .set-section:last-child { border-bottom: none; }
        .set-head { width: 100%; display: flex; justify-content: space-between; align-items: center; background: transparent; border: none; color: #fff; font-size: 1.05rem; font-weight: bold; padding: 16px 20px; cursor: pointer; text-align: left; }
        .set-head b { color: #00e676; font-size: 0.9rem; }
        .set-body { display: none; padding: 0 20px 18px 20px; }
        .set-section.open .set-body { display: block; }
        .set-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 14px; padding: 12px 0; border-top: 1px solid #22262f; }
        .set-row:first-child { border-top: none; }
        .set-label { color: #a0a0b0; font-size: 0.9rem; min-width: 120px; }
        .set-value { color: #fff; font-weight: bold; flex: 1; min-width: 120px; word-break: break-all; }
        .set-btn { background: #2a2e39; color: #fff; border: 1px solid #333947; border-radius: 6px; padding: 8px 14px; cursor: pointer; font-weight: bold; }
        .set-btn.primary { background: #5865f2; border-color: #5865f2; }
        .set-btn:disabled { opacity: 0.5; cursor: default; }
        .set-head:hover { background: rgba(255, 255, 255, 0.03) !important; color: #fff !important; transform: none !important; }
        .set-btn:hover { background: #333947 !important; color: #fff !important; transform: none !important; }
        .set-btn.primary:hover { background: #4752c4 !important; }
        .set-theme-btn:hover { background: #1e222b !important; color: #fff !important; transform: none !important; }
        .set-theme { display: flex; gap: 8px; }
        .set-theme-btn { background: #14171d; color: #fff; border: 1px solid #333947; border-radius: 6px; padding: 8px 16px; cursor: pointer; font-weight: bold; }
        .set-theme-btn.active { border-color: #00e676; box-shadow: 0 0 0 1px #00e676 inset; }
        .set-msg { display: none; margin-top: 10px; padding: 10px 12px; border-radius: 6px; font-size: 0.9rem; }
        .set-msg.ok { display: block; background: rgba(0, 230, 118, 0.12); color: #00e676; }
        .set-msg.err { display: block; background: rgba(255, 51, 51, 0.12); color: #ff4d4d; }
        .set-msg a { color: inherit; font-weight: bold; }
    `;
    document.head.appendChild(css);

    function inject() {
        const sup = $('nav-support');
        if (sup && !$('nav-settings')) sup.insertAdjacentHTML('afterend', `<a id="nav-settings" class="nav-item" onclick="switchTab('settings')" style="display: none;"><span data-lang="navSettings">${esc(tr('navSettings'))}</span></a>`);
        const mob = document.querySelector('.mobile-nav');
        if (mob && !$('mob-nav-settings')) mob.insertAdjacentHTML('beforeend', `<div class="nav-item" id="mob-nav-settings" onclick="switchTab('settings')" style="display: none;"><span></span> <div data-lang="navSettingsMob">${esc(tr('navSettingsMob'))}</div></div>`);
        const tabSup = $('tab-support');
        if (tabSup && !$('tab-settings')) tabSup.insertAdjacentHTML('afterend', `
      <main id="tab-settings" style="display: none;">
        <h2 class="section-title" data-lang="setTitle">${esc(tr('setTitle'))}</h2>
        <div class="content-box set-box">
          <div class="set-section open">
            <button class="set-head" onclick="settingsToggle(this)"><span data-lang="setAccTitle">${esc(tr('setAccTitle'))}</span><b>▲</b></button>
            <div class="set-body">
              <div class="set-row">
                <div class="set-label" data-lang="setAccName">${esc(tr('setAccName'))}</div>
                <div class="set-value" id="setAccName">-</div>
                <button class="set-btn" onclick="settingsRename(this)" data-lang="setRenameBtn">${esc(tr('setRenameBtn'))}</button>
              </div>
              <div class="set-row">
                <div class="set-label" data-lang="setDiscord">${esc(tr('setDiscord'))}</div>
                <div class="set-value" id="setDiscordName">-</div>
                <div id="setDiscordAction"></div>
              </div>
              <div id="setMsg" class="set-msg"></div>
            </div>
          </div>
          <div class="set-section">
            <button class="set-head" onclick="settingsToggle(this)"><span data-lang="setLookTitle">${esc(tr('setLookTitle'))}</span><b>▼</b></button>
            <div class="set-body">
              <div class="set-row">
                <div class="set-label" data-lang="setTheme">${esc(tr('setTheme'))}</div>
                <div class="set-theme">
                  <button class="set-theme-btn" data-theme="dark" onclick="settingsSetTheme('dark')" data-lang="setThemeDark">${esc(tr('setThemeDark'))}</button>
                  <button class="set-theme-btn" data-theme="light" onclick="settingsSetTheme('light')" data-lang="setThemeLight">${esc(tr('setThemeLight'))}</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>`);
        applyTheme(lsGet('rbx_theme') === 'light' ? 'light' : 'dark');
    }

    window.settingsToggle = function (btn) {
        const sec = btn.closest('.set-section'); if (!sec) return;
        sec.classList.toggle('open');
        const b = btn.querySelector('b'); if (b) b.innerText = sec.classList.contains('open') ? '▲' : '▼';
    };

    function setMsg(kind, html) {
        const m = $('setMsg'); if (!m) return;
        m.className = 'set-msg' + (kind ? ' ' + kind : '');
        m.innerHTML = html || '';
    }

    let data = null;
    function render() {
        const nameEl = $('setAccName'), dEl = $('setDiscordName'), act = $('setDiscordAction');
        if (!nameEl) return;
        if (!data) { nameEl.innerText = tr('setLoading'); dEl.innerText = ''; act.innerHTML = ''; return; }
        nameEl.innerText = data.username;
        if (data.discordLinked) {
            dEl.innerText = data.discordMasked || '***';
            act.innerHTML = `<span style="color: #00e676; font-weight: bold;">✅ ${esc(tr('setDiscordLinked'))}</span>`;
        } else {
            dEl.innerText = tr('setDiscordNone');
            act.innerHTML = `<button class="set-btn primary" onclick="settingsAddDiscord(this)">${esc(tr('setDiscordAdd'))}</button>`;
        }
    }

    async function load() {
        const user = lsGet('rbx_username'); if (!user) { data = null; return; }
        try {
            const r = await fetch('/api/account-settings/' + encodeURIComponent(user));
            if (r.ok) {
                data = await r.json();
                const local = lsGet('rbx_theme') === 'light' ? 'light' : 'dark';
                if (data.theme && data.theme !== local) { lsSet('rbx_theme', data.theme); applyTheme(data.theme); }
            }
        } catch (e) {}
        render();
    }

    // "Dodaj" Discord: to samo okienko co w Support (najpierw dołącz do serwera, potem logowanie Discord)
    window.settingsAddDiscord = async function (btn) {
        try { sessionStorage.setItem('rbx_discord_from', 'settings'); } catch (e) {}
        if (typeof window.supportOpenDiscordModal === 'function' && $('discordReqModal')) return window.supportOpenDiscordModal();
        if (btn) btn.disabled = true;
        try {
            const r = await fetch('/api/discord/link-start', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
            const d = await r.json().catch(() => ({}));
            if (d.url) { window.location.href = d.url; return; }
            setMsg('err', esc(d.error || 'Error'));
        } catch (e) { setMsg('err', 'Connection Error'); }
        if (btn) btn.disabled = false;
    };

    // zmiana nazwy konta: na razie prośba idzie jako ticket do administracji
    window.settingsRename = async function (btn) {
        if (!data) return;
        if (!data.discordLinked) return setMsg('err', esc(tr('setRenameNeedDiscord')));
        const v = window.prompt(tr('setRenamePrompt'), '');
        if (v === null) return;
        const name = v.trim();
        if (!/^[A-Za-z0-9_]{3,20}$/.test(name)) return setMsg('err', esc(tr('nickInvalid')));
        if (name.toLowerCase() === String(data.username).toLowerCase()) return setMsg('err', esc(tr('setRenameSame')));
        btn.disabled = true; setMsg('', '');
        try {
            const message = `🔤 Prośba o zmianę nazwy konta / Account name change request\n${data.username} → ${name}`;
            const r = await fetch('/api/support-ticket', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message }) });
            const d = await r.json().catch(() => ({}));
            if (d.success) setMsg('ok', `${esc(tr('setRenameSent'))} <a href="${esc(d.channelUrl || '#')}" target="_blank" rel="noopener">#${esc(d.channelName || '')}</a>`);
            else {
                const map = { NO_DISCORD: 'setRenameNeedDiscord', NOT_MEMBER: 'discNotMember', BOT_DOWN: 'supErrBot', BUSY: 'supErrBusy', CREATE_FAILED: 'supErrCreate' };
                if (d.code === 'LIMIT') setMsg('err', esc(tr('supErrLimit').replace('{max}', 2)));
                else setMsg('err', esc(map[d.code] ? tr(map[d.code]) : (d.error || tr('supErrCreate'))));
            }
        } catch (e) { setMsg('err', 'Connection Error'); }
        btn.disabled = false;
    };

    // powrót z logowania Discord: jeśli zaczęto z ustawień, wracamy do ustawień (adres czytamy zanim ui-extra go wyczyści)
    const discordResult = new URLSearchParams(window.location.search).get('discord');
    let fromSettings = false;
    try { fromSettings = sessionStorage.getItem('rbx_discord_from') === 'settings'; sessionStorage.removeItem('rbx_discord_from'); } catch (e) {}

    // switchTab: zakładka ustawień + chowanie jej przy innych zakładkach
    const origSwitch = window.switchTab;
    if (typeof origSwitch === 'function') {
        window.switchTab = function (tabId) {
            const t = $('tab-settings'); if (t) t.style.display = 'none';
            const r = origSwitch.apply(this, arguments);
            if (tabId === 'settings') { data = null; render(); setMsg('', ''); load(); }
            return r;
        };
    }
    const origCheck = window.checkLoginStatus;
    if (typeof origCheck === 'function') {
        window.checkLoginStatus = function () {
            const r = origCheck.apply(this, arguments);
            const logged = !!lsGet('rbx_username');
            ['nav-settings', 'mob-nav-settings'].forEach(id => { const el = $(id); if (el) el.style.display = logged ? 'block' : 'none'; });
            if (logged) load(); else { data = null; const t = $('tab-settings'); if (t && t.style.display !== 'none') window.switchTab('home'); }
            return r;
        };
    }
    const origLang = window.changeLang;
    if (typeof origLang === 'function') {
        window.changeLang = function () { const r = origLang.apply(this, arguments); render(); return r; };
    }

    inject();
    document.addEventListener('DOMContentLoaded', () => {
        if (discordResult && fromSettings) {
            setTimeout(() => {
                window.switchTab('settings');
                const map = { ok: ['ok', 'discOk'], notmember: ['err', 'discNotMember'], taken: ['err', 'discTaken'], already: ['err', 'discAlready'], expired: ['err', 'discExpired'], cancel: ['err', 'discCancel'] };
                const [kind, key] = map[discordResult] || ['err', 'discError'];
                setTimeout(() => setMsg(kind, esc(tr(key))), 50);
            }, 250);
        }
    });
})();
