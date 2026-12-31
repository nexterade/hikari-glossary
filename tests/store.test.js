const assert = require('assert');
const S = require('../assets/store.js');
let n = 0; const t = async (name, fn) => { await fn(); n++; };

(async () => {
  await t('slug is stable and path safe', () => {
    assert.strictEqual(S.slug(' Gabut '), 'gabut');
    assert.strictEqual(S.slug('break a leg'), 'break-a-leg');
    for (const x of ['../../etc', 'a/b?c', '???', 'x'.repeat(300)]) assert.ok(/^[\p{L}\p{M}\p{N}-]+$/u.test(S.slug(x)), x);
    assert.notStrictEqual(S.slug('a-b'), S.slug('a b'));
  });
  await t('newest edit wins, deletion beats older edit', () => {
    const a = S.entry({ term: 'x', meaning: 'old', updated: 1 }), b = S.entry({ term: 'x', meaning: 'new', updated: 5 });
    assert.strictEqual(S.merge({ entries: [b] }, { entries: [a] }).entries[0].meaning, 'new');
    assert.strictEqual(S.merge({ entries: [b] }, { deleted: { x: 9 } }).entries.length, 0);
    assert.strictEqual(S.merge({ entries: [b] }, { deleted: { x: 2 } }).entries.length, 1);
  });
  await t('entry pages escape HTML and refuse non-https links', () => {
    const h = S.page(S.entry({ term: '<img src=x onerror=1>', meaning: '"><script>1</script>', sourceUrl: 'javascript:alert(1)' }));
    assert.ok(!h.includes('<img') && !h.includes('<script') && !h.includes('javascript:'));
  });
  await t('publish makes one commit, keeps remote entries, retries a moved branch', async () => {
    const remote = { entries: [S.entry({ term: 'lama', meaning: 'old', updated: 1 }), S.entry({ term: 'buang', meaning: 'x', updated: 1 })] };
    const calls = []; let patches = 0;
    const fake = async (url, o) => {
      const p = url.split('/repos/me/g')[1]; calls.push([o.method, p, o.body && JSON.parse(o.body)]);
      const ok = v => ({ ok: true, json: async () => v });
      if (p.startsWith('/git/ref/')) return ok({ object: { sha: 'h' } });
      if (p === '/git/commits/h') return ok({ tree: { sha: 't' } });
      if (p.startsWith('/git/trees/t')) return ok({ tree: [{ path: 'data/glossary.json', sha: 'b' }, { path: 'w/buang.html', sha: 'c' }] });
      if (p === '/git/blobs/b') return ok({ content: Buffer.from(JSON.stringify(remote)).toString('base64') });
      if (p === '/git/trees') return ok({ sha: 'nt' });
      if (p === '/git/commits') return ok({ sha: 'nc' });
      if (patches++ === 0) return { ok: false, status: 422, json: async () => ({ message: 'not fast forward' }) };
      return ok({});
    };
    const drafts = { entries: [S.entry({ term: 'baru', meaning: 'héllo ✓' })], deleted: { buang: Date.now() } };
    const res = await S.publish({ owner: 'me', repo: 'g', branch: 'main', token: 't' }, drafts, S.empty(), fake);
    assert.deepStrictEqual(res.data.entries.map(e => e.term).sort(), ['baru', 'lama']);
    const items = calls.filter(c => c[1] === '/git/trees')[0][2].tree;
    assert.deepStrictEqual(items.map(i => i.path).sort(), ['data/glossary.json', 'w/baru.html', 'w/buang.html']);
    assert.strictEqual(items.find(i => i.path === 'w/buang.html').sha, null);
    assert.ok(calls.filter(c => c[0] === 'PATCH').every(c => c[2].force === false));
    assert.strictEqual(patches, 2);
  });
  await t('broken remote data aborts the push', async () => {
    const fake = async url => ({ ok: true, json: async () => url.includes('/ref/') ? { object: { sha: 'h' } } : url.includes('/commits/') ? { tree: { sha: 't' } } : url.includes('/trees/') ? { tree: [{ path: 'data/glossary.json', sha: 'b' }] } : { content: Buffer.from('{oops').toString('base64') } });
    await assert.rejects(S.publish({ owner: 'me', repo: 'g', branch: 'main', token: 't' }, { entries: [], deleted: {} }, S.empty(), fake));
  });
  await t('only content paths count as content', () => {
    for (const p of ['data/glossary.json', 'w/a-b.html', 'w/木.html']) assert.ok(S.isContent(p), p);
    for (const p of ['index.html', 'assets/app.js', 'w/../index.html', 'w/a/b.html']) assert.ok(!S.isContent(p), p);
  });
  await t('seed data is consistent with its pages', () => {
    const fs = require('fs'), d = require('../data/glossary.json');
    assert.strictEqual(new Set(d.entries.map(e => e.id)).size, d.entries.length);
    assert.ok(d.entries.every(e => e.term && e.meaning && fs.existsSync(`${__dirname}/../w/${e.id}.html`)));
  });
  await t('library carries no source labels and has a short definition', () => {
    const d = require('../data/glossary.json');
    assert.ok(d.entries.every(e => e.short && e.tags.length && e.source === 'HIKARI'));
    assert.ok(!d.entries.some(e => e.tags.some(x => /pernah|creative glossary|^creative$/.test(x))));
  });
  await t('term is bolded without opening HTML', () => {
    assert.strictEqual(S.mark('<i> API itu', 'API'), '&lt;i&gt; <b>API</b> itu');
    assert.strictEqual(S.mark('<x>', 'zz'), '&lt;x&gt;');
  });
  await t('every UI string has an Indonesian text', () => {
    const fs = require('fs'), root = {};
    new Function(fs.readFileSync(__dirname + '/../assets/i18n.js', 'utf8')).call(root);
    const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
    const keys = [...html.matchAll(/data-i18n(?:-placeholder|-aria-label)?="([^"]+)"/g)].map(m => m[1]);
    for (const f of ['app.js', 'widgets.js']) keys.push(...[...fs.readFileSync(`${__dirname}/../assets/${f}`, 'utf8').matchAll(/\bt\('([^']+)'\)/g)].map(m => m[1]));
    const same = ['A–Z', 'Menu', 'Branch', 'Model', 'Base URL', 'API key', 'Repository'];
    assert.deepStrictEqual([...new Set(keys)].filter(k => !(k in root.I18N.dict) && !same.includes(k)), []);
  });
  await t('zip is readable', () => {
    const fs = require('fs'), cp = require('child_process'), f = require('os').tmpdir() + '/g.zip';
    fs.writeFileSync(f, S.zip({ 'data/a.json': '{}', 'w/木.html': 'é', 'gone': null }));
    cp.execFileSync('python3', ['-I', '-c', 'import zipfile,sys;z=zipfile.ZipFile(sys.argv[1]);assert z.testzip() is None;assert z.namelist()==["data/a.json","w/\\u6728.html"]', f]);
  });
  console.log(`${n} tests passed`);
})().catch(e => { console.error(e); process.exit(1); });
