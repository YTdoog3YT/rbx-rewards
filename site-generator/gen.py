import json, os, html, importlib.util, glob

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(BASE, 'out', 'public')
SITE = 'https://rbx-rewards.pl'
LANGS = ['en', 'pl', 'de', 'ru']
ADS_HEAD = ('<meta name="google-adsense-account" content="ca-pub-6665069359963275">\n'
            '    <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-6665069359963275" crossorigin="anonymous"></script>')
DISCORD_URL = 'https://discord.gg/ca8a9e33ke'
EMAIL = 'rbxrewards.kontakt@gmail.com'

UI = {
    'en': {'navHome': '← Back to Home', 'navBlog': '← All guides', 'moreGuides': 'More guides', 'readMore': 'Read the guide →',
           'blogTitle': 'RBX Rewards Blog & Guides', 'blogSub': 'Practical guides about Roblox, War Thunder, online surveys, Discord and staying safe online, written by the RBX Rewards team.',
           'fHome': 'Home', 'fBlog': 'Blog', 'fTerms': 'Terms of Service', 'fPrivacy': 'Privacy Policy',
           'fContact': 'Contact: our <a href="' + DISCORD_URL + '" target="_blank" rel="noopener">Discord server</a> (main channel) or <a href="mailto:' + EMAIL + '">' + EMAIL + '</a>',
           'fNotAff': '© 2026 RBX Rewards. Not affiliated with Roblox Corporation, Gaijin Entertainment, Star Stable Entertainment or Discord.',
           'fAboutL': 'About us', 'fContactL': 'Contact', 'fPayoutsL': 'Payout proofs'},
    'pl': {'navHome': '← Powrót na Stronę Główną', 'navBlog': '← Wszystkie poradniki', 'moreGuides': 'Więcej poradników', 'readMore': 'Czytaj poradnik →',
           'blogTitle': 'Blog i Poradniki RBX Rewards', 'blogSub': 'Praktyczne poradniki o Robloxie, War Thunderze, ankietach online, Discordzie i bezpieczeństwie w sieci, przygotowane przez zespół RBX Rewards.',
           'fHome': 'Strona Główna', 'fBlog': 'Blog', 'fTerms': 'Regulamin', 'fPrivacy': 'Polityka Prywatności',
           'fContact': 'Kontakt: nasz <a href="' + DISCORD_URL + '" target="_blank" rel="noopener">serwer Discord</a> (główny kanał) lub <a href="mailto:' + EMAIL + '">' + EMAIL + '</a>',
           'fNotAff': '© 2026 RBX Rewards. Nie jesteśmy powiązani z Roblox Corporation, Gaijin Entertainment, Star Stable Entertainment ani Discordem.',
           'fAboutL': 'O nas', 'fContactL': 'Kontakt', 'fPayoutsL': 'Dowody wypłat'},
    'de': {'navHome': '← Zurück zur Startseite', 'navBlog': '← Alle Guides', 'moreGuides': 'Weitere Guides', 'readMore': 'Guide lesen →',
           'blogTitle': 'RBX Rewards Blog & Guides', 'blogSub': 'Praktische Guides zu Roblox, War Thunder, Online-Umfragen, Discord und Sicherheit im Internet, geschrieben vom RBX-Rewards-Team.',
           'fHome': 'Startseite', 'fBlog': 'Blog', 'fTerms': 'Nutzungsbedingungen', 'fPrivacy': 'Datenschutzerklärung',
           'fContact': 'Kontakt: unser <a href="' + DISCORD_URL + '" target="_blank" rel="noopener">Discord-Server</a> (Hauptkanal) oder <a href="mailto:' + EMAIL + '">' + EMAIL + '</a>',
           'fNotAff': '© 2026 RBX Rewards. Nicht verbunden mit Roblox Corporation, Gaijin Entertainment, Star Stable Entertainment oder Discord.',
           'fAboutL': 'Über uns', 'fContactL': 'Kontakt', 'fPayoutsL': 'Auszahlungsnachweise'},
    'ru': {'navHome': '← Назад на Главную', 'navBlog': '← Все гайды', 'moreGuides': 'Другие гайды', 'readMore': 'Читать гайд →',
           'blogTitle': 'Блог и гайды RBX Rewards', 'blogSub': 'Практические гайды о Roblox, War Thunder, онлайн-опросах, Discord и безопасности в интернете от команды RBX Rewards.',
           'fHome': 'Главная', 'fBlog': 'Блог', 'fTerms': 'Условия использования', 'fPrivacy': 'Политика конфиденциальности',
           'fContact': 'Контакты: наш <a href="' + DISCORD_URL + '" target="_blank" rel="noopener">сервер Discord</a> (основной канал) или <a href="mailto:' + EMAIL + '">' + EMAIL + '</a>',
           'fNotAff': '© 2026 RBX Rewards. Не связаны с Roblox Corporation, Gaijin Entertainment, Star Stable Entertainment или Discord.',
           'fAboutL': 'О нас', 'fContactL': 'Контакты', 'fPayoutsL': 'Подтверждения выплат'},
}

CSS = """
        * { box-sizing: border-box; }
        body { background-color: #0f1115; color: #b4b8c4; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 40px 20px; line-height: 1.75; margin: 0; }
        .container { max-width: 820px; margin: 0 auto; }
        .top-bar { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 15px; margin-bottom: 20px; }
        .nav-back { display: inline-block; padding: 10px 20px; background: #00e676; color: #000; text-decoration: none; border-radius: 6px; font-weight: bold; }
        .nav-back:hover { background: #00c853; }
        .lang-selector select { background: #181b22; color: #fff; border: 1px solid #333947; padding: 10px 14px; border-radius: 6px; font-weight: bold; cursor: pointer; font-size: 0.95rem; }
        .card { background: #181b22; padding: 35px; border-radius: 12px; border: 1px solid #2a2e39; margin-bottom: 25px; }
        .meta { font-size: 0.8rem; color: #00e676; text-transform: uppercase; letter-spacing: 1.2px; font-weight: bold; display: block; margin-bottom: 10px; }
        h1 { color: #fff; margin: 0 0 15px 0; font-size: 2rem; line-height: 1.25; }
        .lead { font-size: 1.12rem; color: #d6d9e0; margin-bottom: 20px; }
        #artBody h2 { color: #ffb703; margin: 30px 0 10px 0; font-size: 1.35rem; }
        #artBody p { margin: 0 0 15px 0; font-size: 1.03rem; }
        #artBody ul, #artBody ol { margin: 0 0 15px 0; padding-left: 22px; }
        #artBody li { margin-bottom: 8px; }
        #artBody strong { color: #fff; }
        a { color: #00e676; }
        .ad-slot { margin: 10px 0 20px 0; }
        .related h2, .index-head h1 { color: #00e676; }
        .related ul { padding-left: 20px; margin: 0; }
        .related li { margin-bottom: 8px; }
        .post { display: block; text-decoration: none; color: inherit; transition: 0.2s; }
        .post:hover { border-color: #00e676; transform: translateY(-2px); }
        .post h2 { color: #fff; margin: 0 0 10px 0; font-size: 1.4rem; }
        .post p { margin: 0 0 12px 0; }
        .post .more { color: #00e676; font-weight: bold; }
        footer { text-align: center; margin-top: 40px; padding-top: 20px; border-top: 1px solid #2a2e39; font-size: 0.9rem; color: #777; }
        footer a { color: #00e676; text-decoration: none; margin: 0 6px; }
        footer p { margin: 8px 0; }
        @media (max-width: 600px) { body { padding: 20px 12px; } .card { padding: 22px; } h1 { font-size: 1.6rem; } }
"""

LANG_SELECT = """<div class="lang-selector">
                <select id="langSelect" onchange="changeLang(this.value)" aria-label="Language">
                    <option value="en">🇬🇧 English</option>
                    <option value="pl">🇵🇱 Polski</option>
                    <option value="de">🇩🇪 Deutsch</option>
                    <option value="ru">🇷🇺 Русский</option>
                </select>
            </div>"""


def footer_html():
    u = UI['en']
    return f"""<footer>
            <p><a href="/" data-lang="fHome">{u['fHome']}</a> | <a href="/blog.html" data-lang="fBlog">{u['fBlog']}</a> | <a href="/about.html" data-lang="fAboutL">{u['fAboutL']}</a> | <a href="/payouts.html" data-lang="fPayoutsL">{u['fPayoutsL']}</a> | <a href="/contact.html" data-lang="fContactL">{u['fContactL']}</a></p>
            <p><a href="/terms.html" data-lang="fTerms">{u['fTerms']}</a> | <a href="/privacy.html" data-lang="fPrivacy">{u['fPrivacy']}</a></p>
            <p data-lang="fContact">{u['fContact']}</p>
            <p data-lang="fNotAff">{u['fNotAff']}</p>
        </footer>"""


def js_json(obj):
    # bezpieczne osadzenie w <script>
    return json.dumps(obj, ensure_ascii=False).replace('</', '<\\/')


SWITCH_JS = """
        function changeLang(lang) {
            if (!LANG_SET.includes(lang)) lang = 'en';
            try { localStorage.setItem('rbx_lang', lang); } catch (e) {}
            document.documentElement.lang = lang;
            const sel = document.getElementById('langSelect'); if (sel) sel.value = lang;
            document.querySelectorAll('[data-lang]').forEach(el => {
                const key = el.getAttribute('data-lang');
                const val = (T[lang] && T[lang][key]) || (T.en && T.en[key]);
                if (val) el.innerHTML = val;
            });
            if (typeof onLangChange === 'function') onLangChange(lang);
        }
        document.addEventListener('DOMContentLoaded', function () {
            let saved = 'en';
            try { saved = localStorage.getItem('rbx_lang') || 'en'; } catch (e) {}
            changeLang(saved);
        });
"""


def load_articles():
    arts = []
    for path in sorted(glob.glob(os.path.join(BASE, 'content', 'a*.py'))):
        spec = importlib.util.spec_from_file_location(os.path.basename(path)[:-3], path)
        m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
        arts.append(m.ARTICLE)
    arts.sort(key=lambda a: a['order'])
    return arts


def article_page(a, arts):
    en = a['en']
    pool = [o for o in arts if o['slug'] != a['slug']]
    linked = [o for o in pool if '/blog/' + o['slug'] + '.html' in a['en']['body']]
    idx = [o['slug'] for o in arts].index(a['slug'])
    near = [arts[(idx + k) % len(arts)] for k in range(1, len(arts))]
    others = []
    for o in linked + near:
        if o['slug'] != a['slug'] and o not in others:
            others.append(o)
    others = others[:5]
    T = {lang: dict(UI[lang]) for lang in LANGS}
    rel_items = '\n'.join(f'                <li><a href="/blog/{o["slug"]}.html" data-lang="rel_{o["slug"]}">{html.escape(o["en"]["title"])}</a></li>' for o in others)
    for lang in LANGS:
        for o in others:
            T[lang]['rel_' + o['slug']] = html.escape(o[lang]['title'])
    art = {lang: {'title': a[lang]['title'], 'meta': a[lang]['meta'], 'lead': a[lang]['lead'], 'body': a[lang]['body'], 'pageTitle': a[lang]['title'] + ' - RBX Rewards', 'desc': a[lang]['desc']} for lang in LANGS}
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{html.escape(en['title'])} - RBX Rewards</title>
    <meta name="description" content="{html.escape(en['desc'])}">
    <link rel="canonical" href="{SITE}/blog/{a['slug']}.html">
    <meta property="og:title" content="{html.escape(en['title'])}">
    <meta property="og:description" content="{html.escape(en['desc'])}">
    <meta property="og:type" content="article">
    <meta property="og:url" content="{SITE}/blog/{a['slug']}.html">
    <link rel="icon" type="image/png" href="/favicon.png">
    {ADS_HEAD}
    <style>{CSS}    </style>
</head>
<body>
    <div class="container">
        <div class="top-bar">
            <a href="/blog.html" class="nav-back" data-lang="navBlog">{UI['en']['navBlog']}</a>
            {LANG_SELECT}
        </div>

        <article class="card">
            <span class="meta" id="artMeta">{en['meta']}</span>
            <h1 id="artTitle">{html.escape(en['title'])}</h1>
            <p class="lead" id="artLead">{en['lead']}</p>
            <div class="ad-slot">
                <ins class="adsbygoogle" style="display:block" data-ad-client="ca-pub-6665069359963275" data-ad-slot="1438091742" data-ad-format="auto" data-full-width-responsive="true"></ins>
                <script>(adsbygoogle = window.adsbygoogle || []).push({{}});</script>
            </div>
            <div id="artBody">
{en['body']}
            </div>
        </article>

        <section class="card related">
            <h2 data-lang="moreGuides">{UI['en']['moreGuides']}</h2>
            <ul>
{rel_items}
            </ul>
        </section>

        {footer_html()}
    </div>

    <script>
        const LANG_SET = {js_json(LANGS)};
        const T = {js_json(T)};
        const ART = {js_json(art)};
        function onLangChange(lang) {{
            const a = ART[lang] || ART.en;
            document.getElementById('artMeta').innerHTML = a.meta;
            document.getElementById('artTitle').textContent = a.title;
            document.getElementById('artLead').innerHTML = a.lead;
            document.getElementById('artBody').innerHTML = a.body;
            document.title = a.pageTitle;
        }}
{SWITCH_JS}    </script>
</body>
</html>
"""


def blog_index(arts):
    T = {lang: dict(UI[lang]) for lang in LANGS}
    cards = []
    for a in sorted(arts, key=lambda x: -x['order']):
        s = a['slug']
        for lang in LANGS:
            T[lang]['m_' + s] = a[lang]['meta']
            T[lang]['t_' + s] = html.escape(a[lang]['title'])
            T[lang]['d_' + s] = html.escape(a[lang]['desc'])
        cards.append(f"""        <a class="card post" href="/blog/{s}.html">
            <span class="meta" data-lang="m_{s}">{a['en']['meta']}</span>
            <h2 data-lang="t_{s}">{html.escape(a['en']['title'])}</h2>
            <p data-lang="d_{s}">{html.escape(a['en']['desc'])}</p>
            <span class="more" data-lang="readMore">{UI['en']['readMore']}</span>
        </a>""")
    cards_html = '\n'.join(cards)
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Blog & Guides - RBX Rewards</title>
    <meta name="description" content="{html.escape(UI['en']['blogSub'])}">
    <link rel="canonical" href="{SITE}/blog.html">
    <link rel="icon" type="image/png" href="/favicon.png">
    {ADS_HEAD}
    <style>{CSS}    </style>
</head>
<body>
    <div class="container">
        <div class="top-bar">
            <a href="/" class="nav-back" data-lang="navHome">{UI['en']['navHome']}</a>
            {LANG_SELECT}
        </div>

        <header class="card index-head">
            <h1 data-lang="blogTitle">{UI['en']['blogTitle']}</h1>
            <p data-lang="blogSub">{UI['en']['blogSub']}</p>
        </header>

{cards_html}

        {footer_html()}
    </div>

    <script>
        const LANG_SET = {js_json(LANGS)};
        const T = {js_json(T)};
        function onLangChange(lang) {{ document.title = (T[lang] || T.en).blogTitle; }}
{SWITCH_JS}    </script>
</body>
</html>
"""


def legal_page(spec):
    """spec: {'file','pageTitle':{lang}, 'blocks':[(type,key|[keys])], 'T':{lang:{key:html}}}"""
    en = spec['T']['en']
    parts = []
    for typ, key in spec['blocks']:
        if typ == 'h1':
            parts.append(f'            <h1 data-lang="{key}">{en[key]}</h1>')
        elif typ == 'updated':
            parts.append(f'            <p><strong data-lang="{key}">{en[key]}</strong></p>')
        elif typ == 'h2':
            parts.append(f'\n            <h2 data-lang="{key}">{en[key]}</h2>')
        elif typ == 'p':
            parts.append(f'            <p data-lang="{key}">{en[key]}</p>')
        elif typ == 'ul':
            lis = '\n'.join(f'                <li data-lang="{k}">{en[k]}</li>' for k in key)
            parts.append(f'            <ul>\n{lis}\n            </ul>')
    body = '\n'.join(parts)
    T = {lang: dict(UI[lang], **spec['T'][lang]) for lang in LANGS}
    titles = spec['pageTitle']
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{titles['en']} - RBX Rewards</title>
    <link rel="canonical" href="{SITE}/{spec['file']}">
    <link rel="icon" type="image/png" href="/favicon.png">
    <style>{CSS}
        .legal h1 {{ color: #00e676; }}
        .legal h2 {{ color: #fff; margin-top: 30px; margin-bottom: 10px; font-size: 1.25rem; border-left: 3px solid #00e676; padding-left: 10px; }}
        .legal p {{ margin-bottom: 15px; }}
        .legal ul {{ margin-bottom: 15px; padding-left: 20px; }}
        .legal li {{ margin-bottom: 8px; }}
    </style>
</head>
<body>
    <div class="container">
        <div class="top-bar">
            <a href="/" class="nav-back" data-lang="navHome">{UI['en']['navHome']}</a>
            {LANG_SELECT}
        </div>

        <div class="card legal">
{body}
        </div>

        {footer_html()}
    </div>

    <script>
        const LANG_SET = {js_json(LANGS)};
        const T = {js_json(T)};
        const PAGE_TITLES = {js_json(titles)};
        function onLangChange(lang) {{ document.title = (PAGE_TITLES[lang] || PAGE_TITLES.en) + ' - RBX Rewards'; }}
{SWITCH_JS}    </script>
</body>
</html>
"""


INFO_CSS = """
        .pub-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 12px; margin: 10px 0 20px 0; }
        .pub-stat { background: #0f1115; border: 1px solid #2a2e39; border-radius: 10px; padding: 14px; }
        .pub-stat span { display: block; font-size: 0.82rem; color: #8a90a0; }
        .pub-stat strong { display: block; font-size: 1.5rem; color: #00e676; }
        .pub-table-wrap { overflow-x: auto; border: 1px solid #2a2e39; border-radius: 10px; }
        .pub-table { width: 100%; min-width: 420px; border-collapse: collapse; }
        .pub-table th, .pub-table td { padding: 10px 14px; text-align: left; border-bottom: 1px solid #23272f; }
        .pub-table th { background: #1e2129; color: #00e676; }
        .pub-table td.rw { color: #00e676; font-weight: bold; }
        .pub-table td.rw.b { color: #ffb703; }
        .pub-more-wrap { text-align: center; margin: 15px 0 25px 0; }
        .pub-more { background: transparent; border: 1px solid #333947; color: #fff; padding: 10px 18px; border-radius: 8px; font-weight: bold; cursor: pointer; }
"""

LIVE_JS = """
        const UI2 = __UI__;
        let pubPage = 0, pubLang = 'en', pubRowsData = [];
        const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
        const LOC = { en: 'en-GB', pl: 'pl-PL', de: 'de-DE', ru: 'ru-RU' };
        const fmtDate = d => { try { return new Date(d).toLocaleDateString(LOC[pubLang] || 'en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }); } catch (e) { return ''; } };
        const usd = n => '$' + (Math.round((parseFloat(n) || 0) * 100) / 100).toFixed(2);
        function ui(k) { return (UI2[pubLang] || UI2.en)[k] || UI2.en[k]; }
        function renderUi() {
            document.querySelectorAll('[data-ui]').forEach(el => { el.textContent = ui(el.getAttribute('data-ui')); });
            renderRows();
        }
        let stats = null;
        function renderStats() {
            const box = document.getElementById('pubStats'); if (!box || !stats) return;
            box.innerHTML = [['paid', usd(stats.paidUsd)], ['count', stats.payoutsCount], ['month', usd(stats.monthUsd)], ['bundles', stats.bundlesDone]]
                .map(([k, v]) => '<div class="pub-stat"><span>' + esc(ui(k)) + '</span><strong>' + esc(v) + '</strong></div>').join('');
        }
        function renderRows() {
            renderStats();
            const tb = document.getElementById('pubRows'); if (!tb) return;
            if (!pubRowsData.length) { tb.innerHTML = '<tr><td colspan="3" style="text-align:center;color:#8a90a0;">' + esc(ui('empty')) + '</td></tr>'; return; }
            tb.innerHTML = pubRowsData.map(r => r.type === 'bundle'
                ? '<tr><td>' + esc(r.username) + '</td><td class="rw b">' + esc(ui('bundle')) + ': ' + esc(r.title) + '</td><td>' + esc(fmtDate(r.date)) + '</td></tr>'
                : '<tr><td>' + esc(r.username) + '</td><td class="rw">' + esc((Math.round(r.points * 100) / 100).toFixed(2)) + ' R$ (' + esc(usd(r.usd)) + ')</td><td>' + esc(fmtDate(r.date)) + '</td></tr>').join('');
        }
        async function loadPage() {
            const btn = document.getElementById('pubMore');
            try {
                const res = await fetch('/api/public-payouts?page=' + pubPage);
                const data = await res.json();
                pubRowsData = pubRowsData.concat(data.items || []);
                if (btn) btn.style.display = data.hasMore ? 'inline-block' : 'none';
                renderRows();
            } catch (e) { const tb = document.getElementById('pubRows'); if (tb) tb.innerHTML = '<tr><td colspan="3">' + esc(ui('error')) + '</td></tr>'; if (btn) btn.style.display = 'none'; }
        }
        document.addEventListener('DOMContentLoaded', async function () {
            const btn = document.getElementById('pubMore'); if (btn) btn.addEventListener('click', () => { pubPage++; loadPage(); });
            try { stats = await (await fetch('/api/public-stats')).json(); } catch (e) {}
            renderStats();
            loadPage();
        });
"""


def load_info():
    pages = []
    for path in sorted(glob.glob(os.path.join(BASE, 'content', 'i_*.py'))):
        spec = importlib.util.spec_from_file_location(os.path.basename(path)[:-3], path)
        m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
        pages.append(m.INFO)
    pages.sort(key=lambda a: a['order'])
    return pages


def ad_block():
    return """<div class="ad-slot">
                <ins class="adsbygoogle" style="display:block" data-ad-client="ca-pub-6665069359963275" data-ad-slot="1438091742" data-ad-format="auto" data-full-width-responsive="true"></ins>
                <script>(adsbygoogle = window.adsbygoogle || []).push({});</script>
            </div>"""


def info_page(p):
    en = p['en']
    T = {lang: dict(UI[lang]) for lang in LANGS}
    art = {lang: {'title': p[lang]['title'], 'lead': p[lang]['lead'], 'body': p[lang]['body'], 'pageTitle': p[lang]['title'] + ' - RBX Rewards'} for lang in LANGS}
    live_js = LIVE_JS.replace('__UI__', js_json(p['ui'])) if p.get('live') else ''
    on_lang = """
        function onLangChange(lang) {
            const a = ART[lang] || ART.en;
            document.getElementById('artTitle').textContent = a.title;
            document.getElementById('artLead').innerHTML = a.lead;
            const body = document.getElementById('artBody');
            const keep = body.querySelector('.pub-stats') ? true : false;
            if (keep) {
                const stats = document.getElementById('pubStats'), wrap = body.querySelector('.pub-table-wrap'), more = body.querySelector('.pub-more-wrap');
                body.innerHTML = a.body;
                body.querySelector('#pubStats').replaceWith(stats); body.querySelector('.pub-table-wrap').replaceWith(wrap); body.querySelector('.pub-more-wrap').replaceWith(more);
            } else body.innerHTML = a.body;
            document.title = a.pageTitle;
            if (typeof renderUi === 'function') { pubLang = lang; renderUi(); }
        }"""
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{html.escape(en['title'])} - RBX Rewards</title>
    <meta name="description" content="{html.escape(en['desc'])}">
    <link rel="canonical" href="{SITE}/{p['file']}">
    <meta property="og:title" content="{html.escape(en['title'])}">
    <meta property="og:description" content="{html.escape(en['desc'])}">
    <meta property="og:url" content="{SITE}/{p['file']}">
    <link rel="icon" type="image/png" href="/favicon.png">
    {ADS_HEAD}
    <style>{CSS}{INFO_CSS}    </style>
</head>
<body>
    <div class="container">
        <div class="top-bar">
            <a href="/" class="nav-back" data-lang="navHome">{UI['en']['navHome']}</a>
            {LANG_SELECT}
        </div>

        <article class="card">
            <h1 id="artTitle">{html.escape(en['title'])}</h1>
            <p class="lead" id="artLead">{en['lead']}</p>
            {ad_block()}
            <div id="artBody">
{en['body']}
            </div>
            {ad_block()}
        </article>

        {footer_html()}
    </div>

    <script>
        const LANG_SET = {js_json(LANGS)};
        const T = {js_json(T)};
        const ART = {js_json(art)};
{live_js}{on_lang}
{SWITCH_JS}    </script>
</body>
</html>
"""


def sitemap(arts, infos, today):
    urls = ['/', '/blog.html'] + ['/' + p['file'] for p in infos] + ['/blog/' + a['slug'] + '.html' for a in arts] + ['/terms.html', '/privacy.html']
    items = '\n'.join(f'  <url>\n    <loc>{SITE}{u}</loc>\n    <lastmod>{today}</lastmod>\n  </url>' for u in urls)
    return f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{items}\n</urlset>\n'


def main():
    os.makedirs(os.path.join(OUT, 'blog'), exist_ok=True)
    arts = load_articles()
    for a in arts:
        with open(os.path.join(OUT, 'blog', a['slug'] + '.html'), 'w', encoding='utf-8') as f:
            f.write(article_page(a, arts))
    with open(os.path.join(OUT, 'blog.html'), 'w', encoding='utf-8') as f:
        f.write(blog_index(arts))
    for name in ['legal_terms', 'legal_privacy']:
        p = os.path.join(BASE, 'content', name + '.py')
        if not os.path.exists(p):
            continue
        spec_ = importlib.util.spec_from_file_location(name, p)
        m = importlib.util.module_from_spec(spec_); spec_.loader.exec_module(m)
        with open(os.path.join(OUT, m.SPEC['file']), 'w', encoding='utf-8') as f:
            f.write(legal_page(m.SPEC))
    infos = load_info()
    for p in infos:
        with open(os.path.join(OUT, p['file']), 'w', encoding='utf-8') as f:
            f.write(info_page(p))
    import datetime
    with open(os.path.join(OUT, 'sitemap.xml'), 'w', encoding='utf-8') as f:
        f.write(sitemap(arts, infos, datetime.date.today().isoformat()))
    print('wygenerowano:', len(arts), 'artykułów,', len(infos), 'stron info')


if __name__ == '__main__':
    main()
