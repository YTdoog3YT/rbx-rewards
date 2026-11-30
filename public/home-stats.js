// =================== LICZNIKI NA STRONIE GŁÓWNEJ (dla niezalogowanych) ===================
// Prawdziwe dane z /api/public-stats: ile wypłacono, ile wypłat, ilu graczy, ile pakietów.
(function () {
    async function load() {
        const box = document.getElementById('homeStats'); if (!box) return;
        try {
            const d = await (await fetch('/api/public-stats')).json();
            if (!d || d.error) throw new Error();
            const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
            set('hsPaid', '$' + (Math.round((d.paidUsd || 0) * 100) / 100).toFixed(2));
            set('hsCount', String(d.payoutsCount || 0));
            set('hsPlayers', String(d.players || 0));
            set('hsBundles', String(d.bundlesDone || 0));
        } catch (e) { box.style.display = 'none'; }
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', load); else load();
})();
