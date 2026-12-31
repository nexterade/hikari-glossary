/* Dashboard widgets: news ticker, card deck, did-you-know, quiz, recall, newly added, category bubbles, diagonal menu. */
(function (root) {
  'use strict';
  const { esc, mark } = Store;
  const $ = s => document.querySelector(s);
  const t = I18N.t;
  const TIPS = ['Tip: press Ctrl+K to search from anywhere.', 'Tip: your drafts stay in this browser until you push them.', 'Tip: open Library A–Z to browse one category at a time.'];
  let ctx, all = [], stamp = '';

  const rand = n => Math.floor(Math.random() * n);
  const shuffle = list => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // A shuffled queue that starts over when it runs out.
  function queue() { let q = []; return () => { if (!q.length) q = shuffle(all); const e = q.pop(); return e && (all.find(x => x.id === e.id) || all[0]); }; }
  const plain = e => e.short || e.meaning;
  const cat = e => ctx.label(e.tags[0] || e.type);
  const hue = s => [...String(s)].reduce((h, c) => (h * 31 + c.codePointAt(0)) % 360, 11);
  const restart = el => { el.classList.remove('swap'); void el.offsetWidth; el.classList.add('swap'); };

  /* ---------- news ticker ---------- */
  const tickerNext = queue();
  function ticker() {
    const box = $('#ticker');
    box.hidden = !ctx.prefs.ticker || !all.length;
    if (box.hidden) return;
    const items = Array.from({ length: FX.still() ? 1 : 7 }, tickerNext).map(e => `<button class="tk" data-open="${esc(e.id)}"><b>${esc(e.term)}</b><span>${esc(plain(e))}</span></button>`);
    items.splice(rand(items.length + 1), 0, `<span class="tk tip"><b>HIKARI</b><span>${esc(t(TIPS[rand(TIPS.length)]))}</span></span>`);
    const track = $('#tk-track');
    track.innerHTML = items.join('');
    track.style.animation = 'none'; void track.offsetWidth; track.style.animation = '';
    track.style.animationDuration = Math.max(20, track.scrollWidth / 70) + 's';
  }

  /* ---------- card deck ---------- */
  let deck = [], pos = 4;
  function deal() {
    deck = shuffle(all).slice(0, 10); pos = Math.min(4, deck.length - 1);
    $('#deck').innerHTML = deck.map((e, i) => `<button type="button" class="slide" data-i="${i}" style="--h:${hue(e.tags[0])}">
      <span class="num">${String(i + 1).padStart(2, '0')}</span><i aria-hidden="true">${esc([...e.term][0])}</i>
      <b>${esc(e.term)}</b><span class="d">${esc(plain(e))}</span><small>${esc(cat(e))}</small></button>`).join('');
    place();
  }
  function place() {
    const near = Math.round(pos);
    document.querySelectorAll('.slide').forEach((el, i) => {
      el.style.setProperty('--a', (i - pos).toFixed(3));
      el.style.setProperty('--abs', Math.abs(i - pos).toFixed(3));
      el.style.zIndex = 20 - Math.abs(i - near);
      el.classList.toggle('front', i === near);
      el.tabIndex = i === near ? 0 : -1;
    });
  }
  const move = v => { pos = Math.max(0, Math.min(deck.length - 1, v)); place(); };
  function deckEvents() {
    const box = $('#deck');
    let x0 = null, p0 = 0, dragged = false;
    box.addEventListener('pointerdown', e => { x0 = e.clientX; p0 = pos; dragged = false; });
    addEventListener('pointermove', e => {
      if (x0 === null) return;
      const dx = e.clientX - x0;
      if (Math.abs(dx) > 8) { dragged = true; box.classList.add('dragging'); move(p0 - dx / 110); }
    });
    const end = () => { if (x0 === null) return; x0 = null; box.classList.remove('dragging'); if (dragged) move(Math.round(pos)); };
    addEventListener('pointerup', end); addEventListener('pointercancel', end);
    // At either end the wheel is left alone, so the page keeps scrolling.
    let wheel = 0;
    box.addEventListener('wheel', e => {
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if ((d < 0 && pos <= 0) || (d > 0 && pos >= deck.length - 1)) return;
      e.preventDefault(); wheel += d;
      if (Math.abs(wheel) > 40) { move(Math.round(pos) + Math.sign(wheel)); wheel = 0; }
    }, { passive: false });
    box.addEventListener('click', e => {
      const el = e.target.closest('.slide');
      if (!el || dragged) return;
      const i = Number(el.dataset.i);
      if (i !== Math.round(pos)) move(i); else ctx.open(deck[i].id);
    });
    box.addEventListener('keydown', e => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault(); move(Math.round(pos) + (e.key === 'ArrowRight' ? 1 : -1)); $('.slide.front')?.focus();
    });
    $('#deck-prev').onclick = () => move(Math.round(pos) - 1);
    $('#deck-next').onclick = () => move(Math.round(pos) + 1);
    $('#deck-shuffle').onclick = deal;
  }

  /* ---------- did you know / recall ---------- */
  const dykNext = queue(), recallNext = queue();
  let dykNow, recallNow, past = [];
  const LEADS = ['Pernah menemukan istilah ini?', 'Apakah kamu tahu?', 'Sederhananya', 'Dalam praktiknya'];
  function dyk(e, back) {
    const box = $('#dyk');
    if (!e) { dykNow = null; box.hidden = true; return; }
    if (dykNow && !back && dykNow.id !== e.id) past = past.concat(dykNow).slice(-20);
    dykNow = e; box.hidden = false;
    $('#dyk-body').innerHTML = `<p class="lead-in">${LEADS[hue(e.id) % LEADS.length]}</p><button type="button" class="headline" data-open="${esc(e.id)}">${esc(e.term)}</button><p class="dim">${mark(plain(e), e.term)}</p><p class="kicker">${esc(cat(e))}</p>`;
    restart($('#dyk-body')); restart($('#dyk-bar'));
  }
  function recall(e) {
    recallNow = e;
    $('#recall-body').innerHTML = e ? `<h3>${esc(e.term.slice(0, 80))}</h3><p class="dim">${esc(t('Remember what it means?'))}</p><button class="ghost" data-open="${esc(e.id)}">${esc(t('Reveal'))}</button>` : '<h3>▸_</h3>';
    restart($('#recall-body'));
  }

  /* ---------- quiz card ---------- */
  const quizNext = queue();
  let answer;
  function quiz() {
    const box = $('#quizcard');
    box.hidden = all.length < 4;
    if (box.hidden) return;
    answer = quizNext();
    const same = shuffle(all.filter(e => e.id !== answer.id && e.tags[0] === answer.tags[0]));
    const picks = same.concat(shuffle(all.filter(e => e.id !== answer.id && !same.includes(e)))).slice(0, 3);
    const clue = plain(answer).split(answer.term).join('▸_');
    $('#quiz-body').innerHTML = `<p class="clue">${esc(clue)}</p><div class="options">${shuffle(picks.concat(answer)).map(e => `<button type="button" data-pick="${esc(e.id)}">${esc(e.term)}</button>`).join('')}</div><p id="verdict" role="status"></p>`;
    restart($('#quiz-body'));
  }
  function pick(button) {
    const right = button.dataset.pick === answer.id;
    for (const b of document.querySelectorAll('[data-pick]')) { b.disabled = true; if (b.dataset.pick === answer.id) b.classList.add('right'); }
    if (!right) button.classList.add('wrong');
    else { const r = button.getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height / 2); }
    $('#verdict').innerHTML = `${esc(right ? t('Correct!') : `${t('Not quite. It is')} ${answer.term}.`)} <button type="button" class="ghost" id="q-next">${esc(t('Next question'))}</button>`;
  }

  function fresh() {
    const rows = [...all].sort((a, b) => b.created - a.created).slice(0, 6);
    $('#fresh').innerHTML = rows.map((e, i) => `<li style="animation-delay:${i * 60}ms"><button type="button" data-open="${esc(e.id)}"><b>${esc(e.term)}</b><span>${esc(plain(e))}</span></button></li>`).join('');
  }

  /* ---------- category bubbles ---------- */
  function bubbles(cats, current) {
    const list = [['', t('All')], ...cats.map(c => [c, ctx.label(c)])];
    const strip = $('#bubbles');
    strip.innerHTML = list.map(([id, name], i) => `<button type="button" data-cat="${esc(id)}" aria-pressed="${id === current}" aria-label="${esc(name)}" title="${esc(name)}">${i ? String(i).padStart(2, '0') : '∗'}</button>`).join('');
    const on = strip.querySelector('[aria-pressed="true"]');
    $('#speech').textContent = (list.find(x => x[0] === current) || list[0])[1];
    restart($('#speech'));
    if (on) strip.scrollTo({ left: on.offsetLeft - strip.clientWidth / 2 + on.offsetWidth / 2, behavior: FX.still() ? 'auto' : 'smooth' });
  }
  function bubbleEvents() {
    const strip = $('#bubbles');
    let x0 = null, s0 = 0, dragged = false;
    strip.addEventListener('pointerdown', e => { dragged = false; if (e.pointerType === 'mouse') { x0 = e.clientX; s0 = strip.scrollLeft; } });
    addEventListener('pointermove', e => { if (x0 !== null && Math.abs(e.clientX - x0) > 6) { dragged = true; strip.scrollLeft = s0 - (e.clientX - x0); } });
    addEventListener('pointerup', () => { x0 = null; });
    strip.addEventListener('click', e => { const b = e.target.closest('[data-cat]'); if (b && !dragged) ctx.category(b.dataset.cat); });
  }

  /* ---------- diagonal menu ---------- */
  function menu() {
    const nav = $('#navmenu');
    let timer;
    const shut = () => { if (!nav.open) return; nav.classList.remove('on'); clearTimeout(timer); timer = setTimeout(() => nav.close(), FX.still() ? 0 : 420); };
    $('#burger').onclick = () => { clearTimeout(timer); nav.showModal(); void nav.offsetWidth; nav.classList.add('on'); };
    $('#navclose').onclick = shut;
    nav.addEventListener('cancel', e => { e.preventDefault(); shut(); });
    nav.addEventListener('click', e => { if (e.target.closest('[data-nav], [data-act]')) shut(); });
  }

  function refresh(entries, force) {
    all = entries;
    const next = entries.length + ':' + entries.reduce((m, e) => Math.max(m, e.updated), 0) + I18N.lang;
    if (next === stamp && !force) return;
    stamp = next; past = [];
    deal(); ticker(); fresh(); quiz();
    dyk(dykNext()); recall(recallNext());
  }

  function init(c) {
    ctx = c;
    deckEvents(); bubbleEvents(); menu();
    $('#tk-track').addEventListener('animationiteration', ticker);
    $('#dyk-next').onclick = () => dyk(dykNext());
    $('#dyk-prev').onclick = () => { const e = past.pop(); if (e) dyk(e, true); };
    $('#dyk-shuffle').onclick = () => { past = []; dyk(dykNext()); };
    $('#dyk-more').onclick = () => dykNow && ctx.category(dykNow.tags[0] || '', true);
    $('#quizcard').addEventListener('click', e => {
      const b = e.target.closest('[data-pick]');
      if (b) pick(b); else if (e.target.closest('#q-next, #q-skip')) quiz();
    });
    // Auto advance: waits while the card is hovered or focused, or a dialog is open.
    const idle = el => !document.hidden && ctx.prefs.auto && !document.querySelector('dialog[open]') && !el.matches(':hover, :focus-within');
    setInterval(() => { if (idle($('#dyk'))) dyk(dykNext()); }, 8000);
    setInterval(() => { if (idle($('#recall'))) recall(recallNext()); }, 11000);
    setInterval(() => { if (FX.still() && ctx.prefs.ticker && !document.hidden && !$('#ticker').matches(':hover, :focus-within')) ticker(); }, 9000);
  }

  root.UI = { init, refresh, bubbles };
})(this);
