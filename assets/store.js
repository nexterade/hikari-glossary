/* Data model, merge, static pages, ZIP and GitHub publish. No DOM here. */
(function (root) {
  'use strict';
  const empty = () => ({ version: 1, updated: 0, entries: [], deleted: {} });

  const hash = s => { let h = 5381; for (const c of s) h = ((h * 33) ^ c.codePointAt(0)) >>> 0; return h.toString(36); };
  function slug(term) {
    const clean = String(term).normalize('NFKC').trim().toLowerCase().replace(/\s+/g, ' ');
    const base = clean.replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '');
    if (base && base.length <= 48 && /^[\p{L}\p{M}\p{N} ]+$/u.test(clean)) return base;
    return (base.slice(0, 40).replace(/-+$/, '') || 'entry') + '-' + hash(clean);
  }
  const kind = term => { const n = term.trim().split(/\s+/).length; return n === 1 ? 'word' : n <= 4 ? 'phrase' : 'sentence'; };
  const list = v => (Array.isArray(v) ? v : typeof v === 'string' ? v.split(/\n|,/) : []).map(x => String(x).trim()).filter(Boolean).slice(0, 20);
  const lines = v => (Array.isArray(v) ? v : String(v || '').split('\n')).map(x => String(x).trim()).filter(Boolean).slice(0, 20);
  const safeUrl = u => /^https:\/\//i.test(u || '') ? String(u) : '';

  function entry(o) {
    const term = String(o.term || '').trim().slice(0, 600);
    const now = Date.now();
    return {
      id: slug(term), term, type: kind(term),
      lang: String(o.lang || '').slice(0, 40),
      meaning: String(o.meaning || '').trim().slice(0, 3000),
      short: String(o.short || '').trim().slice(0, 600),
      explanation: String(o.explanation || '').trim().slice(0, 6000),
      examples: lines(o.examples), synonyms: list(o.synonyms),
      tags: [...new Set(list(o.tags).map(t => t.toLowerCase().replace(/^#/, '')))],
      note: String(o.note || '').trim().slice(0, 3000),
      source: String(o.source || 'manual').slice(0, 80),
      sourceUrl: safeUrl(o.sourceUrl),
      created: Number(o.created) || now,
      updated: Number(o.updated) || now,
    };
  }

  // Newest change wins, per id; a deletion beats an older edit.
  function merge(...sets) {
    const map = new Map(), deleted = {};
    for (const s of sets) {
      if (!s) continue;
      for (const [id, t] of Object.entries(s.deleted || {})) deleted[id] = Math.max(deleted[id] || 0, t);
      for (const raw of s.entries || []) {
        if (!raw || !raw.term) continue;
        const e = entry(raw), cur = map.get(e.id);
        if (!cur || e.updated >= cur.updated) map.set(e.id, e);
      }
    }
    for (const [id, t] of Object.entries(deleted)) {
      const e = map.get(id);
      if (e && e.updated <= t) map.delete(id); else if (e) delete deleted[id];
    }
    const entries = [...map.values()].sort((a, b) => b.created - a.created || a.id.localeCompare(b.id));
    const updated = Math.max(0, ...entries.map(e => e.updated), ...Object.values(deleted));
    return { version: 1, updated, entries, deleted };
  }

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Escaped text with the first mention of the term in bold.
  const mark = (text, term) => { const s = String(text), i = s.indexOf(term); return i < 0 || !term ? esc(s) : esc(s.slice(0, i)) + '<b>' + esc(term) + '</b>' + esc(s.slice(i + term.length)); };
  const LOGO = '<svg viewBox="0 0 132 96" aria-hidden="true"><path fill="currentColor" d="M76 72h48v16H76z"/><path fill="var(--signal)" d="M8 8l60 40-60 40z"/></svg>';

  // One permanent, script-free HTML page per entry.
  function page(e) {
    const ul = (title, items) => items.length ? `<h2>${title}</h2><ul>${items.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '';
    return `<!doctype html>
<html lang="en" data-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'none'">
<title>${esc(e.term)} · ▸_ HIKARI ./GLOSSARY</title>
<meta name="description" content="${esc(e.meaning.slice(0, 160))}">
<link rel="icon" href="../favicon.svg">
<link rel="stylesheet" href="../assets/style.css">
</head>
<body class="entry-page">
<div class="aurora" aria-hidden="true"><i></i><i></i><i></i></div>
<main class="sheet">
<a class="brand" href="../">${LOGO}<b>HIKARI <em>./GLOSSARY</em></b></a>
<p class="kicker">${esc([e.type, e.lang].filter(Boolean).join(' · '))}</p>
<h1>${esc(e.term)}</h1>
<p class="lead">${mark(e.meaning, e.term)}</p>
${e.explanation ? `<p class="prose">${esc(e.explanation)}</p>` : ''}
${ul('Examples', e.examples)}${ul('Synonyms', e.synonyms)}${e.note ? `<h2>My note</h2><p class="prose">${esc(e.note)}</p>` : ''}
<p class="tags">${e.tags.map(t => `<span>#${esc(t)}</span>`).join('')}</p>
<p class="meta">${e.sourceUrl ? `Source: <a href="${esc(e.sourceUrl)}" rel="noopener">${esc(e.source)}</a>` : `Filed by ${esc(e.source)}`} · ${new Date(e.updated).toISOString().slice(0, 10)}</p>
<a class="btn" href="../#/w/${encodeURIComponent(e.id)}">Open in dashboard</a>
</main>
</body>
</html>
`;
  }

  const json = data => JSON.stringify(data, null, 2) + '\n';

  // Files that a publish writes (content) or removes (null).
  function changes(data, drafts) {
    const files = { 'data/glossary.json': json(data) };
    for (const e of drafts.entries) { const cur = data.entries.find(x => x.id === e.id); if (cur) files[`w/${cur.id}.html`] = page(cur); }
    for (const id of Object.keys(drafts.deleted)) if (data.deleted[id]) files[`w/${id}.html`] = null;
    return files;
  }

  const isContent = p => p === 'data/glossary.json' || /^w\/[\p{L}\p{M}\p{N}-]+\.html$/u.test(p);

  const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  const crc32 = b => { let c = 0xffffffff; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  // Minimal uncompressed ZIP with UTF-8 names.
  function zip(files) {
    const enc = new TextEncoder(), parts = [], central = [];
    const num = (v, n) => Array.from({ length: n }, (_, i) => (v >>> (8 * i)) & 255);
    let offset = 0, count = 0;
    for (const [name, text] of Object.entries(files)) {
      if (text === null) continue;
      const n = enc.encode(name), d = enc.encode(text), crc = crc32(d);
      const common = [...num(20, 2), ...num(0x800, 2), ...num(0, 2), ...num(0, 2), ...num(0x21, 2), ...num(crc, 4), ...num(d.length, 4), ...num(d.length, 4), ...num(n.length, 2), ...num(0, 2)];
      const local = new Uint8Array([...num(0x04034b50, 4), ...common]);
      central.push(new Uint8Array([...num(0x02014b50, 4), ...num(20, 2), ...common, ...num(0, 2), ...num(0, 2), ...num(0, 2), ...num(0, 4), ...num(offset, 4)]), n);
      parts.push(local, n, d);
      offset += local.length + n.length + d.length; count++;
    }
    const size = central.reduce((a, b) => a + b.length, 0);
    const end = new Uint8Array([...num(0x06054b50, 4), ...num(0, 2), ...num(0, 2), ...num(count, 2), ...num(count, 2), ...num(size, 4), ...num(offset, 4), ...num(0, 2)]);
    const all = [...parts, ...central, end];
    const out = new Uint8Array(all.reduce((a, b) => a + b.length, 0));
    let p = 0; for (const a of all) { out.set(a, p); p += a.length; }
    return out;
  }

  // One atomic commit through the Git Data API. Never force-updates the branch.
  async function publish(cfg, drafts, local, fetcher = fetch) {
    const base = `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}`;
    const dir = (cfg.dir || '').replace(/^\/+|\/+$/g, '');
    const full = p => dir ? `${dir}/${p}` : p;
    const ref = cfg.branch.split('/').map(encodeURIComponent).join('/');
    async function gh(path, method = 'GET', body) {
      const r = await fetcher(base + path, {
        method, cache: 'no-store',
        headers: { Authorization: `Bearer ${cfg.token}`, Accept: 'application/vnd.github+json' },
        body: body ? JSON.stringify(body) : undefined,
      });
      if (!r.ok) {
        const msg = (await r.json().catch(() => ({}))).message || r.statusText;
        const err = new Error(`GitHub ${r.status}: ${msg}`); err.status = r.status; throw err;
      }
      return r.json();
    }
    for (let attempt = 0; ; attempt++) {
      const head = (await gh(`/git/ref/heads/${ref}`)).object.sha;
      const tree = (await gh(`/git/commits/${head}`)).tree.sha;
      const listing = await gh(`/git/trees/${tree}?recursive=1`);
      const have = new Map(listing.tree.map(t => [t.path, t.sha]));
      let remote = empty();
      const dataSha = have.get(full('data/glossary.json'));
      if (dataSha) {
        const blob = await gh(`/git/blobs/${dataSha}`);
        const bytes = Uint8Array.from(atob(blob.content.replace(/\s/g, '')), c => c.charCodeAt(0));
        remote = JSON.parse(new TextDecoder().decode(bytes)); // a broken file aborts the push
      } else if (listing.truncated) throw new Error('Repository too large to read safely.');
      const data = merge(remote, local, drafts);
      const files = changes(data, drafts);
      // Push is for glossary content only: refuse to write anything else.
      if (!Object.keys(files).every(isContent)) throw new Error('Refusing to push a file outside data/ and w/.');
      const items = Object.entries(files)
        .filter(([p, c]) => c !== null || have.has(full(p)))
        .map(([p, c]) => ({ path: full(p), mode: '100644', type: 'blob', ...(c === null ? { sha: null } : { content: c }) }));
      const newTree = await gh('/git/trees', 'POST', { base_tree: tree, tree: items });
      const n = drafts.entries.length + Object.keys(drafts.deleted).length;
      const commit = await gh('/git/commits', 'POST', { message: `glossary: update ${n} ${n === 1 ? 'entry' : 'entries'}`, tree: newTree.sha, parents: [head] });
      try {
        await gh(`/git/refs/heads/${ref}`, 'PATCH', { sha: commit.sha, force: false });
        return { data, sha: commit.sha, url: `https://github.com/${cfg.owner}/${cfg.repo}/commit/${commit.sha}` };
      } catch (err) {
        if (err.status !== 422 || attempt > 0) throw err; // branch moved: rebuild once
      }
    }
  }

  const api = { empty, slug, kind, entry, merge, esc, mark, page, isContent, json, changes, zip, publish, LOGO };
  if (typeof module !== 'undefined') module.exports = api; else root.Store = api;
})(this);
