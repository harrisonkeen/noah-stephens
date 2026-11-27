/* Shared behaviour for the three package pages (p1/p2/p3.html): scene picker, photo lightbox,
   balanced credit columns, dark-footer overscroll colour. Each page styles these itself. */
(() => {
  const root = document.documentElement;

  // ---------- Scenes: [data-scenes] holds one <video>, a .reel-start button and [role=tab] pickers ----------
  document.querySelectorAll('[data-scenes]').forEach(sec => {
    const player = sec.querySelector('video');
    const tabs = [...sec.querySelectorAll('[role="tab"]')];
    const start = () => { sec.classList.add('played'); player.controls = true; player.play().catch(() => {}); };
    sec.querySelector('.reel-start')?.addEventListener('click', start);
    player.addEventListener('playing', () => sec.classList.add('playing'));
    ['pause', 'ended', 'emptied'].forEach(e => player.addEventListener(e, () => sec.classList.remove('playing')));
    new IntersectionObserver(([e]) => { if (!e.isIntersecting && !player.paused) player.pause(); }).observe(player);
    tabs.forEach(tab => tab.addEventListener('click', () => {
      if (tab.getAttribute('aria-selected') === 'true') return start();
      tabs.forEach(t => t.setAttribute('aria-selected', t === tab));
      player.pause();
      player.poster = tab.getAttribute('poster');
      player.src = tab.getAttribute('src');
      sec.dispatchEvent(new CustomEvent('scenechange', { detail: tab }));
      start();
    }));
  });

  // ---------- Lightbox: every button inside [data-gallery]; the full-size file is the img's data-full, else its largest srcset entry ----------
  const largest = img => (img.getAttribute('srcset') || '').split(',').map(c => c.trim().split(/\s+/)).filter(c => c[0]).sort((a, b) => parseInt(b[1]) - parseInt(a[1]))[0]?.[0];
  const frames = [...document.querySelectorAll('[data-gallery] button')];
  if (frames.length) {
    const box = document.createElement('dialog');
    box.className = 'lightbox';
    box.setAttribute('aria-label', 'Photo viewer');
    box.innerHTML = '<img alt=""><button class="lb-prev" aria-label="Previous photo">&lsaquo;</button><button class="lb-next" aria-label="Next photo">&rsaquo;</button><button class="lb-close" aria-label="Close">&times;</button>';
    document.body.append(box);
    const big = box.querySelector('img');
    let at = 0;
    const show = n => { at = (n + frames.length) % frames.length; const img = frames[at].querySelector('img'); big.src = img.dataset.full || largest(img) || img.currentSrc || img.src; big.alt = img.alt; };
    frames.forEach((f, n) => f.addEventListener('click', () => { if (f.dataset.noLightbox != null) return; show(n); box.showModal(); document.body.classList.add('locked'); }));
    box.addEventListener('close', () => document.body.classList.remove('locked'));
    box.querySelector('.lb-prev').addEventListener('click', () => show(at - 1));
    box.querySelector('.lb-next').addEventListener('click', () => show(at + 1));
    box.querySelector('.lb-close').addEventListener('click', () => box.close());
    box.addEventListener('click', e => { if (e.target === box) box.close(); });
    box.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(at - 1); if (e.key === 'ArrowRight') show(at + 1); });
    let sx = null, sy = 0;
    box.addEventListener('touchstart', e => { if (e.touches.length === 1) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; } else sx = null; }, { passive: true });
    box.addEventListener('touchend', e => { if (sx === null) return; const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy; sx = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) show(at + (dx < 0 ? 1 : -1)); }, { passive: true });
  }

  // ---------- Credits: .credits[data-balance] → balanced columns that end on the same line ----------
  document.querySelectorAll('.credits[data-balance]').forEach(credits => {
    const rows = [...credits.children];
    const want = () => credits.parentElement.clientWidth > +(credits.dataset.balance || 620) ? 2 : 1;
    let last = 0;
    const layout = (force) => {
      const n = want();
      if (n === last && !force) return;
      last = n;
      credits.style.setProperty('--cols', n);
      const cols = Array.from({ length: n }, () => { const d = document.createElement('div'); d.className = 'credit-col'; return d; });
      cols[0].append(...rows);
      credits.replaceChildren(...cols);
      if (n === 1) return;
      const h = rows.map(r => r.offsetHeight);
      const sum = (a, b) => h.slice(a, b).reduce((x, y) => x + y, 0);
      let best = null;
      for (let a = 1; a < rows.length; a++) {
        const score = Math.max(sum(0, a), sum(a, rows.length)) + (rows[a].classList.contains('credit-keep') ? 0 : 40);
        if (!best || score <= best.score) best = { score, a };
      }
      cols[0].replaceChildren(...rows.slice(0, best.a));
      cols[1].replaceChildren(...rows.slice(best.a));
    };
    layout(true);
    addEventListener('resize', () => layout());
    document.fonts.ready.then(() => layout(true));
  });

  // ---------- Dark footer: past halfway, colour the page behind it so the overscroll strip matches ----------
  const atEnd = () => root.classList.toggle('at-end', scrollY > (root.scrollHeight - innerHeight) / 2);
  addEventListener('scroll', atEnd, { passive: true }); atEnd();
})();
