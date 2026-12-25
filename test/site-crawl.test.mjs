// A whole site: one healthy shop, then the same shop with one fault at a time.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { report } from '../skills/vibe-seo/scripts/lib.mjs';
import { judgeDoors, standsFor } from '../skills/vibe-seo/scripts/site-crawl.mjs';
import { run } from './helpers/run.mjs';
import { page, serve, sitemap, WORDS } from './helpers/site.mjs';

const work = mkdtempSync(path.join(tmpdir(), 'site-crawl-test-'));
after(() => rmSync(work, { recursive: true, force: true }));

const GRAINS = ['rye', 'wheat', 'spelt', 'barley', 'oat'];
const text = (g, i) =>
  `<h1>${g} bread</h1><p>Our ${g} loaf weighs ${700 + i * 50} g and costs ${3 + i} euros. It keeps for ${i + 2} days in a linen bag. We grind the ${g} on Monday and bake on Tuesday, Thursday and Saturday, so ask for it on the evening before.</p>`;
const menu = `<nav><a href="/">Start</a> <a href="/breads/">Breads</a> <a href="/breads/?sort=price">By price</a> <a href="/contact">Contact</a></nav>`;
/** A healthy site with things that careless checkers call faults: a short page, sort links, page 2 with the same title, noindex pages, a nofollow link. */
const healthy = () => ({
  '/robots.txt': 'User-agent: *\nDisallow: /cart\n\nUser-agent: GPTBot\nDisallow: /\n\nSitemap: ORIGIN/sitemap.xml\n',
  '/sitemap.xml': sitemap('/', '/breads/', '/contact', ...GRAINS.map((g) => `/breads/${g}`)),
  '/': page({
    body: `${menu}<h1>Bread</h1><p>Five breads from local grain, baked three days a week in a wood oven.</p><a href="/cart">Cart</a><a href="/thanks" rel="nofollow">x</a>`,
  }),
  '/breads/': page({
    title: 'All breads',
    path: '/breads/',
    body: `${menu}<h1>All breads</h1>${GRAINS.map((g) => `<a href="/breads/${g}">${g}</a>`).join('')}<a href="/breads/page/2">2</a>`,
  }),
  '/breads/?sort=price': page({
    title: 'All breads',
    path: '/breads/',
    body: `${menu}<h1>All breads</h1>${GRAINS.map((g) => `<a href="/breads/${g}">${g}</a>`).join('')}`,
  }),
  '/breads/page/2': page({ title: 'All breads', path: '/breads/page/2', body: `${menu}<h1>All breads</h1><p>More of them.</p>` }),
  '/contact': page({ title: 'Where we are', path: '/contact', body: `${menu}<h1>Where we are</h1><p>Linden Lane 4, open until two.</p>` }),
  '/thanks': page({
    title: 'Thank you',
    path: '/thanks',
    head: '<meta name="robots" content="noindex">',
    body: `${menu}<h1>Thank you</h1>`,
  }),
  '/cart': page({ title: 'Cart', path: '/cart' }),
  ...Object.fromEntries(
    GRAINS.map((g, i) => [`/breads/${g}`, page({ title: `${g} bread`, path: `/breads/${g}`, body: `${menu}${text(g, i)}` })]),
  ),
});

async function crawl(pages, t, ...args) {
  const { origin, seen } = await serve(pages, t);
  const { code, stdout, stderr } = await run('site-crawl.mjs', [origin, '--delay', '0', '--json', ...args]);
  assert.ok(stdout, stderr);
  const result = JSON.parse(stdout);
  return {
    code,
    origin,
    seen,
    ...result,
    bad: result.findings.filter((f) => ['fail', 'look'].includes(f.state)).map((f) => `${f.state}: ${f.rule}`),
    find: (rule) => result.findings.find((f) => f.rule === rule),
  };
}

test('a healthy site: nothing to fix, exit code 0', async (t) => {
  const r = await crawl(healthy(), t);
  assert.deepEqual(r.bad, []);
  assert.equal(r.code, 0);
  assert.ok(!r.seen.some((s) => s.path === '/cart'), 'obeys robots.txt');
  assert.ok(
    r.seen.every((s) => /VibeSEO/.test(s.agent)),
    'says who it is',
  );
});

const change = (path, from, to) => (site) => {
  assert.ok(site[path].includes(from), `${path} has no ${from}`);
  site[path] = site[path].replace(from, to);
};
const each = (f) => (site) => GRAINS.forEach((g) => (site[`/breads/${g}`] = f(site[`/breads/${g}`], g)));

// name, what is changed, what must be found. Nothing else may be called a fault.
// prettier-ignore
const FAULTS = [
  ['noindex on pages of the sitemap', each((h) => h.replace('</head>', '<meta name="robots" content="noindex"></head>')), ['fail: sitemap and noindex contradict']],
  ['one canonical for all breads', each((h, g) => h.replace(`href="ORIGIN/breads/${g}"`, 'href="ORIGIN/"')), ['fail: many pages, one canonical', 'look: sitemap names pages with another canonical']],
  ['a link to a page that is gone', change('/contact', '</h1>', '</h1><a href="/old">Old</a>'), ['fail: links to pages that are gone']],
  ['a sitemap with a page that is gone', change('/sitemap.xml', '</urlset>', '<url><loc>ORIGIN/old</loc></url></urlset>'), ['fail: sitemap names pages that are gone']],
  ['a sitemap that breaks at an &', change('/sitemap.xml', '</urlset>', '<url><loc>ORIGIN/?a=1&b=2</loc></url></urlset>'), ['fail: sitemap is broken', 'fail: sitemap names pages that are gone']],
  ['a sitemap with the preview host', change('/sitemap.xml', '</urlset>', '<url><loc>https://linden.vercel.app/</loc></url></urlset>'), ['fail: sitemap names another host']],
  ['a page in the sitemap that nobody links', (s) => { change('/sitemap.xml', '</urlset>', '<url><loc>ORIGIN/hidden</loc></url></urlset>')(s); s['/hidden'] = page({ title: 'Hidden', path: '/hidden' }); }, ['look: no link found']],
  ['a server error on one page', (s) => (s['/breads/rye'] = { status: 500 }), ['fail: server errors']],
  ['two pages with one title', change('/breads/rye', '<title>rye bread', '<title>wheat bread'), ['look: same title on several pages']],
  ['Google shut out', change('/robots.txt', 'Disallow: /cart', 'Disallow: /cart\n\nUser-agent: Googlebot\nDisallow: /'), ['fail: Google is shut out']],
  ['robots.txt closed for AI search', change('/robots.txt', 'User-agent: GPTBot', 'User-agent: GPTBot\nUser-agent: OAI-SearchBot'), ['look: search bots shut out']],
  ['robots.txt is down', (s) => (s['/robots.txt'] = { status: 503 }), ['fail: robots.txt is down']],
  ['a missing page answers 200', (s) => (s['*'] = page({ title: 'Oops', canonical: '' })), ['fail: missing pages answer 200']],
  ['hreflang on one side only', (s) => { change('/contact', '</head>', '<link rel="alternate" hreflang="en" href="ORIGIN/contact"><link rel="alternate" hreflang="de" href="ORIGIN/breads/"></head>')(s); }, ['fail: hreflang without a way back']],
  ['endless filters', (s) => { s['/contact'] = s['/contact'].replace('</h1>', `</h1>${Array.from({ length: 30 }, (_, i) => `<a href="/breads/?size=${i}">${i}</a>`).join('')}`); for (let i = 0; i < 30; i++) s[`/breads/?size=${i}`] = s['/breads/']; }, ['look: many addresses of one page']],
  ['one date for all', (s) => (s['/sitemap.xml'] = sitemap(...['/', '/breads/', '/contact', ...GRAINS.map((g) => `/breads/${g}`), ...Array.from({ length: 4 }, (_, i) => `/x${i}`)]).replaceAll('</loc>', '</loc><lastmod>2026-12-01T10:00:00Z</lastmod>')), ['look: one date for all pages', 'fail: sitemap names pages that are gone']],
  ['broken markup in one template', each((h) => h.replace('</head>', '<script type="application/ld+json">{"@type":"Product",}</script></head>')), ['fail: JSON-LD does not parse']],
  ['wrong addresses of one kind answer 200', (s) => { s['/contact'] = s['/contact'].replace('</h1>', '</h1><a href="/breads/old-rye">Old rye</a>'); s['/breads/old-rye'] = s['/breads/vibe-seo-no-such-page-7f3a91'] = page({ title: 'Breads', canonical: '', body: `${menu}<h1>Sorry</h1><p>This bread is not here.</p>` }); }, ['fail: missing pages answer 200', 'fail: real links to a missing page']],
  ['page 2 of a list names page 1', change('/breads/page/2', 'href="ORIGIN/breads/page/2"', 'href="ORIGIN/breads/"'), ['fail: page 2 names page 1 as the main one']],
  ['pictures closed in robots.txt', (s) => { change('/robots.txt', 'Disallow: /cart', 'Disallow: /cart\nDisallow: /img/')(s); s['/contact'] = s['/contact'].replace('</h1>', '</h1><img src="/img/shop.jpg" alt="Our shop"><img src="/photo.jpg" alt="">'); }, ['look: robots.txt shuts out pictures']],
  ['scripts closed in robots.txt', (s) => { change('/robots.txt', 'Disallow: /cart', 'Disallow: /cart\nDisallow: /_next/')(s); s['/contact'] = s['/contact'].replace('</h1>', '</h1><script src="/_next/a.js"></script><script src="/_next/b.js"></script><script src="/_next/c.js"></script>'); }, ['fail: robots.txt shuts out scripts and styles']],
  // Reports of a second reviewer, December 2026: each one was missed or named wrongly before.
  ['a folder in the sitemap that robots.txt closes', change('/robots.txt', 'Disallow: /cart', 'Disallow: /cart\nDisallow: /breads/r'), ['fail: sitemap offers what robots.txt forbids']],
  ['a folder closed to Googlebot only', change('/robots.txt', 'User-agent: GPTBot', 'User-agent: Googlebot\nDisallow: /breads/r\n\nUser-agent: GPTBot'), ['fail: sitemap offers what robots.txt forbids']],
  ['linked pages that robots.txt closes', (s) => { change('/robots.txt', 'Disallow: /cart', 'Disallow: /cart\nDisallow: /recipes')(s); s['/contact'] = s['/contact'].replace('</h1>', '</h1><a href="/recipes/rye-soup">Soup</a>'); }, ['look: robots.txt shuts Google out of linked pages']],
  ['canonical to an address that is gone', change('/contact', 'ORIGIN/contact', 'ORIGIN/old/contact'), ['fail: canonical to a page that does not count']],
  ['a page with noindex that names a page that is gone: it is out of the index anyway', (s) => { s['/contact'] = s['/contact'].replace('ORIGIN/contact', 'ORIGIN/old/contact').replace('</head>', '<meta name="robots" content="noindex"></head>'); }, ['fail: sitemap and noindex contradict']],
  ['canonical without https://', change('/contact', 'href="ORIGIN/contact"', 'href="www.linden-lane.com/contact"'), ['fail: canonical to a page that does not count', 'fail: canonical without https://']],
  ['canonical to the old domain', change('/contact', 'ORIGIN/contact', 'https://www.linden-lane.com/contact'), ['look: canonical to another host']],
  ['two addresses that redirect to each other', (s) => { s['/contact'] = s['/contact'].replace('</h1>', '</h1><a href="/a">a</a>'); s['/a'] = { status: 301, headers: { location: '/b' } }; s['/b'] = { status: 301, headers: { location: '/a' } }; }, ['fail: redirects that lead nowhere']],
  ['a link that redirects to a missing page', (s) => { s['/contact'] = s['/contact'].replace('</h1>', '</h1><a href="/a">a</a>'); s['/a'] = { status: 301, headers: { location: '/gone' } }; }, ['fail: redirects that lead nowhere']],
  ['a PDF that is gone', (s) => { s['/contact'] = s['/contact'].replace('</h1>', '</h1><a href="/prices.pdf">Prices</a><a href="/menu.pdf">Menu</a>'); s['/menu.pdf'] = { headers: { 'content-type': 'application/pdf' }, body: '%PDF' }; }, ['fail: links to pages that are gone']],
  ['a relative sitemap line', change('/robots.txt', 'Sitemap: ORIGIN/sitemap.xml', 'Sitemap: /sitemap.xml'), ['look: sitemap line without a full address']],
  ['a second sitemap that is gone', change('/robots.txt', 'Sitemap: ORIGIN/sitemap.xml', 'Sitemap: ORIGIN/sitemap.xml\nSitemap: ORIGIN/old-map.xml'), ['fail: named sitemap does not open']],
  ['a packed sitemap that is damaged', (s) => { s['/robots.txt'] += 'Sitemap: ORIGIN/news.xml.gz\n'; s['/news.xml.gz'] = { body: Buffer.from([0x1f, 0x8b, 8, 0, 1, 2, 3]) }; }, ['fail: sitemap is broken']],
  ['hreflang to a page that is gone', change('/contact', '</head>', '<link rel="alternate" hreflang="en" href="ORIGIN/contact"><link rel="alternate" hreflang="de" href="ORIGIN/kontakt"></head>'), ['fail: hreflang to a page that does not count']],
  ['one page at two addresses', (s) => { s['/contact'] = s['/contact'].replace('</h1>', '</h1><a href="/shop/rye">Rye</a>'); s['/shop/rye'] = s['/breads/rye'].replace('ORIGIN/breads/rye', 'ORIGIN/shop/rye'); }, ['look: one page at two addresses']],
  ['a page whose last day has passed', change('/breads/rye', '</head>', '<meta name="googlebot" content="unavailable_after: 2026-08-31"></head>'), ['fail: unavailable_after has passed']],
  ['the whole site sends to a password page', (s) => { for (const k of Object.keys(s)) if (!/robots|sitemap/.test(k)) s[k] = { status: 302, headers: { location: '/password' } }; s['*'] = s['/']; s['/password'] = page({ title: 'Opening soon', path: '/password' }); }, ['look: the site is closed', 'look: sitemap names old addresses']],
];
for (const [name, plant, expected] of FAULTS)
  test(`finds: ${name}`, async (t) => {
    const site = healthy();
    plant(site);
    assert.deepEqual((await crawl(site, t)).bad.sort(), expected.sort());
  });

test('page 2, 3, 4 of a list are read, however many there are, and a page number without effect is no fault', async (t) => {
  const site = healthy();
  const last = 40;
  site['/contact'] = site['/contact'].replace('</h1>', '</h1><a href="/offers">Offers</a><a href="/breads/?page=2">2</a>');
  site['/breads/?page=2'] = site['/breads/'];
  for (let i = 1; i <= last; i++) {
    const at = i > 1 ? `/offers?page=${i}` : '/offers';
    const next = i < last ? `<a href="/offers?page=${i + 1}">next</a>` : '<a href="/last-offer">last</a>';
    site[at] = page({ title: 'Offers', path: at, body: `${menu}<h1>Offers</h1><p>Offer number ${i}</p>${next}` });
  }
  site['/last-offer'] = page({ title: 'The last offer', path: '/last-offer' });
  site['/sitemap.xml'] = site['/sitemap.xml'].replace('</urlset>', '<url><loc>ORIGIN/last-offer</loc></url></urlset>');
  const r = await crawl(site, t);
  assert.deepEqual(r.bad, []);
  assert.ok(r.seen.some((s) => s.path === `/offers?page=${last}`));
});
test('versions of one manual that name the newest as the main one are a question, no proven fault', async (t) => {
  const manual = (v, at) =>
    page({
      title: `Oven manual ${v}`,
      path: at,
      canonical: '<link rel="canonical" href="ORIGIN/manual/latest">',
      body: `${menu}<h1>Oven manual ${v}</h1><p>${WORDS} Release ${v}, printed on day ${v * 7}.</p>`,
    });
  const site = healthy();
  site['/manual/latest'] = manual(9, '/manual/latest');
  for (const v of [5, 6, 7, 8]) site[`/manual/${v}/`] = manual(v, `/manual/${v}/`);
  const links = ['/manual/latest', ...[5, 6, 7, 8].map((v) => `/manual/${v}/`)].map((at) => `<a href="${at}">${at}</a>`).join('');
  site['/contact'] = site['/contact'].replace('</h1>', `</h1>${links}`);
  assert.deepEqual((await crawl(site, t)).bad, ['look: similar pages, one canonical']);
});
test('a page that waits for its translation may name the other language as the main one', async (t) => {
  const site = twoLanguages();
  delete site['/kontakt?sort=name'];
  site['/contact'] = site['/contact'].replace('<a href="/kontakt?sort=name">Deutsch</a>', '');
  site['/kontakt'] = site['/contact'];
  assert.deepEqual((await crawl(site, t)).bad, ['look: not translated yet']);
});
test('server errors on addresses that do not exist are one finding with the number', async (t) => {
  const site = healthy();
  site['*'] = { status: 500 };
  const r = await crawl(site, t);
  assert.deepEqual(r.bad, ['fail: missing pages answer with a server error']);
  assert.equal(r.find('missing pages answer with a server error').evidence.length, 3);
  assert.match(r.find('missing pages answer with a server error').evidence[0], /answers 500$/);
});
test('the list below a finding holds addresses only, the line of robots.txt stands in the sentence', async (t) => {
  const site = healthy();
  site['/robots.txt'] = site['/robots.txt'].replace('Disallow: /cart', 'Disallow: /cart\nDisallow: /contact');
  const closed = (await crawl(site, t)).find('sitemap offers what robots.txt forbids');
  assert.match(closed.what, /^1 address\. .*Closed by line 3 \(\/contact\)$/);
  assert.deepEqual(closed.evidence.length, 1);
});
test('a word too many is refused before the first request', async (t) => {
  const { origin, seen } = await serve(healthy(), t);
  for (const script of ['site-crawl.mjs', 'page-check.mjs', 'bots-check.mjs']) {
    const { code, stderr } = await run(script, [origin, '-', '-', 'n', 'o']);
    assert.equal(code, 2);
    assert.match(stderr, /Not understood: - - n o/);
  }
  assert.equal(seen.length, 0);
});

// The four ways to write the address of a site. The answers are made up, because localhost has no second name.
const doors = async (answers, origin = 'https://linden.example') => {
  const r = report();
  const html = (body) => Buffer.from(body.replaceAll('ORIGIN', origin));
  const answer = (url) => {
    const a = answers[url];
    if (typeof a !== 'string')
      return { status: 0, headers: {}, hops: [], error: `getaddrinfo ENOTFOUND ${url}`, body: html(''), url, ...a };
    if (a.startsWith('http'))
      return { status: 200, headers: { 'content-type': 'text/html' }, hops: [{}], error: null, body: html(page()), url: a };
    return { status: 200, headers: { 'content-type': 'text/html' }, hops: [], error: null, body: html(a), url };
  };
  await judgeDoors(r, origin, { html: true, text: `Bread from Linden Lane ${WORDS} Start` }, async (url) => answer(url));
  return r.items.map((i) => `${i.state}: ${i.rule}`);
};
const HOME = page({ canonical: '' });
const [HTTP, WWW] = ['http://linden.example/', 'https://www.linden.example/'];
// prettier-ignore
for (const [name, answers, expected, origin] of [
  ['both lead to the main one', { [HTTP]: 'https://linden.example/', [WWW]: 'https://linden.example/' }, ['pass: one address for the site']],
  ['no www at all', { [HTTP]: 'https://linden.example/' }, ['pass: one address for the site']],
  ['the same page under http', { [HTTP]: HOME, [WWW]: 'https://linden.example/' }, ['fail: the site answers at several addresses']],
  ['the same page, with a canonical to the main one', { [HTTP]: page(), [WWW]: 'https://linden.example/' }, ['look: other addresses without a redirect']],
  ['another page under www', { [HTTP]: 'https://linden.example/', [WWW]: '<html><title>Welcome</title><body>This server is new and has no site yet, come back later</body></html>' }, ['look: another page at a sister address']],
  ['www with a wrong certificate', { [HTTP]: 'https://linden.example/', [WWW]: { error: 'certificate has expired' } }, ['open: other addresses of the site']],
  ['no HTTPS', { 'https://linden.example/': { error: 'certificate has expired' } }, ['look: HTTPS does not work'], 'http://linden.example'],
  ['HTTPS beside HTTP', { 'https://linden.example/': HOME }, ['fail: the site answers at several addresses'], 'http://linden.example'],
])
  test(`one address for the site: ${name}`, async () => assert.deepEqual(await doors(answers, origin), expected));

test('groups pages of one kind in one line', async (t) => {
  const site = healthy();
  each((h) => h.replace('</head>', '<meta name="robots" content="noindex"></head>'))(site);
  assert.match((await crawl(site, t)).find('sitemap and noindex contradict').evidence[0], /^\/breads\/\*  5 pages/);
});
test('an incomplete crawl says so and calls nothing an orphan: exit code 3', async (t) => {
  const site = healthy();
  site['/sitemap.xml'] = site['/sitemap.xml'].replace('</urlset>', '<url><loc>ORIGIN/hidden</loc></url></urlset>');
  const r = await crawl(site, t, '--max', '4');
  assert.equal(r.code, 3);
  assert.equal(r.complete, false);
  assert.ok(!r.find('no link found') && r.find('pages without links').state === 'open');
});
test('stops at 429', async (t) => {
  let n = 0;
  const site = healthy();
  for (const g of GRAINS) site[`/breads/${g}`] = () => ((n += 1), { status: 429 });
  const r = await crawl(site, t);
  assert.ok(n < 5, `${n} requests after the first 429`);
  assert.equal(r.complete, false);
});
test('one bad answer of the server is asked again', async (t) => {
  let n = 0;
  const site = healthy();
  const good = site['/breads/rye'];
  site['/breads/rye'] = () => ((n += 1) === 1 ? { status: 500 } : good);
  assert.deepEqual((await crawl(site, t)).bad, []);
});
test('never follows a page into the private network of the user', async (t) => {
  // The start is private here, so the guard is tested in its own process against a public name.
  const { get } = await import('../skills/vibe-seo/scripts/lib.mjs');
  const inside = await serve({ '/': 'secret' }, t);
  assert.match((await get(inside.origin)).error, /private network/);
  assert.match((await get('http://169.254.169.254/latest/meta-data/')).error, /private network/);
  for (const odd of ['http://[::1]:1/', 'http://2130706433/', 'http://0x7f.1/', 'http://[::ffff:127.0.0.1]/', 'http://[fd00::1]/'])
    assert.match((await get(odd)).error, /private network/, odd);
  assert.match((await get('ftp://example.com/')).error, /no address of a web page/);
});

test('near copies: city pages with one text, but not pages with their own facts', async (t) => {
  const site = healthy();
  const cities = ['Graz', 'Linz', 'Wels', 'Steyr'];
  const copy =
    'We repair every kind of oven on the same day, with parts for all makers in the van. Call before ten and we come before evening, with a fixed price and two years of warranty on each part we change.';
  for (const c of cities)
    site[`/repair-${c.toLowerCase()}`] = page({
      title: `Oven repair ${c}`,
      path: `/repair-${c.toLowerCase()}`,
      body: `${menu}<h1>Oven repair ${c}</h1><p>${copy}</p>`,
    });
  site['/contact'] = site['/contact'].replace(
    '</h1>',
    `</h1>${cities.map((c) => `<a href="/repair-${c.toLowerCase()}">${c}</a>`).join('')}`,
  );
  const pairs = (await crawl(site, t, '--alike')).find('nearly the same text').evidence;
  assert.equal(pairs.length, 6);
  assert.ok(pairs.every((p) => p.includes('/repair-')));
});

test('compare: finds what a release broke, and only that', async (t) => {
  const file = path.join(work, 'before.json');
  const site = healthy();
  const { origin } = await serve(site, t);
  const go = (...args) => run('site-crawl.mjs', [origin, '--delay', '0', ...args]);
  assert.equal((await go('--save', file)).code, 0);
  const same = await go('--compare', file);
  assert.equal(same.code, 0);
  assert.match(same.stdout, /nothing got worse/);
  site['/breads/rye'] = site['/breads/rye'].replace('</head>', '<meta name="robots" content="noindex"></head>');
  site['/contact'] = { status: 404 };
  const worse = await go('--compare', file);
  assert.equal(worse.code, 1);
  assert.match(worse.stdout, /new noindex: 1 page[^\n]*\n\s+\/breads\/rye/);
  assert.match(worse.stdout, /\/contact: 200 -> 404/);
  assert.equal(Object.keys(JSON.parse(readFileSync(file, 'utf8')).pages).length > 8, true);
});

test('a move: right, lost, sent to the start page, wrong target, temporary', async (t) => {
  const site = {
    ...healthy(),
    '/sitemap.xml': sitemap('/', '/breads/rye'),
    '/shop/rye': { status: 301, headers: { location: '/' } },
    '/shop/wheat': { status: 301, headers: { location: '/breads/wheat' } },
    '/shop/spelt': { status: 302, headers: { location: '/breads/spelt' } },
    '/shop/oat': { status: 301, headers: { location: '/breads/rye' } },
  };
  const { origin } = await serve(site, t);
  const list = path.join(work, 'old.csv');
  writeFileSync(
    list,
    'old,new\nhttps://old.example/shop/rye\nhttps://old.example/shop/wheat,/breads/wheat\nhttps://old.example/shop/spelt,/breads/spelt\nhttps://old.example/shop/oat,/breads/oat\nhttps://old.example/shop/barley\n',
  );
  const { code, stdout } = await run('site-crawl.mjs', ['--redirects', list, '--at', origin, '--json']);
  const items = JSON.parse(stdout);
  const of = (rule) => items.find((i) => i.rule === rule)?.evidence.join() ?? '';
  assert.equal(code, 1);
  assert.match(of('sent to the start page'), /shop\/rye .*breads\/rye/);
  assert.match(of('old address is lost'), /barley/);
  assert.match(of('ends at another page than wanted'), /oat/);
  assert.match(of('redirect is not permanent'), /spelt/);
  assert.ok(items.some((i) => i.rule === '1 of 5 old addresses arrive (only paths were compared)'));
});

test('a move of the domain: the host counts, and an address that never moved is no success', async (t) => {
  const old = await serve({ '/a': page({ title: 'Old a' }), '/b': page({ title: 'Old b' }) }, t);
  const fresh = await serve({ '/a': page({ title: 'New a' }) }, t);
  const list = path.join(work, 'domain.csv');
  // 127.0.0.1 and localhost are the same server here, and two hosts by name.
  const [from, to] = [old.origin, fresh.origin.replace('127.0.0.1', 'localhost')];
  writeFileSync(list, `${from}/a,${to}/a\n${from}/b\n`);
  const { code, stdout } = await run('site-crawl.mjs', ['--redirects', list, '--json']);
  const rules = JSON.parse(stdout).map((i) => `${i.state}: ${i.rule}`);
  assert.equal(code, 1);
  assert.deepEqual(rules, ['fail: ends at another page than wanted', 'look: old address still answers itself']);
});

test('a move: paths without a host, names that look like a heading, and a loop', async (t) => {
  const { origin } = await serve(
    {
      '/old-a': { status: 301, headers: { location: '/new-a' } },
      '/new-a': page({ path: '/new-a' }),
      '/old-b': { status: 301, headers: { location: '/old-b' } },
    },
    t,
  );
  const list = path.join(work, 'paths.csv');
  writeFileSync(list, 'Old address,New address\n/old-a,/new-a\nold.example.com/old-a,/new-a\n/old-b,/new-b\n');
  const { code, stdout } = await run('site-crawl.mjs', ['--redirects', list, '--at', origin, '--json']);
  assert.equal(code, 1);
  assert.deepEqual(
    JSON.parse(stdout).map((i) => `${i.state}: ${i.rule}`),
    ['fail: the redirects never end', 'pass: 2 of 3 old addresses arrive (only paths were compared)'],
  );
  const without = await run('site-crawl.mjs', ['--redirects', list]);
  assert.equal(without.code, 2);
  assert.match(without.stderr, /--at/);
});

const GERMAN =
  '<link rel="alternate" hreflang="en" href="ORIGIN/contact"><link rel="alternate" hreflang="de" href="ORIGIN/kontakt"></head>';
const twoLanguages = () => {
  const site = healthy();
  site['/contact'] = site['/contact']
    .replace('</head>', GERMAN)
    .replace('</h1>', '</h1><a href="/kontakt?sort=name">Deutsch</a> <a href="/kontakt">DE</a>');
  site['/kontakt'] = page({ title: 'Kontakt', path: '/kontakt', head: GERMAN.replace('</head>', '') });
  site['/kontakt?sort=name'] = site['/kontakt'];
  return site;
};

test('a page with a parameter names the clean one as canonical: no fault in hreflang', async (t) => {
  assert.deepEqual((await crawl(twoLanguages(), t)).bad, []);
});

test('a German page that names the English one as canonical is a fault', async (t) => {
  const site = twoLanguages();
  site['/kontakt'] = site['/kontakt'].replace('rel="canonical" href="ORIGIN/kontakt"', 'rel="canonical" href="ORIGIN/contact"');
  delete site['/kontakt?sort=name'];
  site['/contact'] = site['/contact'].replace('<a href="/kontakt?sort=name">Deutsch</a>', '');
  assert.deepEqual((await crawl(site, t)).bad, ['fail: canonical names another language']);
});

test('addresses in Hindi are one address, whichever way they are written', async (t) => {
  const site = healthy();
  const small = encodeURI('/रोटी').toLowerCase();
  site[encodeURI('/रोटी')] = site[small] = page({ title: 'Roti', path: small });
  site['/sitemap.xml'] = site['/sitemap.xml'].replace('</urlset>', `<url><loc>ORIGIN${small}</loc></url></urlset>`);
  site['/contact'] = site['/contact'].replace('</h1>', '</h1><a href="/रोटी">Roti</a>');
  assert.deepEqual((await crawl(site, t)).bad, []);
});

test('every product of a shop with ?id= is read when the sitemap names it', async (t) => {
  const site = healthy();
  const ids = Array.from({ length: 40 }, (_, i) => `/product.php?id=${i + 1}`);
  for (const [i, at] of ids.entries())
    site[at] = page({ title: `Product ${i}`, path: at, head: i > 34 ? '<meta name="robots" content="noindex">' : '' });
  site['/sitemap.xml'] = sitemap('/', '/breads/', '/contact', ...GRAINS.map((g) => `/breads/${g}`), ...ids);
  site['/contact'] = site['/contact'].replace('</h1>', `</h1>${ids.map((at) => `<a href="${at}">${at}</a>`).join('')}`);
  const { bad, complete } = await crawl(site, t);
  assert.deepEqual(bad, ['fail: sitemap and noindex contradict']);
  assert.equal(complete, true);
});

test('the start address is gone, or a loop: a fault, not a clean result', async (t) => {
  const { bad, code } = await crawl({ '/robots.txt': 'User-agent: *\nDisallow:\n' }, t);
  assert.ok(bad.includes('fail: the start address is no page'));
  assert.equal(code, 1);
  const { origin } = await serve({ '/': { status: 301, headers: { location: '/' } } }, t);
  const loop = await run('site-crawl.mjs', [origin]);
  assert.equal(loop.code, 1);
  assert.match(loop.stdout, /FAIL.*never arrives/);
});

test('what was not read is said: refusals, and a robots.txt that knows only Google', async (t) => {
  const refused = healthy();
  for (const g of GRAINS) refused[`/breads/${g}`] = { status: 403, body: 'no' };
  const one = await crawl(refused, t);
  assert.equal(one.code, 3);
  assert.deepEqual(one.gaps, ['5 pages gave no answer']);
  const closed = {
    ...healthy(),
    '/robots.txt': 'User-agent: Googlebot\nAllow: /\n\nUser-agent: *\nDisallow: /\n\nSitemap: ORIGIN/sitemap.xml\n',
  };
  const two = await crawl(closed, t);
  assert.equal(two.code, 2);
  assert.match(two.gaps.join(), /closes 8 addresses to this script/);
});

test('log-in pages do not stop the crawl', async (t) => {
  const site = healthy();
  const doors = [1, 2, 3, 4, 5, 6, 7].map((n) => `/members/${n}`);
  for (const at of doors) site[at] = { status: 401, body: 'who are you' };
  site['/contact'] = site['/contact'].replace('</h1>', `</h1>${doors.map((at) => `<a href="${at}">${at}</a>`).join('')}`);
  const { bad, code, find } = await crawl(site, t);
  assert.deepEqual([bad, code], [[], 0]);
  assert.ok(find('behind a log-in'));
});

test('one page that cannot be understood does not end the run', async (t) => {
  const site = healthy();
  site['/contact'] = site['/contact'].replace('<head>', '<head><base href="https://">');
  const { code } = await crawl(site, t);
  assert.ok([0, 3].includes(code), String(code));
});

test('white space before the first line of a sitemap is no fault for Google, and a feed is a sitemap', async (t) => {
  const early = healthy();
  early['/sitemap.xml'] = `\n${early['/sitemap.xml']}`;
  const one = await crawl(early, t);
  assert.deepEqual(one.bad, []);
  assert.ok(one.find('white space before <?xml'));
  const feed = healthy();
  feed['/sitemap.xml'] =
    '<?xml version="1.0"?><rss version="2.0"><channel><link>ORIGIN/</link><item><title>Rye</title><link>ORIGIN/breads/rye</link></item><item><link>ORIGIN/gone</link></item></channel></rss>';
  assert.deepEqual((await crawl(feed, t)).bad, ['fail: sitemap names pages that are gone']);
});

test('compare: an unchanged build on a test host is read as if it were the live site', async (t) => {
  const pages = twoLanguages();
  const live = await serve(pages, t);
  const file = path.join(work, 'live.json');
  assert.equal((await run('site-crawl.mjs', [live.origin, '--delay', '0', '--save', file])).code, 0);
  // The build names the live site in canonical, hreflang and sitemap, as a real build does.
  const built = Object.fromEntries(Object.entries(pages).map(([at, html]) => [at, html.replaceAll('ORIGIN', live.origin)]));
  const copy = await serve(built, t);
  const same = await run('site-crawl.mjs', [copy.origin, '--delay', '0', '--compare', file]);
  assert.match(same.stdout, /PASS \(1\): nothing got worse/);
  assert.equal(same.code, 0);
  assert.ok(live.seen.length && copy.seen.length > 10);
  built['/kontakt'] = built['/kontakt'].replace(/<link rel="alternate" hreflang="en"[^>]*>/, '');
  const broken = await run('site-crawl.mjs', [(await serve(built, t)).origin, '--delay', '0', '--compare', file]);
  assert.equal(broken.code, 1);
});

test('compare: a test host stands for the live site, a new domain does not', () => {
  const live = 'https://www.lindenlane.de';
  assert.equal(standsFor('http://localhost:3000/', live), live);
  assert.equal(standsFor('https://lindenlane-git-main.vercel.app/', live), live);
  assert.equal(standsFor('https://staging.lindenlane.de/', live), live);
  assert.equal(standsFor('https://www.linden-bakery.com/', live), null);
});

test('compare: pages that now redirect, and one dead link that became many', async (t) => {
  const site = healthy();
  site['/contact'] = site['/contact'].replace('</h1>', '</h1><a href="/gone-0">0</a>');
  const { origin } = await serve(site, t);
  const file = path.join(work, 'dead.json');
  await run('site-crawl.mjs', [origin, '--delay', '0', '--save', file]);
  const go = async () => {
    const { code, stdout } = await run('site-crawl.mjs', [origin, '--delay', '0', '--compare', file, '--json']);
    return { code, bad: JSON.parse(stdout).findings.filter((f) => ['fail', 'look'].includes(f.state)) };
  };
  assert.deepEqual(await go(), { code: 0, bad: [] });
  site['/contact'] = site['/contact'].replace('</h1>', `</h1>${[1, 2, 3].map((n) => `<a href="/gone-${n}">${n}</a>`).join('')}`);
  site['/breads/rye'] = { status: 302, headers: { location: '/' } };
  site['/breads/oat'] = { status: 301, headers: { location: '/breads/spelt' } };
  const { code, bad } = await go();
  assert.equal(code, 1);
  assert.deepEqual(
    bad.map((f) => `${f.state}: ${f.rule}: ${f.what.split(' ')[0]}`),
    ['fail: more: links to pages that are gone: 3', 'fail: pages now go to the start page: 1', 'look: pages now redirect: 1'],
  );
});

test('a crawl of a local build that names the live site has no false alarm, and still finds what is wrong in it', async (t) => {
  const live = 'https://www.lindenlane.de';
  const built = Object.fromEntries(Object.entries(healthy()).map(([at, html]) => [at, html.replaceAll('ORIGIN', live)]));
  const good = await crawl(built, t);
  assert.deepEqual([good.bad, good.code, good.origin], [[], 0, live]);
  built['/contact'] = built['/contact'].replace(`${live}/contact`, 'http://localhost:3000/contact');
  assert.deepEqual((await crawl(built, t)).bad, ['fail: canonical to a test host']);
});

// December 2026: a page looked complete in the browser and sent a fifth of its text. Only page-check saw it, and nobody ran it there.
// prettier-ignore
const LATER = [
  ['React left a part to the browser', '<!--$!--><template></template><!--/$-->'],
  ['a part was still loading', '<!--$?--><template id="B:0"></template><p>Wait</p><!--/$-->'],
  ['an Astro island only for the browser', '<astro-island uid="1" client="only"></astro-island>'],
  ['an empty box for an app', '<div id="root"></div>'],
  ['a placeholder', '<div class="card card-skeleton"></div>'],
];
for (const [name, sign] of LATER)
  test(`parts drawn only in the browser: ${name}`, async (t) => {
    const site = healthy();
    for (const g of ['rye', 'wheat', 'oat']) site[`/breads/${g}`] = site[`/breads/${g}`].replace('</h1>', `</h1>${sign}`);
    const r = await crawl(site, t);
    assert.deepEqual(r.bad, ['look: parts drawn only in the browser']);
    const found = r.find('parts drawn only in the browser');
    assert.match(found.what, /^3 pages .*Run page-check on these/);
    assert.match(found.evidence[0], /^\/breads\/\*  3 pages/);
  });
test('no part is missing: a long page, a late part that was sent, a sign in a script or beside the main part, a page that is kept out', async (t) => {
  const site = healthy();
  const long = `<p>${WORDS.repeat(8)}</p>`;
  site['/breads/rye'] = site['/breads/rye'].replace('</h1>', `</h1><!--$!--><template></template><!--/$-->${long}`);
  site['/breads/oat'] = site['/breads/oat']
    .replace('<h1>', '<main><h1>')
    .replace('</body>', `<!--$?--><template id="B:0"></template><!--/$--></main><div hidden id="S:0">${long}</div></body>`);
  site['/breads/spelt'] = site['/breads/spelt'].replace('</body>', '<script>const x = "<!--$!-->"</script></body>');
  site['/breads/wheat'] = site['/breads/wheat']
    .replace('<h1>', '<!--$!--><template></template><!--/$--><main><h1>')
    .replace('</body>', '</main><!--$?--><template id="B:1"></template><!--/$--></body>');
  site['/thanks'] = site['/thanks'].replace('</h1>', '</h1><div aria-busy="true"></div>');
  assert.deepEqual((await crawl(site, t)).bad, []);
});

test('titles that are only initials or a code, by kind of page', async (t) => {
  const site = healthy();
  const name = (path, title) => (site[path] = site[path].replace(/<title>.*?<\/title>/, `<title>${title} | Linden Lane</title>`));
  name('/breads/rye', 'BBA');
  name('/breads/wheat', 'B.Sc.');
  name('/breads/oat', 'HX-200');
  name('/breads/spelt', 'BBA: Bachelor of Business Administration');
  name('/breads/barley', 'Barley bread');
  name('/contact', 'FAQ');
  const r = await crawl(site, t);
  assert.deepEqual(r.bad, ['look: title has only initials or a code']);
  assert.match(r.find('title has only initials or a code').evidence[0], /^\/breads\/\*  3 pages/);
});

test('years in titles are listed, and are no fault', async (t) => {
  const site = healthy();
  assert.equal((await crawl(healthy(), t)).find('a year in the title'), undefined);
  site['/breads/rye'] = site['/breads/rye'].replace('<title>', '<title>Prices 2025: ');
  site['/breads/oat'] = site['/breads/oat'].replace('<title>', '<title>Prices 2025: ');
  site['/contact'] = site['/contact'].replace('<title>', '<title>Order 2,026 or +49 2026/77: ');
  const r = await crawl(site, t);
  assert.deepEqual(r.bad, []);
  assert.deepEqual(r.find('a year in the title').evidence, [`2025: 2 pages, for example ${r.origin}/breads/rye`]);
});
