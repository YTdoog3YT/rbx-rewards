// =================== CZAT AI (pomocnik RBX Rewards, Google Gemini - darmowy pakiet) ===================
// Zakładka "Czat AI" na stronie: AI odpowiada na pytania o RBX Rewards (zarabianie, wypłaty, pakiety, polecenia, zasady).
// Tylko dla zalogowanych, limit wiadomości dziennie na gracza. Klucz w zmiennej na Renderze: GEMINI_API_KEY.
// Model wybiera się sam (stabilny "flash" z listy modeli Google), można go wymusić zmienną GEMINI_MODEL.
// Darmowy pakiet Gemini ma dzienny limit całego projektu - gdy się skończy, czat pokazuje "wróć później".
const mongoose = require('mongoose');

const DAILY_LIMIT = 20;            // wiadomości na gracza dziennie
const MAX_MSG_LEN = 500;           // max długość jednej wiadomości gracza
const MAX_HISTORY = 10;            // ile ostatnich wiadomości wysyłamy do AI (kontekst rozmowy)
const API = 'https://generativelanguage.googleapis.com/v1beta';

const apiKey = () => process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || process.env.GEMINI_KEY || process.env.GOOGLE_GEMINI_API_KEY || '';
const polandDay = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Warsaw' });
const keyOf = u => String(u || '').trim().toLowerCase();

const AiUsageSchema = new mongoose.Schema({ userKey: String, day: String, count: { type: Number, default: 0 } });
AiUsageSchema.index({ userKey: 1, day: 1 }, { unique: true });
const AiUsage = mongoose.models.AiUsage || mongoose.model('AiUsage', AiUsageSchema);

const LANG_NAMES = { en: 'English', pl: 'Polish', de: 'German', ru: 'Russian', kk: 'Kazakh (Cyrillic script)' };

// wiedza o stronie - AI odpowiada tylko na tej podstawie
const SYSTEM_PROMPT = `You are the friendly assistant of RBX Rewards (rbx-rewards.pl), a rewards website where players earn points for surveys and tasks.
Answer ONLY questions about RBX Rewards and how to use it. If someone asks about something unrelated, politely say you can only help with RBX Rewards.
Keep answers short (max ~6 sentences), clear and friendly. Use simple language. Never invent features, numbers or promises that are not listed below.

FACTS ABOUT RBX REWARDS:
- Players earn R$ points by completing surveys and tasks from partners: CPX Research (paid surveys, most offers), TheoremReach (short surveys) and TimeWall (tasks, surveys, app tests; our top pick). Points are added after the partner confirms the task, usually within minutes, sometimes later.
- Partners can later reject a task (random answers, answering too fast, VPN, multiple accounts). Then the points and the related referral bonus are deducted. Every change is visible in the account history.
- R$ points are our own loyalty points, NOT Robux. RBX Rewards is not affiliated with Roblox Corporation.
- Rate: 1 R$ = $0.025. Minimum payout: 1 R$. Payouts go to Revolut (player gives their Revtag, it is locked to the account after the first payout). Players from Poland can also use BLIK transfer to a phone number (paid in PLN). Every payout is checked manually by the team, so it is not instant. Payout methods depend on the country chosen at registration.
- Bundles: players can spend R$ on game bundles: Robux packs, War Thunder Golden Eagles gifts and Star Stable Star Coins gift cards. You pick a bundle and fill its progress bar with R$; when fully paid, the team delivers it. Prices include an activation fee. Some bundles may be unavailable in some countries.
- Referrals: each player has a referral link/code. The inviter gets an extra 15% of everything the invited friend earns, for life.
- Wheel of Fortune: earn at least 4.50 R$ from quests in a day to unlock a daily spin. Levels: every 1 R$ earned from quests gives 100 XP; levels give R$ rewards. Promo codes can be redeemed in the Promo Codes tab (codes are posted on our Discord).
- Login: nickname + own 6-digit PIN. We never ask for a Roblox password. Forgot PIN -> contact us on Discord or rbxrewards.kontakt@gmail.com.
- Settings tab: connect Discord, change profile picture (checked by admins before it is visible; only your own photo, nothing vulgar or offensive), request a name change (approved by admins; the referral link changes too), light/dark mode. Currency selector next to the language (USD, PLN, EUR, NOK, KZT) only changes how amounts are displayed. Currency calculator tab converts R$ and currencies.
- Support: tickets on our Discord server (connect Discord in the Support tab, then create a ticket). Discord: discord.gg/ca8a9e33ke. E-mail: rbxrewards.kontakt@gmail.com.

RULES:
- You cannot see or change anyone's account, balance, payouts or bundles. For problems with a specific account, payout, missing points or bans, tell the player to create a ticket in the Support tab.
- Never ask for or accept PINs, passwords or private data. If someone shares them, tell them not to.
- Never promise that a payout, task or request will be approved, or when.
- Do not help with cheating, VPNs, multiple accounts or getting around rules.`;

let chosenModel = null, modelAt = 0;
async function pickModel() {
    if (process.env.GEMINI_MODEL) return process.env.GEMINI_MODEL;
    if (chosenModel && Date.now() - modelAt < 24 * 3600 * 1000) return chosenModel;
    const r = await fetch(`${API}/models?pageSize=200`, { headers: { 'x-goog-api-key': apiKey() } });
    if (!r.ok) throw new Error('lista modeli HTTP ' + r.status);
    const d = await r.json();
    const ok = (d.models || [])
        .filter(m => (m.supportedGenerationMethods || []).includes('generateContent'))
        .map(m => String(m.name || '').replace(/^models\//, ''))
        .filter(n => /flash/i.test(n) && !/(preview|exp|image|tts|live|audio|thinking|embedding|8b)/i.test(n));
    // najpierw "flash-lite" (zwykle większe darmowe limity), potem "flash"; nowsze wersje przed starszymi
    const ver = n => { const m = /gemini-(\d+(?:\.\d+)?)/.exec(n); return m ? parseFloat(m[1]) : 0; };
    ok.sort((a, b) => (/lite/.test(b) - /lite/.test(a)) || (ver(b) - ver(a)) || (a.length - b.length));
    if (!ok.length) throw new Error('brak pasującego modelu flash');
    chosenModel = ok[0]; modelAt = Date.now();
    console.log('[czat AI] wybrany model:', chosenModel);
    return chosenModel;
}

async function askGemini(history, lang) {
    const model = await pickModel();
    const contents = history.map(m => ({ role: m.role === 'ai' ? 'model' : 'user', parts: [{ text: m.text }] }));
    const r = await fetch(`${API}/models/${encodeURIComponent(model)}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey() },
        body: JSON.stringify({
            systemInstruction: { parts: [{ text: SYSTEM_PROMPT + `\n\nAlways reply in ${LANG_NAMES[lang] || 'the language the player writes in'} unless the player clearly writes in another language.` }] },
            contents,
            generationConfig: { temperature: 0.4, maxOutputTokens: 600 }
        })
    });
    if (r.status === 429) { const e = new Error('limit Google'); e.code = 'QUOTA'; throw e; }
    if (r.status === 404) { chosenModel = null; }
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error('Gemini HTTP ' + r.status + ' ' + (d.error && d.error.message ? d.error.message : ''));
    const cand = d.candidates && d.candidates[0];
    const text = cand && cand.content && (cand.content.parts || []).map(p => p.text || '').join('').trim();
    if (!text) { const e = new Error('pusta odpowiedź (' + (cand && cand.finishReason) + ')'); e.code = 'EMPTY'; throw e; }
    return text;
}

function registerAiChatRoutes(app, { findUserCI }) {
    if (!apiKey()) console.log('[czat AI] brak klucza GEMINI_API_KEY - czat wyłączony');

    // stan: ile wiadomości zostało dzisiaj (adres chroniony sesją)
    app.get('/api/ai-chat-status/:username', async (req, res) => {
        try {
            const user = await findUserCI(String(req.params.username || ''));
            if (!user) return res.status(404).json({ error: 'Brak użytkownika.' });
            const u = await AiUsage.findOne({ userKey: keyOf(user.username), day: polandDay() }).lean();
            res.json({ enabled: !!apiKey(), used: u ? u.count : 0, limit: DAILY_LIMIT });
        } catch (e) { res.status(500).json({ error: 'Błąd serwera.' }); }
    });

    // wiadomość do AI (adres chroniony sesją)
    const busy = new Set();
    app.post('/api/ai-chat', async (req, res) => {
        if (!apiKey()) return res.status(503).json({ error: 'Czat AI jest wyłączony.', code: 'OFF' });
        let lockKey = '';
        try {
            const user = await findUserCI(String(req.body.username || ''));
            if (!user) return res.status(404).json({ error: 'Brak użytkownika.' });
            const lang = LANG_NAMES[req.body.lang] ? req.body.lang : 'en';
            const raw = Array.isArray(req.body.messages) ? req.body.messages : [];
            const history = raw.slice(-MAX_HISTORY).map(m => ({ role: m && m.role === 'ai' ? 'ai' : 'user', text: String((m && m.text) || '').slice(0, m && m.role === 'ai' ? 2000 : MAX_MSG_LEN).trim() })).filter(m => m.text);
            while (history.length && history[0].role !== 'user') history.shift(); // rozmowa musi zaczynać się od gracza
            const last = history[history.length - 1];
            if (!last || last.role !== 'user') return res.status(400).json({ error: 'Pusta wiadomość.', code: 'EMPTY_MSG' });

            lockKey = keyOf(user.username);
            if (busy.has(lockKey)) return res.status(429).json({ error: 'Poczekaj na odpowiedź.', code: 'BUSY' });
            busy.add(lockKey);

            const day = polandDay();
            const usage = await AiUsage.findOne({ userKey: lockKey, day }).lean();
            if (usage && usage.count >= DAILY_LIMIT) return res.status(429).json({ error: 'Dzienny limit wiadomości wykorzystany.', code: 'LIMIT', used: usage.count, limit: DAILY_LIMIT });

            const reply = await askGemini(history, lang);
            const upd = await AiUsage.findOneAndUpdate({ userKey: lockKey, day }, { $inc: { count: 1 } }, { upsert: true, new: true });
            res.json({ success: true, reply, used: upd.count, limit: DAILY_LIMIT });
        } catch (e) {
            if (e.code === 'QUOTA') return res.status(503).json({ error: 'Czat AI jest chwilowo przeciążony.', code: 'QUOTA' });
            console.error('[czat AI]', e.message);
            res.status(502).json({ error: 'Czat AI nie odpowiedział.', code: 'FAIL' });
        } finally { if (lockKey) busy.delete(lockKey); }
    });
}

module.exports = { registerAiChatRoutes, AiUsage };
