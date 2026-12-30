// Projects page: the cards open each project in a pop-up panel.
// Without JavaScript the full projects simply show below the cards.
(function () {
  const details = document.getElementById('details');
  const cards = [...document.querySelectorAll('.pgrid a.card')];
  if (!details || !cards.length || !window.HTMLDialogElement) {
    document.documentElement.classList.remove('js'); return;
  }
  const ids = cards.map(c => c.getAttribute('href').slice(1));
  const items = ids.map(id => document.getElementById(id));

  const box = document.createElement('dialog');
  box.className = 'pbox';
  box.setAttribute('aria-label', 'Project details');
  box.innerHTML = '<div class="pbar"><span class="pcount"></span><span class="pbtns">' +
    '<button type="button" class="pprev" aria-label="Previous project">&larr;<span> Previous</span></button>' +
    '<button type="button" class="pnext" aria-label="Next project"><span>Next </span>&rarr;</button>' +
    '<button type="button" class="pclose" aria-label="Close">&times;</button></span></div><div class="pbody" tabindex="-1"></div>';
  document.body.appendChild(box);
  const body = box.querySelector('.pbody');
  body.appendChild(details);
  let now = -1;

  // projects with more than one photo: one photo at a time, with arrows (or swipe)
  const smooth = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  details.querySelectorAll('.gallery').forEach(g => {
    const n = g.children.length; if (n < 2) return;
    const wrap = document.createElement('div'); wrap.className = 'gwrap';
    g.before(wrap); wrap.appendChild(g);
    wrap.insertAdjacentHTML('beforeend', '<button type="button" class="gprev" aria-label="Previous photo">&larr;</button>' +
      '<button type="button" class="gnext" aria-label="Next photo">&rarr;</button><span class="gnum" aria-live="polite">1 / ' + n + '</span>');
    const at = () => Math.round(g.scrollLeft / (g.clientWidth || 1));
    const to = i => g.scrollTo({ left: ((i + n) % n) * g.clientWidth, behavior: smooth });
    wrap.querySelector('.gprev').addEventListener('click', () => to(at() - 1));
    wrap.querySelector('.gnext').addEventListener('click', () => to(at() + 1));
    g.addEventListener('scroll', () => { wrap.querySelector('.gnum').textContent = (at() + 1) + ' / ' + n; }, { passive: true });
    wrap.addEventListener('keydown', e => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault(); e.stopPropagation(); to(at() + (e.key === 'ArrowLeft' ? -1 : 1));
    });
  });

  const show = i => {
    now = i;
    items.forEach((el, k) => { el.hidden = k !== i; });
    box.querySelector('.pcount').textContent = 'Project ' + (i + 1) + ' of ' + items.length;
    if (!box.open) { box.showModal(); document.documentElement.classList.add('pbox-open'); }
    body.scrollTop = 0;
    items[i].querySelectorAll('.gallery').forEach(g => { g.scrollLeft = 0; });
    body.focus({ preventScroll: true });
  };
  const sync = () => {
    const i = ids.indexOf(location.hash.slice(1));
    if (i >= 0) show(i); else if (box.open) box.close();
  };
  const go = i => {
    const n = (i + items.length) % items.length;
    history.replaceState(null, '', '#' + ids[n]); show(n);
  };

  cards.forEach((c, i) => c.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault(); history.pushState(null, '', '#' + ids[i]); show(i);
  }));
  box.querySelector('.pprev').addEventListener('click', () => go(now - 1));
  box.querySelector('.pnext').addEventListener('click', () => go(now + 1));
  box.querySelector('.pclose').addEventListener('click', () => box.close());
  box.addEventListener('click', e => { if (e.target === box) box.close(); });
  box.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') go(now - 1);
    if (e.key === 'ArrowRight') go(now + 1);
  });
  box.addEventListener('close', () => {
    if (box.open) return; // reopened before this event arrived
    document.documentElement.classList.remove('pbox-open');
    if (ids.includes(location.hash.slice(1))) history.replaceState(null, '', location.pathname + location.search);
    if (cards[now]) cards[now].focus({ preventScroll: true });
  });
  addEventListener('popstate', sync);
  addEventListener('hashchange', sync);
  sync();
})();
