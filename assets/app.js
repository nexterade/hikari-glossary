(function () {
  'use strict';
  const { esc, merge, entry, LOGO } = Store;
  const $ = s => document.querySelector(s);
  const doc = document.documentElement;
  const VERSION = '0.2.0';

  // Project Pages share one origin, so keys are namespaced by site path.
  const NS = 'glossary:' + location.pathname.replace(/index\.html$/, '') + ':';
  const box = (type) => ({
    get(k, d) { try { const v = window[type].getItem(NS + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { window[type].setItem(NS + k, JSON.stringify(v)); return true; } catch { return false; } },
    del(k) { try { window[type].removeItem(NS + k); } catch {} },
  });
  const local = box('localStorage'), session = box('sessionStorage');

  const host = location.hostname.endsWith('.github.io') ? location.hostname.split('.')[0] : '';
  const first = location.pathname.split('/').filter(x => x && x !== 'index.html')[0] || '';
  const prefs = Object.assign({
    theme: matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark', accent: 'green',
    motion: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'off' : 'on',
    engine: 'free', from: 'auto', answer: 'id', remember: false, ai: {},
    gh: { owner: host, repo: first || (host ? host + '.github.io' : ''), branch: 'main', dir: '' },
  }, local.get('prefs', {}));
  const secrets = Object.assign({ keys: {}, token: '' }, local.get('secrets', {}), session.get('secrets', {}));
  let published = Store.empty();
  let drafts = Object.assign({ entries: [], deleted: {} }, local.get('drafts', {}));
  let data = Store.empty();
  let tag = '', busy = false, limit = 60;

  const savePrefs = () => local.set('prefs', prefs);
  function saveSecrets() {
    if (prefs.remember) { local.set('secrets', secrets); session.del('secrets'); }
    else { session.set('secrets', secrets); local.del('secrets'); }
  }
  function saveDrafts() {
    if (!local.set('drafts', drafts)) toast('Browser storage is blocked or full. Export a ZIP before closing.', true);
  }
  const pendingCount = () => drafts.entries.length + Object.keys(drafts.deleted).length;
  const find = id => data.entries.find(e => e.id === id);

  function put(e) {
    drafts.entries = drafts.entries.filter(x => x.id !== e.id).concat(e);
    delete drafts.deleted[e.id];
    saveDrafts(); render();
  }
  function remove(id) {
    const wasPublished = published.entries.some(e => e.id === id);
    const backup = find(id);
    drafts.entries = drafts.entries.filter(x => x.id !== id);
    if (wasPublished) drafts.deleted[id] = Date.now();
    saveDrafts(); render();
    toast(`Removed “${backup.term.slice(0, 40)}”.`, false, ['Undo', () => put(entry({ ...backup, updated: Date.now() + 1 }))]);
  }

  function toast(msg, error, action) {
    const t = document.createElement('div');
    t.className = 'toast' + (error ? ' err' : '');
    t.textContent = msg + ' ';
    if (action) {
      const b = document.createElement('button'); b.className = 'ghost'; b.textContent = action[0];
      b.onclick = () => { action[1](); t.remove(); }; t.append(b);
    }
    $('#toasts').append(t);
    setTimeout(() => t.remove(), action ? 9000 : error ? 7000 : 3500);
  }

  /* ---------- render ---------- */
  function applyLook() {
    Object.assign(doc.dataset, { theme: prefs.theme, accent: prefs.accent, motion: prefs.motion });
    $('meta[name="theme-color"]').content = prefs.theme === 'dark' ? '#141414' : '#F4F5EF';
    FX.colors(); FX.start();
  }
  const day = t => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
  const date = t => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

  function render() {
    data = merge(published, drafts);
    const n = pendingCount(), week = Date.now() - 7 * 864e5;
    FX.count($('#s-total'), data.entries.length);
    FX.count($('#s-draft'), n);
    FX.count($('#s-week'), data.entries.filter(e => e.created > week).length);
    FX.count($('#s-lang'), new Set(data.entries.map(e => e.lang.toLowerCase()).filter(Boolean)).size);
    $('#dock').hidden = !n; $('#d-count').textContent = n;
    heat(); daily(); chips(); cards();
  }
  function heat() {
    const per = {};
    for (const e of data.entries) per[day(e.created)] = (per[day(e.created)] || 0) + 1;
    const now = new Date(), start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay() - 19 * 7);
    $('#heat').innerHTML = Array.from({ length: 140 }, (_, i) => {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i), c = per[day(d)] || 0;
      return `<i class="${d > now ? 'future' : c > 4 ? 'l3' : c > 1 ? 'l2' : c ? 'l1' : ''}" style="animation-delay:${Math.floor(i / 7) * 25}ms" title="${esc(date(d))}: ${c}"></i>`;
    }).join('');
  }
  function daily() {
    const all = [...data.entries].sort((a, b) => a.id.localeCompare(b.id));
    const d = new Date(), pick = all[(d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate()) % (all.length || 1)];
    $('#daily').innerHTML = pick
      ? `<h2>Today’s recall</h2><h3>${esc(pick.term.slice(0, 80))}</h3><p>Remember what it means?</p><div class="row"><button class="ghost" data-open="${esc(pick.id)}">Reveal</button></div>`
      : '<h2>Today’s recall</h2><h3>▸_</h3><p>Save your first entry and HIKARI will quiz you with it.</p>';
  }
  function chips() {
    const count = {};
    for (const e of data.entries) for (const t of [e.type, ...e.tags]) count[t] = (count[t] || 0) + 1;
    if (tag && !count[tag]) tag = '';
    const all = Object.entries(count).sort((a, b) => b[1] - a[1]);
    const top = all.slice(0, 10);
    if (tag && !top.some(x => x[0] === tag)) top.push([tag, count[tag]]);
    $('#tagsel').innerHTML = '<option value="">All categories</option>' + [...all].sort((a, b) => a[0].localeCompare(b[0])).map(([t, c]) => `<option value="${esc(t)}" ${t === tag ? 'selected' : ''}>${esc(t)} (${c})</option>`).join('');
    $('#chips').innerHTML = data.entries.length ? [['', data.entries.length], ...top].map(([t, c]) => `<button data-tag="${esc(t)}" aria-pressed="${t === tag}">${esc(t || 'all')} ${c}</button>`).join('') : '';
  }
  const matches = (e, q) => !q || [e.term, e.meaning, e.explanation, e.note, ...e.tags, ...e.synonyms].join(' ').toLowerCase().includes(q.toLowerCase());
  function cards() {
    const q = $('#q').value.trim();
    const rows = data.entries.filter(e => (!tag || e.type === tag || e.tags.includes(tag)) && matches(e, q));
    if ($('#sort').value === 'az') rows.sort((a, b) => a.term.localeCompare(b.term));
    const dirty = new Set(drafts.entries.map(e => e.id));
    $('#more').hidden = rows.length <= limit;
    $('#more').textContent = `Show more (${rows.length - limit} left)`;
    $('#cards').innerHTML = rows.length ? rows.slice(0, limit).map((e, i) => `
      <button class="card tilt reveal" data-open="${esc(e.id)}" style="transition-delay:0s,0s,0s,${Math.min(i % 60, 12) * 40}ms,${Math.min(i % 60, 12) * 40}ms">
        ${dirty.has(e.id) ? '<span class="badge">draft</span>' : ''}
        <h3>${esc(e.term)}</h3><p>${esc(e.meaning)}</p>
        <footer><span>${esc([e.type, e.lang].filter(Boolean).join(' · '))}</span><span>${esc(date(e.created))}</span></footer>
      </button>`).join('')
      : `<div class="empty">${LOGO}<p>${data.entries.length ? 'Nothing matches that filter.' : 'Your index is empty. Ask about your first word above.'}</p></div>`;
    FX.reveal($('#cards'));
  }

  /* ---------- dialogs ---------- */
  function show(html) {
    $('#body').innerHTML = html;
    if (!$('#modal').open) $('#modal').showModal();
    $('#modal').scrollTop = 0;
  }
  const close = () => { $('#modal').close(); if (location.hash.startsWith('#/w/')) history.replaceState(null, '', location.pathname + location.search); };

  function detail(id) {
    const e = find(id);
    if (!e) return toast('That entry is not in the index.', true);
    history.replaceState(null, '', '#/w/' + encodeURIComponent(id));
    const ul = (title, items) => items.length ? `<h4>${title}</h4><ul>${items.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '';
    const isDraft = drafts.entries.some(x => x.id === id);
    show(`<p class="kicker">${esc([e.type, e.lang, isDraft ? 'draft' : 'published'].filter(Boolean).join(' · '))}</p>
      <h2>${esc(e.term)}</h2><p class="lead">${esc(e.meaning)}</p>
      ${e.explanation ? `<h4>Explanation</h4><p class="prose">${esc(e.explanation)}</p>` : ''}
      ${ul('Examples', e.examples)}${ul('Synonyms', e.synonyms)}
      ${e.note ? `<h4>My note</h4><p class="prose">${esc(e.note)}</p>` : ''}
      <p class="tags">${e.tags.map(t => `<span>#${esc(t)}</span>`).join('')}</p>
      <p class="meta">Source: ${e.sourceUrl ? `<a href="${esc(e.sourceUrl)}" target="_blank" rel="noopener">${esc(e.source)}</a>` : esc(e.source)} · ${esc(date(e.updated))}</p>
      <div class="row">
        <button class="ghost" data-do="speak">🔊 Listen</button><button class="ghost" data-do="copy">Copy</button><button class="ghost" data-do="link">Copy link</button>
        <button class="ghost" data-do="again">Ask again</button><span class="grow"></span>
        <button class="ghost danger" data-do="delete">Delete</button><button class="btn" data-do="edit">Edit</button>
      </div>`);
    $('#body').dataset.id = id;
  }

  const clip = text => (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => toast('Copied.'), () => toast('Copy was blocked by the browser.', true));

  function edit(e) {
    const f = (name, label, value, area) => `<label class="field">${label}${area ? `<textarea name="${name}" rows="${area}">${esc(value)}</textarea>` : `<input name="${name}" value="${esc(value)}">`}</label>`;
    const old = e.id && find(e.id);
    show(`<h2>${old ? 'Edit entry' : 'New entry'}</h2><form id="editor">
      <label class="field">Word or sentence<input name="term" value="${esc(e.term || '')}" ${old ? 'readonly' : 'required'} maxlength="600"></label>
      <label class="field">Meaning<textarea name="meaning" rows="3" required>${esc(e.meaning || '')}</textarea></label>
      ${f('explanation', 'Explanation', e.explanation || '', 4)}
      ${f('examples', 'Examples (one per line)', (e.examples || []).join('\n'), 3)}
      ${f('synonyms', 'Synonyms (comma separated)', (e.synonyms || []).join(', '))}
      ${f('tags', 'Tags (comma separated)', (e.tags || []).join(', '))}
      ${f('lang', 'Language', e.lang || '')}
      ${f('note', 'My note', e.note || '', 2)}
      <div class="row"><span class="grow"></span><button class="btn">Save draft</button></div></form>`);
    $('#editor').onsubmit = ev => {
      ev.preventDefault();
      const v = Object.fromEntries(new FormData(ev.target));
      if (!v.term.trim() || !v.meaning.trim()) return toast('Word and meaning are required.', true);
      if (!old && find(Store.slug(v.term))) return toast('That term is already in the index.', true);
      const next = entry({ ...old, ...v, created: old?.created, updated: Date.now(), source: old?.source || 'manual', sourceUrl: old?.sourceUrl });
      put(next); detail(next.id); toast('Saved as draft.');
    };
  }

  /* ---------- ask ---------- */
  const say = (msg, cls = '') => { const p = document.createElement('p'); p.textContent = msg; p.className = cls; $('#log').append(p); return p; };

  async function ask(term, context, replace) {
    if (busy) return;
    const old = find(Store.slug(term));
    if (old && !replace) { toast('Already in your index. Use “Ask again” to refresh it.'); return detail(old.id); }
    busy = true; $('#go').disabled = true;
    $('#log').innerHTML = '';
    say(`asking ${$('#engine').selectedOptions[0].text} about “${term.slice(0, 60)}”…`);
    const bar = document.createElement('div'); bar.className = 'loading'; $('#log').append(bar);
    try {
      const ai = prefs.ai[prefs.engine] || {};
      const res = await Engines.ask(prefs.engine, term, { answer: prefs.answer, from: prefs.from, context }, { ...ai, key: secrets.keys[prefs.engine] });
      const now = Date.now();
      // A refresh keeps the user's own note and tags.
      const next = entry({ ...res, term: old?.term || term, note: old?.note, tags: old?.tags.length ? old.tags : res.tags, created: old?.created, updated: now });
      put(next);
      say('answered and filed in the index as a draft.');
      $('#term').value = ''; $('#context').value = '';
      const r = $('#go').getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top);
      detail(next.id);
    } catch (err) {
      const why = err.name === 'TimeoutError' ? 'The request timed out.' : err instanceof TypeError ? 'Could not reach the service. Check your connection.' : err.message;
      say(why, 'err');
    } finally { bar.remove(); busy = false; $('#go').disabled = false; }
  }

  /* ---------- publish / export ---------- */
  function download(name, bytes, type) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([bytes], { type })); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function exportZip() {
    const files = Store.changes(data, drafts);
    download(`glossary-changes-${new Date().toISOString().slice(0, 10)}.zip`, Store.zip(files), 'application/zip');
    const gone = Object.keys(files).filter(p => files[p] === null);
    show(`<h2>ZIP exported</h2><p>Unzip it into your site folder and push with your own tools.</p>
      ${gone.length ? `<p class="note">Also delete these files yourself:<br>${gone.map(esc).join('<br>')}</p>` : ''}
      <p class="note">Your drafts stay here until the published site contains them.</p>`);
  }

  function confirmPush() {
    const g = prefs.gh;
    if (!g.owner || !g.repo || !g.branch || !secrets.token) return push();
    const dir = g.dir.replace(/^\/+|\/+$/g, '');
    const files = Object.keys(Store.changes(data, drafts)).map(p => (dir ? dir + '/' : '') + p);
    show(`<h2>Push content?</h2><p>To <b>${esc(g.owner)}/${esc(g.repo)}</b>, branch <b>${esc(g.branch)}</b>. Only glossary content is written; the app files are not touched.</p>
      <ul>${files.slice(0, 12).map(f => `<li>${esc(f)}</li>`).join('')}</ul>${files.length > 12 ? `<p class="meta">and ${files.length - 12} more</p>` : ''}
      <div class="row"><button class="ghost" data-act="close">Cancel</button><span class="grow"></span><button class="btn" data-act="send">Push now</button></div>`);
  }

  async function push() {
    close();
    const cfg = { ...prefs.gh, token: secrets.token };
    if (!cfg.owner || !cfg.repo || !cfg.branch || !cfg.token) { settings(); return toast('Fill in the GitHub fields to push, or use Export ZIP.', true); }
    if (busy) return;
    busy = true;
    const sent = JSON.parse(JSON.stringify(drafts));
    toast(`Pushing to ${cfg.owner}/${cfg.repo}…`);
    try {
      const res = await Store.publish(cfg, sent, published);
      published = res.data; local.set('pushed', published);
      // Keep anything edited while the push was running.
      drafts.entries = drafts.entries.filter(e => !sent.entries.some(s => s.id === e.id && s.updated === e.updated));
      for (const [id, t] of Object.entries(sent.deleted)) if (drafts.deleted[id] === t) delete drafts.deleted[id];
      saveDrafts(); render();
      FX.burst(innerWidth / 2, innerHeight / 2);
      show(`<h2>Pushed ✓</h2><p>One commit is on <b>${esc(cfg.branch)}</b>. GitHub Pages usually needs a minute or so to rebuild.</p>
        <p class="row"><a class="btn" href="${esc(res.url)}" target="_blank" rel="noopener">View commit</a></p>`);
    } catch (err) {
      const hint = err.status === 401 ? ' The token is wrong or expired.' : err.status === 403 || err.status === 404 ? ' Check owner, repo, branch, and that the token has “Contents: Read and write” on this repo.' : '';
      toast(err.message + hint + ' Your drafts are safe.', true);
    } finally { busy = false; }
  }

  function pending() {
    show(`<h2>Waiting to push</h2>
      ${drafts.entries.map(e => `<button class="found" data-open="${esc(e.id)}">＋ ${esc(e.term)}</button>`).join('')}
      ${Object.keys(drafts.deleted).map(id => `<button class="found" data-restore="${esc(id)}">－ ${esc(id)} (delete; tap to keep it)</button>`).join('')}
      <div class="row"><button class="btn" data-act="push">Push to GitHub</button><button class="ghost" data-act="export">Export ZIP</button></div>`);
  }

  /* ---------- settings ---------- */
  function settings() {
    const aiName = prefs.engine === 'free' ? 'gemini' : prefs.engine;
    const g = prefs.gh, ai = prefs.ai[aiName] || {};
    const field = (id, label, value, type = 'text', hint = '') => `<label class="field">${label}<input id="${id}" type="${type}" value="${esc(value)}" placeholder="${esc(hint)}" autocomplete="off" spellcheck="false"></label>`;
    show(`<h2>Settings</h2>
      <h4>Look</h4>
      <div class="swatches" role="group" aria-label="Accent color">${[['green', '#2BEE34'], ['lime', '#c5ee34'], ['cyan', '#4fd8e8'], ['sakura', '#ff8fc7'], ['amber', '#ffc247'], ['violet', '#b49bff']].map(([n, c]) => `<button type="button" data-accent-pick="${n}" style="background:${c}" aria-label="${n}" title="${n}" aria-pressed="${prefs.accent === n}"></button>`).join('')}</div>
      <label class="check"><input type="checkbox" id="c-motion" ${prefs.motion === 'on' ? 'checked' : ''}> Animations</label>
      <h4>AI engine (optional)</h4>
      <label class="field">Provider<select id="c-ai">${Object.entries(Engines.AI).map(([k, v]) => `<option value="${k}" ${k === aiName ? 'selected' : ''}>${v.label}</option>`).join('')}</select></label>
      ${field('c-key', 'API key', secrets.keys[aiName] || '', 'password')}
      ${field('c-model', 'Model', ai.model || '', 'text', Engines.AI[aiName].model || 'pick one with Load models')}
      <datalist id="models"></datalist>
      ${aiName === 'openai' ? field('c-base', 'Base URL', ai.base || '', 'url', 'https://api.openai.com/v1') : ''}
      <div class="row"><button type="button" class="ghost" data-do="models">Load models</button></div>
      <h4>GitHub (only needed for the Push button)</h4>
      ${field('c-owner', 'Owner', g.owner)}${field('c-repo', 'Repository', g.repo)}${field('c-branch', 'Branch', g.branch)}
      ${field('c-dir', 'Site folder inside the repo', g.dir, 'text', 'empty = repo root, or docs')}
      ${field('c-token', 'Fine-grained token (this repo only, Contents: Read and write)', secrets.token, 'password')}
      <label class="check"><input type="checkbox" id="c-remember" ${prefs.remember ? 'checked' : ''}> Remember keys on this device</label>
      <p class="note">Keys stay in this browser and are never written into the site. Without “Remember” they vanish when the tab closes. All pages on the same <b>github.io</b> address share this storage, so only remember keys if you trust every page you host there.</p>
      <p class="note">What leaves your device: the term (and context) goes to the engine you pick: Wikimedia and MyMemory for free dictionaries, or your AI provider. Free AI tiers may use it to improve their products.</p>
      <h4>Backup</h4>
      <div class="row"><button type="button" class="ghost" data-do="backup">Download JSON</button><label class="ghost">Import JSON<input type="file" id="c-import" accept=".json,application/json" hidden></label><button type="button" class="ghost danger" data-do="forget">Forget keys</button><span class="grow"></span><button type="button" class="btn" data-act="close">Done</button></div>`);
    $('#c-model').setAttribute('list', 'models');
    $('#body').oninput = null;
    $('#c-ai').onchange = e => { prefs.engine = e.target.value; $('#engine').value = prefs.engine; savePrefs(); settings(); };
    const bind = (id, fn) => { const el = $('#' + id); if (el) el.oninput = () => fn(el.value.trim()); };
    const setAi = (k, v) => { prefs.ai[aiName] = { ...prefs.ai[aiName], [k]: v }; savePrefs(); };
    bind('c-key', v => { secrets.keys[aiName] = v; if (v && prefs.engine === 'free') { prefs.engine = aiName; $('#engine').value = aiName; savePrefs(); } saveSecrets(); });
    bind('c-model', v => setAi('model', v));
    bind('c-base', v => setAi('base', v));
    for (const k of ['owner', 'repo', 'branch', 'dir']) bind('c-' + k, v => { prefs.gh[k] = v; savePrefs(); });
    bind('c-token', v => { secrets.token = v; saveSecrets(); });
    $('#c-remember').onchange = e => { prefs.remember = e.target.checked; savePrefs(); saveSecrets(); };
    $('#c-motion').onchange = e => { prefs.motion = e.target.checked ? 'on' : 'off'; savePrefs(); applyLook(); };
    $('#c-import').onchange = async e => {
      try {
        const file = JSON.parse(await e.target.files[0].text());
        if (!Array.isArray(file.entries)) throw new Error();
        const incoming = merge({ entries: file.entries }).entries.filter(x => x.meaning && !(find(x.id)?.updated >= x.updated));
        const ids = new Set(incoming.map(x => x.id));
        drafts.entries = drafts.entries.filter(x => !ids.has(x.id)).concat(incoming);
        for (const id of ids) delete drafts.deleted[id];
        saveDrafts(); render();
        toast(`Imported ${incoming.length} entries as drafts.`);
      } catch { toast('That file is not a glossary JSON.', true); }
      e.target.value = '';
    };
  }

  /* ---------- quiz & palette ---------- */
  function quiz() {
    if (!data.entries.length) return toast('Save a few entries first.', true);
    const deck = [...data.entries].sort(() => Math.random() - .5).slice(0, 10);
    let i = 0, known = 0;
    (function next() {
      if (i >= deck.length) return show(`<h2>${known} / ${deck.length}</h2><p>remembered this round.</p><div class="row"><button class="btn" data-act="quiz">Again</button></div>`);
      const e = deck[i];
      show(`<p class="kicker">card ${i + 1} of ${deck.length}</p><div class="flip"><button type="button" aria-label="Flip card"><span>${esc(e.term)}</span><span>${esc(e.meaning)}</span></button></div>
        <div class="row"><button class="ghost" id="q-no">Not yet</button><span class="grow"></span><button class="btn" id="q-yes">I knew it</button></div>`);
      const card = $('.flip button'); card.onclick = () => card.classList.toggle('on');
      $('#q-no').onclick = () => { i++; next(); };
      $('#q-yes').onclick = () => { i++; known++; next(); };
    })();
  }

  function palette() {
    show('<h2>Search</h2><label class="field">Type a term<input id="p-q" autocomplete="off"></label><div id="p-list" role="listbox"></div>');
    const input = $('#p-q'), out = $('#p-list');
    let sel = 0;
    const draw = () => {
      const q = input.value.trim();
      const rows = data.entries.filter(e => matches(e, q)).slice(0, 8);
      out.innerHTML = rows.map(e => `<button class="found" role="option" data-open="${esc(e.id)}">${esc(e.term)}</button>`).join('')
        + (q && !find(Store.slug(q)) ? `<button class="found" role="option" data-ask="${esc(q)}">▸ Ask HIKARI: ${esc(q)}</button>` : '');
      sel = Math.min(sel, out.children.length - 1); if (sel < 0) sel = 0;
      out.children[sel]?.setAttribute('aria-selected', 'true');
    };
    input.oninput = () => { sel = 0; draw(); };
    input.onkeydown = e => {
      const n = out.children.length;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : n - 1)) % (n || 1); draw(); }
      if (e.key === 'Enter') { e.preventDefault(); out.children[sel]?.click(); }
    };
    draw(); input.focus();
  }

  /* ---------- events ---------- */
  const actions = {
    palette, quiz, settings, close, push: confirmPush, send: push, pending, export: exportZip,
    manual: () => edit({ term: $('#term').value.trim() }),
    theme: () => { prefs.theme = prefs.theme === 'dark' ? 'light' : 'dark'; savePrefs(); applyLook(); },
  };
  document.addEventListener('click', ev => {
    const t = ev.target.closest('button, [data-open]');
    if (!t) { if (ev.target === $('#modal')) close(); return; }
    const d = t.dataset;
    if (d.act) return actions[d.act]();
    if (d.open) return detail(d.open);
    if (d.tag !== undefined) { tag = d.tag; limit = 60; chips(); return cards(); }
    if (d.ask) { close(); $('#term').value = d.ask; return $('#ask').requestSubmit(); }
    if (d.restore) { delete drafts.deleted[d.restore]; saveDrafts(); render(); return pending(); }
    if (d.accentPick) { prefs.accent = d.accentPick; savePrefs(); applyLook(); return settings(); }
    if (!d.do) return;
    const e = find($('#body').dataset.id);
    if (d.do === 'edit') edit(e);
    if (d.do === 'delete') { close(); remove(e.id); }
    if (d.do === 'copy') clip(`${e.term}: ${e.meaning}`);
    if (d.do === 'link') clip(location.href.split('#')[0] + '#/w/' + encodeURIComponent(e.id));
    if (d.do === 'again') { close(); ask(e.term, '', true); scrollTo(0, 0); }
    if (d.do === 'speak') {
      if (!window.speechSynthesis) return toast('This browser cannot read aloud.', true);
      const codes = { indonesian: 'id-ID', id: 'id-ID', english: 'en-US', en: 'en-US', japanese: 'ja-JP', ja: 'ja-JP', korean: 'ko-KR', ko: 'ko-KR', arabic: 'ar-SA', ar: 'ar-SA' };
      const u = new SpeechSynthesisUtterance(e.term); u.lang = codes[e.lang.toLowerCase()] || '';
      speechSynthesis.cancel(); speechSynthesis.speak(u);
    }
    if (d.do === 'backup') download('glossary-backup.json', Store.json(data), 'application/json');
    if (d.do === 'forget') { secrets.keys = {}; secrets.token = ''; local.del('secrets'); session.del('secrets'); settings(); toast('Keys removed from this browser.'); }
    if (d.do === 'models') {
      const name = $('#c-ai').value;
      Engines.AI[name].models({ ...prefs.ai[name], key: secrets.keys[name] })
        .then(list => { $('#models').innerHTML = list.map(m => `<option value="${esc(m)}">`).join(''); toast(`${list.length} models loaded. Click the Model field.`); })
        .catch(err => toast('Could not load models: ' + err.message, true));
    }
  });
  addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); palette(); }
  });
  $('#modal').addEventListener('cancel', e => { e.preventDefault(); close(); });
  $('#ask').onsubmit = e => { e.preventDefault(); const t = $('#term').value.trim(); if (t) ask(t, $('#context').value.trim()); };
  $('#term').onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('#ask').requestSubmit(); } };
  const refilter = () => { limit = 60; cards(); };
  $('#q').oninput = refilter; $('#sort').onchange = refilter;
  $('#tagsel').onchange = e => { tag = e.target.value; limit = 60; chips(); cards(); };
  $('#more').onclick = () => { limit += 60; cards(); };
  for (const id of ['engine', 'from', 'answer']) {
    $('#' + id).value = prefs[id];
    $('#' + id).onchange = e => { prefs[id] = e.target.value; savePrefs(); };
  }
  addEventListener('hashchange', () => route());
  function route() {
    if (!location.hash.startsWith('#/w/')) return;
    let id; try { id = decodeURIComponent(location.hash.slice(4)); } catch { return; }
    detail(id);
  }

  function typing() {
    const words = ['mean?', 'gabut?', 'serendipity?', '木漏れ日?', 'mager?', 'break a leg?'];
    let w = 0, n = words[0].length, dir = -1, hold = 20;
    setInterval(() => {
      if (FX.still() || document.hidden) return;
      if (hold-- > 0) return;
      n += dir;
      $('#typed').textContent = words[w].slice(0, n) || '\u00a0';
      if (n <= 0) { dir = 1; w = (w + 1) % words.length; }
      else if (n >= words[w].length && dir === 1) { dir = -1; hold = 22; }
    }, 80);
  }

  (async function init() {
    $('#ver').textContent = 'v' + VERSION;
    applyLook(); typing(); FX.reveal(document);
    const cached = local.get('pushed', null);
    try {
      const r = await fetch('data/glossary.json', { cache: 'no-store' });
      if (!r.ok) throw new Error();
      published = merge(await r.json(), cached);
    } catch {
      published = merge(cached);
      toast(location.protocol === 'file:' ? 'Opened as a file: publish to GitHub Pages or use a local web server.' : 'Could not load data/glossary.json.', true);
    }
    // Drop drafts that the live site already contains (e.g. after pushing an exported ZIP).
    drafts.entries = drafts.entries.filter(d => !published.entries.some(p => p.id === d.id && p.updated >= d.updated));
    for (const id of Object.keys(drafts.deleted)) if (published.deleted[id] >= drafts.deleted[id]) delete drafts.deleted[id];
    saveDrafts(); render(); route();
    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  })();
})();
