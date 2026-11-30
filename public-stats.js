// =================== PUBLICZNE STATYSTYKI I DOWODY WYPŁAT ===================
// Dane dla strony /payouts.html i liczników na stronie głównej. Bez Revtagów i danych osobowych:
// tylko nick, nagroda i data. Wyniki trzymane w pamięci przez 5 minut, żeby nie obciążać bazy.
const CACHE_MS = 5 * 60 * 1000;
const PAGE_SIZE = 20;
const MAX_PAGES = 25; // max 500 pozycji wstecz

function registerPublicStats(app, { User, Payout, Bundle, getPolandMidnight }) {
    let statsCache = { at: 0, data: null };
    const pageCache = new Map();

    app.get('/api/public-stats', async (req, res) => {
        try {
            if (statsCache.data && Date.now() - statsCache.at < CACHE_MS) return res.json(statsCache.data);
            const midnight = getPolandMidnight();
            const monthStart = new Date(midnight); monthStart.setDate(1); // 1. dzień miesiąca (w przybliżeniu północ PL)
            const [all, month, players, bundles] = await Promise.all([
                Payout.aggregate([{ $match: { status: 'Completed' } }, { $group: { _id: null, usd: { $sum: '$usdAmount' }, n: { $sum: 1 } } }]),
                Payout.aggregate([{ $match: { status: 'Completed', $or: [{ resolvedAt: { $gte: monthStart } }, { resolvedAt: null, createdAt: { $gte: monthStart } }] } }, { $group: { _id: null, usd: { $sum: '$usdAmount' } } }]),
                User.estimatedDocumentCount(),
                Bundle ? Bundle.countDocuments({ status: 'done' }) : 0
            ]);
            const data = {
                paidUsd: Math.round(((all[0] && all[0].usd) || 0) * 100) / 100,
                payoutsCount: (all[0] && all[0].n) || 0,
                monthUsd: Math.round(((month[0] && month[0].usd) || 0) * 100) / 100,
                players, bundlesDone: bundles
            };
            statsCache = { at: Date.now(), data };
            res.json(data);
        } catch (e) { console.error('[publiczne] statystyki:', e.message); res.status(500).json({ error: 'Błąd' }); }
    });

    app.get('/api/public-payouts', async (req, res) => {
        try {
            const page = Math.min(Math.max(parseInt(req.query.page, 10) || 0, 0), MAX_PAGES - 1);
            const hit = pageCache.get(page);
            if (hit && Date.now() - hit.at < CACHE_MS) return res.json(hit.data);
            const need = (page + 1) * PAGE_SIZE + 1;
            const [payouts, bundles] = await Promise.all([
                Payout.find({ status: 'Completed' }).select('username pointsWithdrawn usdAmount createdAt resolvedAt').sort({ createdAt: -1 }).limit(need).lean(),
                Bundle ? Bundle.find({ status: 'done' }).select('username title doneAt').sort({ doneAt: -1 }).limit(need).lean() : []
            ]);
            const merged = [
                ...payouts.map(p => ({ type: 'payout', username: p.username, points: p.pointsWithdrawn || 0, usd: p.usdAmount || 0, date: p.resolvedAt || p.createdAt })),
                ...bundles.map(b => ({ type: 'bundle', username: b.username, title: b.title || '', date: b.doneAt }))
            ].sort((a, b) => new Date(b.date) - new Date(a.date));
            const items = merged.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
            const data = { items, hasMore: merged.length > (page + 1) * PAGE_SIZE && page < MAX_PAGES - 1 };
            pageCache.set(page, { at: Date.now(), data });
            res.json(data);
        } catch (e) { console.error('[publiczne] wypłaty:', e.message); res.status(500).json({ items: [], hasMore: false }); }
    });
}

module.exports = { registerPublicStats };
