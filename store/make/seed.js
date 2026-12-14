(() => {
    if (localStorage.getItem('seeded')) return;
    const s = (k, v) => localStorage.setItem(k, JSON.stringify(v));
    s('slime.howtoSeen', true); s('slime.coached', true); s('slime.best', 18420); s('slime.goo', 1460); s('slime.level', 10);
    s('slime.name', 'Rinny'); s('slime.nameAuto', false); s('slime.nameOffered', true); s('slime.saveOffered', true); s('slime.news', 99);
    s('slime.life', { points: 452000, games: 146, best: 18420, kings: 3, bestCombo: 7, dailies: 12, jarBest: { classic: 18420, starry: 11260, snow: 9870 }, jarTop: {}, jarGames: { classic: 30, starry: 8, snow: 8 }, bestStreak: 9 });
    localStorage.setItem('seeded', '1');
})();
