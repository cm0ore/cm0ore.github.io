/* Shared page bits: mobile nav, countdown, confetti, and booting the home-page simulation. */
(function (root) {
  'use strict';
  const cfg = root.WEDDING || {};

  // mobile menu
  const burger = document.querySelector('.nav-burger');
  if (burger) {
    burger.addEventListener('click', () => {
      const open = document.body.classList.toggle('nav-open');
      burger.setAttribute('aria-expanded', open);
    });
  }

  // countdown
  const cd = document.querySelector('[data-countdown]');
  if (cd && cfg.DATE) {
    const target = new Date(cfg.DATE).getTime();
    const tick = () => {
      const ms = target - Date.now();
      if (ms <= 0) { cd.textContent = 'Today is the day!'; return; }
      const d = Math.floor(ms / 864e5), h = Math.floor((ms / 36e5) % 24), m = Math.floor((ms / 6e4) % 60);
      cd.innerHTML = `<span><b>${d}</b>days</span><span><b>${h}</b>hours</span><span><b>${m}</b>minutes</span>`;
    };
    tick();
    setInterval(tick, 30000);
  }

  // confetti burst from a point (or the top of the screen)
  root.confetti = function (x, y, n = 90) {
    const cols = ['#f4a6b8', '#f7d26a', '#9fd3c7', '#c9a6f0', '#8c3b2a', '#2f5d46'];
    const box = document.createElement('div');
    box.className = 'confetti';
    document.body.appendChild(box);
    for (let i = 0; i < n; i++) {
      const p = document.createElement('i');
      const a = Math.random() * Math.PI * 2, v = 120 + Math.random() * 260;
      p.style.left = (x == null ? Math.random() * innerWidth : x) + 'px';
      p.style.top = (y == null ? -10 : y) + 'px';
      p.style.background = cols[i % cols.length];
      p.style.setProperty('--dx', Math.cos(a) * v + 'px');
      p.style.setProperty('--dy', (y == null ? innerHeight * (0.6 + Math.random() * 0.5) : Math.sin(a) * v + 260) + 'px');
      p.style.setProperty('--r', (Math.random() * 720 - 360) + 'deg');
      p.style.animationDelay = Math.random() * 0.25 + 's';
      box.appendChild(p);
    }
    setTimeout(() => box.remove(), 2600);
  };
  document.querySelectorAll('[data-confetti]').forEach((el) => el.addEventListener('click', (e) => root.confetti(e.clientX, e.clientY, 50)));

  // home page simulation
  const mount = document.getElementById('sim');
  if (mount && root.ClubhouseSim) {
    const sim = new root.ClubhouseSim(mount, { start: 1 });
    const hosts = cfg.HOSTS || [];
    const mine = new Set(root.WeddingAPI ? root.WeddingAPI.mine() : []);
    const demo = (cfg.DEMO_GUESTS || []).map((g, i) => Object.assign({ id: 'demo-' + i }, g));
    sim.setGuests(hosts.concat(demo));
    sim.setCount(0);
    if (root.WeddingAPI) {
      root.WeddingAPI.guests().then((list) => {
        list = list.filter((g) => g && g.look);
        if (!list.length) return;
        sim.setGuests(hosts.concat(list.map((g) => Object.assign({}, g, { mine: mine.has(String(g.id)) }))));
        sim.setCount(list.length);
      }).catch((e) => console.warn('Could not load guests:', e));
    }
    root.sim = sim;
  }
})(window);
