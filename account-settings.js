// =================== USTAWIENIA KONTA (zakładka "Ustawienia" na stronie) ===================
// - dane konta: nazwa konta, połączony Discord (zamaskowany: pierwsze 3 litery + ***)
// - wygląd strony: tryb ciemny (domyślny) / jasny - zapisany w bazie przy koncie (User.theme), więc zostaje po każdym deployu

const THEMES = ['dark', 'light'];
const maskDiscord = n => {
    const s = String(n || '');
    return s ? s.slice(0, 3) + '***' : '';
};

function registerSettingsRoutes(app, { User, findUserCI }) {
    // adres chroniony sesją (server.js podmienia nick na zalogowanego)
    app.get('/api/account-settings/:username', async (req, res) => {
        try {
            const user = await findUserCI(String(req.params.username || ''));
            if (!user) return res.status(404).json({ error: 'Brak użytkownika.' });
            res.json({
                username: user.username,
                discordLinked: !!user.discordLinkedId,
                discordMasked: maskDiscord(user.discordLinkedName),
                theme: THEMES.includes(user.theme) ? user.theme : 'dark'
            });
        } catch (e) { console.error('[ustawienia] odczyt:', e.message); res.status(500).json({ error: 'Błąd serwera.' }); }
    });

    app.post('/api/account-settings/theme', async (req, res) => {
        try {
            const theme = String(req.body.theme || '');
            if (!THEMES.includes(theme)) return res.status(400).json({ error: 'Nieprawidłowy motyw.' });
            const user = await findUserCI(String(req.body.username || ''));
            if (!user) return res.status(404).json({ error: 'Brak użytkownika.' });
            await User.updateOne({ _id: user._id }, { $set: { theme } });
            res.json({ success: true, theme });
        } catch (e) { console.error('[ustawienia] motyw:', e.message); res.status(500).json({ error: 'Błąd serwera.' }); }
    });
}

module.exports = { registerSettingsRoutes };
