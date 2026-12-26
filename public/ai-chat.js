// =================== ZAKŁADKA "CZAT AI" ===================
// Pomocnik RBX Rewards (Google Gemini). Tylko dla zalogowanych, dzienny limit wiadomości.
// Rozmowa jest trzymana tylko w tej karcie przeglądarki (sessionStorage), serwer jej nie zapisuje.
(function () {
    const T = {
        en: { navAi: 'AI chat', navAiMob: 'AI chat', aiTitle: 'AI chat', aiIntro: 'Ask our AI assistant anything about RBX Rewards: earning, payouts, bundles, referrals or rules.',
            aiPlaceholder: 'Type your question...', aiSend: 'Send', aiLeft: 'Messages left today: {n} / {max}', aiNew: 'New chat',
            aiWarn: 'AI can make mistakes. Never share your PIN or private data. For problems with your account, create a ticket in Support.',
            aiHello: 'Hi! 👋 I am the RBX Rewards assistant. How can I help you?', aiThinking: 'Thinking...',
            aiErrLimit: 'You have used all your messages for today. Come back tomorrow!', aiErrQuota: 'The AI chat is busy right now. Please try again later.',
            aiErrOff: 'The AI chat is currently turned off.', aiErrFail: 'The AI did not answer. Please try again in a moment.', aiLogin: 'Log in to use the AI chat.' },
        pl: { navAi: 'Czat AI', navAiMob: 'Czat AI', aiTitle: 'Czat AI', aiIntro: 'Zapytaj naszego asystenta AI o wszystko, co dotyczy RBX Rewards: zarabianie, wypłaty, pakiety, polecenia albo zasady.',
            aiPlaceholder: 'Wpisz pytanie...', aiSend: 'Wyślij', aiLeft: 'Pozostało dzisiaj wiadomości: {n} / {max}', aiNew: 'Nowa rozmowa',
            aiWarn: 'AI może się mylić. Nigdy nie podawaj PIN-u ani prywatnych danych. W sprawach Twojego konta napisz ticket w Supporcie.',
            aiHello: 'Cześć! 👋 Jestem asystentem RBX Rewards. W czym mogę pomóc?', aiThinking: 'Myślę...',
            aiErrLimit: 'Wykorzystałeś już wszystkie wiadomości na dziś. Wróć jutro!', aiErrQuota: 'Czat AI jest teraz przeciążony. Spróbuj ponownie później.',
            aiErrOff: 'Czat AI jest obecnie wyłączony.', aiErrFail: 'AI nie odpowiedziało. Spróbuj ponownie za chwilę.', aiLogin: 'Zaloguj się, aby korzystać z czatu AI.' },
        de: { navAi: 'KI-Chat', navAiMob: 'KI-Chat', aiTitle: 'KI-Chat', aiIntro: 'Frag unseren KI-Assistenten alles über RBX Rewards: Verdienen, Auszahlungen, Pakete, Empfehlungen oder Regeln.',
            aiPlaceholder: 'Schreib deine Frage...', aiSend: 'Senden', aiLeft: 'Heute verbleibende Nachrichten: {n} / {max}', aiNew: 'Neuer Chat',
            aiWarn: 'Die KI kann sich irren. Gib niemals deine PIN oder private Daten preis. Bei Problemen mit deinem Konto erstelle ein Ticket im Support.',
            aiHello: 'Hallo! 👋 Ich bin der Assistent von RBX Rewards. Wie kann ich helfen?', aiThinking: 'Denke nach...',
            aiErrLimit: 'Du hast heute alle Nachrichten verbraucht. Komm morgen wieder!', aiErrQuota: 'Der KI-Chat ist gerade ausgelastet. Versuch es später noch einmal.',
            aiErrOff: 'Der KI-Chat ist derzeit ausgeschaltet.', aiErrFail: 'Die KI hat nicht geantwortet. Versuch es gleich noch einmal.', aiLogin: 'Melde dich an, um den KI-Chat zu nutzen.' },
        ru: { navAi: 'ИИ-чат', navAiMob: 'ИИ-чат', aiTitle: 'ИИ-чат', aiIntro: 'Спросите нашего ИИ-помощника обо всём, что касается RBX Rewards: заработок, выплаты, пакеты, рефералы или правила.',
            aiPlaceholder: 'Введите вопрос...', aiSend: 'Отправить', aiLeft: 'Осталось сообщений сегодня: {n} / {max}', aiNew: 'Новый чат',
            aiWarn: 'ИИ может ошибаться. Никогда не сообщайте свой PIN или личные данные. По вопросам вашего аккаунта создайте тикет в поддержке.',
            aiHello: 'Привет! 👋 Я помощник RBX Rewards. Чем могу помочь?', aiThinking: 'Думаю...',
            aiErrLimit: 'Вы использовали все сообщения на сегодня. Возвращайтесь завтра!', aiErrQuota: 'ИИ-чат сейчас перегружен. Попробуйте позже.',
            aiErrOff: 'ИИ-чат сейчас выключен.', aiErrFail: 'ИИ не ответил. Попробуйте ещё раз через минуту.', aiLogin: 'Войдите, чтобы пользоваться ИИ-чатом.' },
        kk: { navAi: 'ЖИ-чат', navAiMob: 'ЖИ-чат', aiTitle: 'ЖИ-чат', aiIntro: 'Біздің ЖИ-көмекшімізден RBX Rewards туралы кез келген нәрсені сұраңыз: табыс, төлемдер, пакеттер, шақырулар немесе ережелер.',
            aiPlaceholder: 'Сұрағыңызды жазыңыз...', aiSend: 'Жіберу', aiLeft: 'Бүгін қалған хабарламалар: {n} / {max}', aiNew: 'Жаңа әңгіме',
            aiWarn: 'ЖИ қателесуі мүмкін. PIN-кодыңызды немесе жеке деректеріңізді ешқашан бермеңіз. Аккаунтыңызға қатысты мәселелер бойынша Қолдау бөлімінде тикет жазыңыз.',
            aiHello: 'Сәлем! 👋 Мен RBX Rewards көмекшісімін. Қалай көмектесе аламын?', aiThinking: 'Ойланып жатырмын...',
            aiErrLimit: 'Бүгінгі барлық хабарламаларыңызды пайдаландыңыз. Ертең қайта келіңіз!', aiErrQuota: 'ЖИ-чат қазір бос емес. Кейінірек қайталап көріңіз.',
            aiErrOff: 'ЖИ-чат қазір өшірулі.', aiErrFail: 'ЖИ жауап бермеді. Біраздан кейін қайталап көріңіз.', aiLogin: 'ЖИ-чатты пайдалану үшін кіріңіз.' }
    };
    // szybkie pytania + zgłaszanie rozmowy adminom
    const T2 = {
        en: { aiQ1: 'How many R$ do I have?', aiQ2: 'How do I withdraw money?', aiQ3: 'How much is missing for my bundle?', aiQ4: 'Why were my points deducted?',
            aiReport: '👎 Report to admins', aiReportAsk: 'Send this conversation to the admins? A private ticket will be created for you on our Discord.',
            aiReportOk: '✅ Sent! The admins will answer you in your ticket on Discord.', aiOpenDiscord: 'Open ticket on Discord',
            aiReportNoDiscord: 'Connect your Discord account first (Support tab), then try again.', aiReportNotMember: 'Join our Discord server first, then try again.',
            aiReportOpen: 'You already have an open report. Go to your ticket on Discord:', aiReportLimit: 'You have reached today\'s report limit. Use the Support tab.',
            aiReportFail: 'The report could not be sent. Please try again later.' },
        pl: { aiQ1: 'Ile mam R$?', aiQ2: 'Jak wypłacić pieniądze?', aiQ3: 'Ile brakuje mi do pakietu?', aiQ4: 'Czemu zabrało mi punkty?',
            aiReport: '👎 Zgłoś adminom', aiReportAsk: 'Wysłać tę rozmowę do adminów? Na naszym Discordzie powstanie dla Ciebie prywatny ticket.',
            aiReportOk: '✅ Wysłano! Admini odpowiedzą Ci w tickecie na Discordzie.', aiOpenDiscord: 'Otwórz ticket na Discordzie',
            aiReportNoDiscord: 'Najpierw połącz konto Discord (zakładka Support) i spróbuj ponownie.', aiReportNotMember: 'Najpierw dołącz do naszego serwera Discord i spróbuj ponownie.',
            aiReportOpen: 'Masz już otwarte zgłoszenie. Przejdź do swojego ticketu na Discordzie:', aiReportLimit: 'Dzisiejszy limit zgłoszeń wykorzystany. Skorzystaj z zakładki Support.',
            aiReportFail: 'Nie udało się wysłać zgłoszenia. Spróbuj ponownie później.' },
        de: { aiQ1: 'Wie viele R$ habe ich?', aiQ2: 'Wie zahle ich Geld aus?', aiQ3: 'Wie viel fehlt mir für mein Paket?', aiQ4: 'Warum wurden mir Punkte abgezogen?',
            aiReport: '👎 An Admins melden', aiReportAsk: 'Diesen Chat an die Admins senden? Auf unserem Discord wird ein privates Ticket für dich erstellt.',
            aiReportOk: '✅ Gesendet! Die Admins antworten dir in deinem Ticket auf Discord.', aiOpenDiscord: 'Ticket auf Discord öffnen',
            aiReportNoDiscord: 'Verbinde zuerst dein Discord-Konto (Tab Support) und versuche es erneut.', aiReportNotMember: 'Tritt zuerst unserem Discord-Server bei und versuche es erneut.',
            aiReportOpen: 'Du hast bereits eine offene Meldung. Geh zu deinem Ticket auf Discord:', aiReportLimit: 'Tageslimit für Meldungen erreicht. Nutze den Tab Support.',
            aiReportFail: 'Die Meldung konnte nicht gesendet werden. Versuch es später erneut.' },
        ru: { aiQ1: 'Сколько у меня R$?', aiQ2: 'Как вывести деньги?', aiQ3: 'Сколько не хватает до пакета?', aiQ4: 'Почему у меня списали баллы?',
            aiReport: '👎 Сообщить админам', aiReportAsk: 'Отправить этот чат админам? На нашем Discord будет создан приватный тикет для вас.',
            aiReportOk: '✅ Отправлено! Админы ответят вам в тикете на Discord.', aiOpenDiscord: 'Открыть тикет в Discord',
            aiReportNoDiscord: 'Сначала подключите Discord (вкладка Поддержка) и попробуйте снова.', aiReportNotMember: 'Сначала зайдите на наш сервер Discord и попробуйте снова.',
            aiReportOpen: 'У вас уже есть открытое обращение. Перейдите в свой тикет в Discord:', aiReportLimit: 'Дневной лимит обращений исчерпан. Используйте вкладку Поддержка.',
            aiReportFail: 'Не удалось отправить обращение. Попробуйте позже.' },
        kk: { aiQ1: 'Менде қанша R$ бар?', aiQ2: 'Ақшаны қалай шығарамын?', aiQ3: 'Пакетке қанша жетпейді?', aiQ4: 'Ұпайларым неге алынды?',
            aiReport: '👎 Әкімшілерге хабарлау', aiReportAsk: 'Бұл әңгімені әкімшілерге жіберу керек пе? Біздің Discord-та сізге жеке тикет ашылады.',
            aiReportOk: '✅ Жіберілді! Әкімшілер Discord-тағы тикетте жауап береді.', aiOpenDiscord: 'Discord-та тикетті ашу',
            aiReportNoDiscord: 'Алдымен Discord аккаунтыңызды қосыңыз (Қолдау бөлімі) және қайталап көріңіз.', aiReportNotMember: 'Алдымен біздің Discord серверіне қосылып, қайталап көріңіз.',
            aiReportOpen: 'Сізде ашық хабарлама бар. Discord-тағы тикетке өтіңіз:', aiReportLimit: 'Бүгінгі хабарлама лимиті таусылды. Қолдау бөлімін пайдаланыңыз.',
            aiReportFail: 'Хабарламаны жіберу мүмкін болмады. Кейінірек қайталап көріңіз.' }
    };
    Object.keys(T2).forEach(l => Object.assign(T[l], T2[l]));
    try { Object.keys(T).forEach(l => { if (typeof translations !== 'undefined' && translations[l]) Object.assign(translations[l], T[l]); }); } catch (e) {}
    // kazachski może się wczytać później (lang-kk.js) - dopisujemy przy okazji
    const ensureKk = () => { try { if (translations.kk && !translations.kk.navAi) Object.assign(translations.kk, T.kk); } catch (e) {} };

    const $ = id => document.getElementById(id);
    const tr = k => { ensureKk(); return typeof bt === 'function' ? bt(k) : k; };
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const me = () => { try { return localStorage.getItem('rbx_username') || ''; } catch (e) { return ''; } };
    const lang = () => { try { return localStorage.getItem('rbx_lang') || 'en'; } catch (e) { return 'en'; } };
    const store = () => 'rbx_ai_chat_' + me().toLowerCase();

    let msgs = [], status = null, sending = false;
    const load = () => { try { msgs = JSON.parse(sessionStorage.getItem(store()) || '[]'); } catch (e) { msgs = []; } };
    const save = () => { try { sessionStorage.setItem(store(), JSON.stringify(msgs.slice(-30))); } catch (e) {} };

    const css = document.createElement('style');
    css.textContent = `
        .ai-box { text-align: left; display: flex; flex-direction: column; gap: 12px; }
        .ai-intro { color: #a0a0b0; margin: 0; }
        .ai-log { background: #0f1115; border: 1px solid #2a2e39; border-radius: 10px; padding: 14px; height: 420px; overflow-y: auto; display: flex; flex-direction: column; gap: 10px; }
        .ai-msg { max-width: 85%; padding: 10px 13px; border-radius: 12px; line-height: 1.5; font-size: 0.95rem; white-space: pre-wrap; word-break: break-word; }
        .ai-msg.user { align-self: flex-end; background: #00e676; color: #000; border-bottom-right-radius: 4px; }
        .ai-msg.ai { align-self: flex-start; background: #1e222b; color: #e6e8ee; border: 1px solid #2a2e39; border-bottom-left-radius: 4px; }
        .ai-msg.err { align-self: center; background: rgba(255, 51, 51, 0.12); color: #ff6b6b; font-size: 0.85rem; }
        .ai-msg.thinking { opacity: 0.7; font-style: italic; }
        .ai-form { display: flex; gap: 8px; }
        .ai-form textarea { flex: 1; resize: none; height: 46px; padding: 12px; border-radius: 8px; border: 1px solid #333947; background: #0f1115; color: #fff; font-family: inherit; font-size: 0.95rem; box-sizing: border-box; }
        .ai-form button { flex: 0 0 auto; background: #00e676; color: #000; border: none; border-radius: 8px; padding: 0 20px; font-weight: bold; cursor: pointer; }
        .ai-form button:disabled { opacity: 0.5; cursor: default; }
        .ai-foot { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; }
        .ai-left { color: #ffb703; font-size: 0.85rem; font-weight: bold; }
        .ai-new { background: transparent; border: 1px solid #333947; color: #a0a0b0; border-radius: 6px; padding: 6px 12px; cursor: pointer; font-size: 0.85rem; }
        .ai-warn { color: #8a90a0; font-size: 0.8rem; line-height: 1.45; margin: 0; }
        .ai-msg b { color: #fff; }
        .ai-msg.user b { color: #000; }
        .ai-msg .ai-li { display: block; padding-left: 1.1em; text-indent: -0.8em; }
        .ai-msg a { color: #00e676; font-weight: bold; }
        .ai-chips { display: flex; flex-wrap: wrap; gap: 8px; }
        .ai-chip { background: rgba(0, 230, 118, 0.08); border: 1px solid rgba(0, 230, 118, 0.35); color: #00e676; border-radius: 999px; padding: 6px 12px; font-size: 0.85rem; cursor: pointer; }
        .ai-chip:disabled { opacity: 0.5; cursor: default; }
        .ai-foot-btns { display: flex; gap: 8px; flex-wrap: wrap; }
        .ai-report { background: transparent; border: 1px solid rgba(255, 107, 107, 0.5); color: #ff8a8a; border-radius: 6px; padding: 6px 12px; cursor: pointer; font-size: 0.85rem; }
        .ai-report:disabled { opacity: 0.4; cursor: default; }
        .ai-msg.ok { align-self: center; background: rgba(0, 230, 118, 0.1); color: #00e676; font-size: 0.85rem; }
        @media (max-width: 768px) { .ai-log { height: 55vh; } .ai-msg { max-width: 92%; } }
        .side-nav .nav-item span[data-lang="navAi"]::before, #mob-nav-ai > span::before, .section-title[data-lang="aiTitle"]::before {
            content: ''; display: inline-block; flex-shrink: 0; background-color: currentColor;
            --ico: url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23000%22 stroke-width=%222%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M20 12.5a7.5 7.5 0 0 1-11.2 6.5L4 20l1.1-4.3A7.5 7.5 0 1 1 20 12.5z%22/%3E%3Cpath d=%22M12.5 8.5l.8 1.7 1.7.8-1.7.8-.8 1.7-.8-1.7-1.7-.8 1.7-.8z%22/%3E%3C/svg%3E");
            -webkit-mask: var(--ico) center / contain no-repeat; mask: var(--ico) center / contain no-repeat; }
        .side-nav .nav-item span[data-lang="navAi"]::before { width: 18px; height: 18px; vertical-align: -3px; margin-right: 10px; }
        #mob-nav-ai > span::before { display: block; width: 22px; height: 22px; margin: 0 auto 4px auto; }
        .section-title[data-lang="aiTitle"]::before { width: 0.95em; height: 0.95em; vertical-align: -0.12em; margin-right: 0.45em; background-color: #00e676; }
    `;
    document.head.appendChild(css);

    function inject() {
        const sup = $('nav-support');
        if (sup && !$('nav-ai')) sup.insertAdjacentHTML('beforebegin', `<a id="nav-ai" class="nav-item" onclick="switchTab('ai')" style="display: none;"><span data-lang="navAi">${esc(tr('navAi'))}</span></a>`);
        const mob = document.querySelector('.mobile-nav');
        if (mob && !$('mob-nav-ai')) {
            const html = `<div class="nav-item" id="mob-nav-ai" onclick="switchTab('ai')" style="display: none;"><span></span> <div data-lang="navAiMob">${esc(tr('navAiMob'))}</div></div>`;
            const anchor = $('mob-nav-settings');
            if (anchor) anchor.insertAdjacentHTML('beforebegin', html); else mob.insertAdjacentHTML('beforeend', html);
        }
        const tabSup = $('tab-support');
        if (tabSup && !$('tab-ai')) tabSup.insertAdjacentHTML('beforebegin', `
      <main id="tab-ai" style="display: none;">
        <h2 class="section-title" data-lang="aiTitle">${esc(tr('aiTitle'))}</h2>
        <div class="content-box ai-box no-cur">
          <p class="ai-intro" data-lang="aiIntro">${esc(tr('aiIntro'))}</p>
          <div class="ai-log" id="aiLog"></div>
          <div class="ai-chips" id="aiChips"></div>
          <div class="ai-form">
            <textarea id="aiInput" maxlength="500" data-lang-placeholder="aiPlaceholder" placeholder="${esc(tr('aiPlaceholder'))}"></textarea>
            <button id="aiSend" data-lang="aiSend">${esc(tr('aiSend'))}</button>
          </div>
          <div class="ai-foot"><span class="ai-left" id="aiLeft"></span><span class="ai-foot-btns"><button class="ai-report" id="aiReport" data-lang="aiReport">${esc(tr('aiReport'))}</button><button class="ai-new" id="aiNew" data-lang="aiNew">${esc(tr('aiNew'))}</button></span></div>
          <p class="ai-warn" data-lang="aiWarn">${esc(tr('aiWarn'))}</p>
        </div>
      </main>`);
        const input = $('aiInput');
        if (input && !input.dataset.ready) {
            input.dataset.ready = '1';
            $('aiSend').onclick = send;
            input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } });
            $('aiNew').onclick = () => { msgs = []; save(); render(); };
            $('aiReport').onclick = report;
        }
    }

    function render(extra) {
        const log = $('aiLog'); if (!log) return;
        if (!me()) { log.innerHTML = `<div class="ai-msg ai">${esc(tr('aiLogin'))}</div>`; return; }
        let html = `<div class="ai-msg ai">${esc(tr('aiHello'))}</div>`;
        html += msgs.map(m => `<div class="ai-msg ${m.role === 'ai' ? 'ai' : 'user'}">${m.role === 'ai' ? fmt(m.text) : esc(m.text)}</div>`).join('');
        if (extra) html += extra;
        log.innerHTML = html;
        log.scrollTop = log.scrollHeight;
        const chips = $('aiChips');
        if (chips) chips.innerHTML = ['aiQ1', 'aiQ2', 'aiQ3', 'aiQ4'].map(k => `<button class="ai-chip" data-q="${k}"${sending ? ' disabled' : ''}>${esc(tr(k))}</button>`).join('');
        if (chips) chips.querySelectorAll('.ai-chip').forEach(b => b.onclick = () => { const i = $('aiInput'); if (i && !sending) { i.value = tr(b.dataset.q); send(); } });
        const rep = $('aiReport');
        if (rep) rep.disabled = sending || !msgs.some(m => m.role === 'ai');
        const left = $('aiLeft');
        if (left) left.innerText = status && status.enabled ? tr('aiLeft').replace('{n}', Math.max(0, status.limit - status.used)).replace('{max}', status.limit) : (status && !status.enabled ? tr('aiErrOff') : '');
    }

    // bezpieczne formatowanie odpowiedzi AI: najpierw escape, potem **pogrubienie** i listy "- "
    function fmt(text) {
        return esc(text).split('\n').map(line => {
            let l = line.replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>');
            const m = /^\s*[-*•]\s+(.*)$/.exec(l);
            return m ? `<span class="ai-li">• ${m[1]}</span>` : l;
        }).join('\n').replace(/<\/span>\n/g, '</span>');
    }

    async function report() {
        if (sending || !msgs.some(m => m.role === 'ai')) return;
        if (!window.confirm(tr('aiReportAsk'))) return;
        sending = true; render();
        let html = '';
        try {
            const r = await fetch('/api/ai-chat/ticket', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: msgs.slice(-20) }) });
            const d = await r.json().catch(() => ({}));
            const link = u => u ? ` <a href="${esc(u)}" target="_blank" rel="noopener">${esc(tr('aiOpenDiscord'))}</a>` : '';
            if (r.ok && d.success) html = `<div class="ai-msg ok">${esc(tr('aiReportOk'))}${link(d.channelUrl)}</div>`;
            else {
                const map = { NO_DISCORD: 'aiReportNoDiscord', NOT_MEMBER: 'aiReportNotMember', OPEN: 'aiReportOpen', TLIMIT: 'aiReportLimit' };
                html = `<div class="ai-msg err">${esc(tr(map[d.code] || 'aiReportFail'))}${d.code === 'OPEN' ? link(d.channelUrl) : ''}</div>`;
            }
        } catch (e) { html = `<div class="ai-msg err">${esc(tr('aiReportFail'))}</div>`; }
        sending = false; render(html);
    }

    async function loadStatus() {
        if (!me()) return;
        try { const r = await fetch('/api/ai-chat-status/' + encodeURIComponent(me())); if (r.ok) status = await r.json(); } catch (e) {}
        render();
    }

    async function send() {
        const input = $('aiInput'); if (!input || sending || !me()) return;
        const text = input.value.trim(); if (!text) return;
        sending = true; $('aiSend').disabled = true; input.value = '';
        msgs.push({ role: 'user', text }); save();
        render(`<div class="ai-msg ai thinking">${esc(tr('aiThinking'))}</div>`);
        let errHtml = '';
        try {
            const r = await fetch('/api/ai-chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: msgs.slice(-10), lang: lang() }) });
            const d = await r.json().catch(() => ({}));
            if (r.ok && d.success) {
                msgs.push({ role: 'ai', text: d.reply }); save();
                status = Object.assign(status || { enabled: true }, { used: d.used, limit: d.limit });
            } else {
                msgs.pop(); save(); input.value = text; // wiadomość wraca do pola, żeby nie przepadła
                const map = { LIMIT: 'aiErrLimit', QUOTA: 'aiErrQuota', OFF: 'aiErrOff' };
                if (d.code === 'LIMIT' && status) status.used = status.limit;
                errHtml = `<div class="ai-msg err">${esc(tr(map[d.code] || 'aiErrFail'))}</div>`;
            }
        } catch (e) { msgs.pop(); save(); input.value = text; errHtml = `<div class="ai-msg err">${esc(tr('aiErrFail'))}</div>`; }
        sending = false; $('aiSend').disabled = false;
        render(errHtml);
    }

    const origSwitch = window.switchTab;
    if (typeof origSwitch === 'function') {
        window.switchTab = function (tabId) {
            const t = $('tab-ai'); if (t) t.style.display = 'none';
            const r = origSwitch.apply(this, arguments);
            if (tabId === 'ai') { load(); render(); loadStatus(); setTimeout(() => { const i = $('aiInput'); if (i) i.focus(); }, 50); }
            return r;
        };
    }
    const origCheck = window.checkLoginStatus;
    if (typeof origCheck === 'function') {
        window.checkLoginStatus = function () {
            const r = origCheck.apply(this, arguments);
            const logged = !!me();
            ['nav-ai', 'mob-nav-ai'].forEach(id => { const el = $(id); if (el) el.style.display = logged ? 'block' : 'none'; });
            if (!logged) { const t = $('tab-ai'); if (t && t.style.display !== 'none') window.switchTab('home'); }
            return r;
        };
    }
    const origLang = window.changeLang;
    if (typeof origLang === 'function') window.changeLang = function () { ensureKk(); const r = origLang.apply(this, arguments); render(); return r; };

    inject();
})();
