// One page: every planted fault is found, and nothing that is fine is called a fault.
import assert from 'node:assert/strict';
import { writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { checkHtml } from '../skills/vibe-seo/scripts/page-check.mjs';
import { run } from './helpers/run.mjs';
import { WORDS, page, serve } from './helpers/site.mjs';

const HERE = 'https://www.lindenlane.de/bread';
const read = (html, url = HERE, more = {}) =>
  checkHtml({ url, html: html.replaceAll('ORIGIN', new URL(url).origin), ...more }).findings.filter(
    (f) => f.state === 'fail' || f.state === 'look',
  );
const p = (o) => page({ path: '/bread', ...o });
const ld = (value) =>
  `<script type="application/ld+json">${typeof value === 'string' ? value : JSON.stringify({ '@context': 'https://schema.org', ...value })}</script>`;
const own = '<link rel="canonical" href="ORIGIN/bread">';
const lang = (...list) => list.map(([code, href]) => `<link rel="alternate" hreflang="${code}" href="${href}">`).join('');

// name, html, state, rule, more
// prettier-ignore
const FAULTS = [
  ['noindex', p({ head: '<meta name="robots" content="noindex">' }), 'look', 'noindex'],
  ['noindex in the header', p(), 'look', 'noindex', { robotsTags: ['noindex'] }],
  ['noindex for Bing only', p({ head: '<meta name="bingbot" content="noindex">' }), 'look', 'noindex for Bing'],
  ['nosnippet', p({ head: '<meta name="robots" content="nosnippet">' }), 'look', 'no snippet'],
  ['noarchive as a wall against AI', p({ head: '<meta name="robots" content="noarchive">' }), 'look', 'noarchive'],
  ['canonical in the body', p({ canonical: '', body: `${own}<h1>Bread</h1><p>${WORDS}</p><a href="/">Start</a>` }), 'fail', 'canonical outside the head'],
  ['Next.js streams the canonical into the body', p({ canonical: '', body: `<h1>Bread</h1><p>${WORDS}</p><a href="/">Start</a><script>self.__next_f=[]</script><div hidden>${own}</div>` }), 'look', 'canonical streamed into the body'],
  ['vinext streams the canonical into the body', p({ canonical: '', body: `<h1>Bread</h1><p>${WORDS}</p><a href="/">Start</a><link data-vinext-streamed-icon="1" rel="icon" href="/i.png">${own}` }), 'look', 'canonical streamed into the body'],
  ['Next.js, but an img in the head pushes the canonical out', p({ canonical: `<img src="/pixel.gif">${own}`, body: `<h1>Bread</h1><p>${WORDS}</p><a href="/">Start</a><script>self.__next_f=[]</script>` }), 'fail', 'canonical outside the head'],
  ['an img in the head pushes the canonical out', p({ canonical: `<img src="/pixel.gif">${own}` }), 'fail', 'canonical outside the head'],
  ['two canonicals', p({ canonical: `${own}<link rel="canonical" href="ORIGIN/other">` }), 'fail', 'several canonicals'],
  ['canonical in the header differs', p(), 'fail', 'several canonicals', { headers: { link: '<https://www.lindenlane.de/other>; rel="canonical"' } }],
  ['canonical to a preview host', p({ canonical: '<link rel="canonical" href="https://lindenlane.vercel.app/bread">' }), 'fail', 'canonical to a test host'],
  ['canonical to the home page', p({ canonical: '<link rel="canonical" href="ORIGIN/">' }), 'look', 'canonical is another page'],
  ['canonical with a #', p({ canonical: '<link rel="canonical" href="ORIGIN/bread#top">' }), 'fail', 'canonical with a #'],
  ['no title', p().replace(/<title>.*?<\/title>/, ''), 'fail', 'no title'],
  ['title of the template', p({ title: 'Create Next App' }), 'fail', 'title of the template'],
  ['title says nothing', p({ title: 'Home' }), 'look', 'title says nothing'],
  ['two titles', p({ head: '<title>Second</title>' }), 'fail', 'several titles'],
  ['an app that draws itself later', '<!doctype html><html><head><title>Linden Lane bread</title></head><body><div id="root"></div><script src="/a.js"></script></body></html>', 'look', 'almost no text in the HTML'],
  ['menu without links', p({ body: `<h1>Bread</h1><p>${WORDS}</p><a href="/x">x</a><span onclick="navigate('/a')">Cakes</span>` }), 'look', 'links that are no links'],
  ['a page of 2.4 MB', p({ body: `<h1>Bread</h1><p>${WORDS}</p><a href="/">Start</a><script>${'x'.repeat(2_400_000)}</script>` }), 'fail', 'larger than Google reads'],
  ['hreflang en-UK', p({ head: lang(['de', 'ORIGIN/bread'], ['en-UK', 'ORIGIN/en/bread']) }), 'fail', 'hreflang code'],
  ['hreflang without itself', p({ head: lang(['en', 'ORIGIN/en/bread'], ['fr', 'ORIGIN/fr/bread']) }), 'fail', 'hreflang without this page'],
  ['hreflang with a short address', p({ head: lang(['de', '/bread'], ['en', '/en/bread']) }), 'fail', 'hreflang address'],
  ['share picture on localhost', p({ head: '<meta property="og:image" content="http://localhost:3000/og.png">' }), 'fail', 'address of a test host'],
  ['meta refresh', p({ head: '<meta http-equiv="refresh" content="0; url=/new">' }), 'look', 'forwards by meta refresh'],
  ['JSON-LD with a comma too many', p({ head: ld('{"@type":"Product","name":"Rye",}') }), 'fail', 'JSON-LD does not parse'],
  ['a product without price, review or rating', p({ head: ld({ '@type': 'Product', name: 'Rye' }) }), 'look', 'markup lacks a field'],
  ['a price that nobody sees', p({ head: ld({ '@type': 'Product', name: 'Rye', offers: { '@type': 'Offer', price: '7.80', priceCurrency: 'EUR' } }) }), 'look', 'price is not on the page'],
  ['stars for the own bakery', p({ head: ld({ '@type': 'Bakery', name: 'Linden Lane', aggregateRating: { '@type': 'AggregateRating', ratingValue: 5, reviewCount: 9 } }) }), 'look', 'stars for yourself'],
  ['a canonical without https://', p({ canonical: '<link rel="canonical" href="www.lindenlane.de/bread">' }), 'fail', 'canonical without https://'],
  ['a header with an address that is none', p({ canonical: '' }), 'fail', 'canonical cannot be read', { headers: { link: '<https://>; rel="canonical"' } }],
  ['a German page whose canonical is the English one', p({ canonical: '<link rel="canonical" href="ORIGIN/en/bread">', head: lang(['de', 'ORIGIN/bread'], ['en', 'ORIGIN/en/bread']) }), 'fail', 'canonical names another language'],
  ['a share picture on a preview host', p({ head: '<meta property="og:image" content="https://preview.redd.it/a.png">' }), 'look', 'share picture on a test host'],
  ['a share picture on the own test host', p({ head: '<meta property="og:image" content="https://staging.lindenlane.de/a.png">' }), 'fail', 'address of a test host'],
  ['two headers in one line', p(), 'look', 'noindex', { robotsTags: ['noarchive, googlebot: noindex'] }],
  ['a last day with a zone that JavaScript does not know', p(), 'fail', 'unavailable_after has passed', { robotsTags: ['unavailable_after: 25 Jun 2024 15:00:00 CET'] }],
  ['a hidden mark in the head ends it', p({ canonical: `\uFEFF${own}` }), 'fail', 'canonical outside the head'],
  ['a job that is over', p({ head: ld({ '@type': 'JobPosting', title: 'Baker', description: 'x', datePosted: '2024-01-01', validThrough: '2024-03-01', hiringOrganization: 'Linden Lane', jobLocation: { '@type': 'Place' } }) }), 'look', 'date in the past'],
];
for (const [name, html, state, rule, more] of FAULTS)
  test(`finds: ${name}`, () => {
    const found = read(html, HERE, more);
    assert.ok(
      found.some((f) => f.state === state && f.rule === rule),
      `got ${JSON.stringify(found.map((f) => [f.state, f.rule]))}`,
    );
  });

// Things that many checkers call a fault. None of them is one.
// prettier-ignore
const FINE = [
  ['a normal page', p()],
  ['a title of 120 letters', p({ title: 'Bread from Linden Lane, baked every night from local wheat, rye and spelt, with the prices and the hours of all three shops' })],
  ['a title of one word', p({ title: 'Bread' })],
  ['no description', p().replace(/<meta name="description"[^>]*>/, '')],
  ['a description of 300 letters', p({ head: '' }).replace(/content="About[^"]*"/, `content="${'bread '.repeat(50)}"`)],
  ['no h1', p({ body: `<h2>Bread</h2><p>${WORDS}</p><a href="/">Start</a>` })],
  ['three h1', p({ body: `<h1>Rye</h1><h1>Wheat</h1><h1>Spelt</h1><p>${WORDS}</p><a href="/">Start</a>` })],
  ['a level of headings left out', p({ body: `<h1>Bread</h1><h4>Rye</h4><p>${WORDS}</p><a href="/">Start</a>` })],
  ['a short page with an answer', p({ body: '<h1>Open today?</h1><p>Yes, until two.</p><a href="/">Start</a>' })],
  ['no canonical', p({ canonical: '' })],
  ['a relative canonical', p({ canonical: '<link rel="canonical" href="/bread">' })],
  ['the same canonical twice', p({ canonical: own + own })],
  ['the same canonical in the header', p(), { headers: { link: '<https://www.lindenlane.de/bread>; rel="canonical"' } }],
  ['a canonical for print media beside it', p({ head: '<link rel="alternate" media="print" href="ORIGIN/bread?print">' })],
  ['no language on the html tag', p().replace(' lang="en"', '')],
  ['no JSON-LD at all', p()],
  ['FAQ markup that is still there', p({ head: ld({ '@type': 'FAQPage', mainEntity: [] }) })],
  ['no meta keywords', p()],
  ['meta keywords', p({ head: '<meta name="keywords" content="bread, rye">' })],
  ['an image without alt', p({ body: `<h1>Bread</h1><img src="/a.jpg"><p>${WORDS}</p><a href="/">Start</a>` })],
  ['index, follow', p({ head: '<meta name="robots" content="index, follow, max-image-preview:large">' })],
  ['a snippet limit', p({ head: '<meta name="robots" content="max-snippet:160">' })],
  ['ai-training off for Bing', p({ head: '<meta name="bingbot" content="noarchive, ai-grounding:disallow, ai-training:disallow">' })],
  ['a last day that is still to come', p({ head: '<meta name="robots" content="unavailable_after: 2099-01-01">' })],
  ['noindex for another bot only', p({ head: '<meta name="otherbot" content="noindex">' })],
  ['a header that expires the page later', p(), { robotsTags: ['unavailable_after: 25 Jun 2030 15:00:00 GMT'] }],
  ['a tracking script in the head', p({ head: '<script>(function(){document.write("<img>")})()</script><noscript><style>.a{}</style></noscript>' })],
  ['hreflang, complete', p({ head: lang(['de', 'ORIGIN/bread'], ['en-GB', 'ORIGIN/en/bread'], ['x-default', 'ORIGIN/en/bread']) })],
  ['hreflang en and en-US to one page', p({ head: lang(['de', 'ORIGIN/bread'], ['en', 'ORIGIN/en/bread'], ['en-US', 'ORIGIN/en/bread']) })],
  ['links with nofollow', p({ body: `<h1>Bread</h1><p>${WORDS}</p><a rel="nofollow" href="https://e.org">x</a>` })],
  ['outgoing links', p({ body: `<h1>Bread</h1><p>${WORDS}</p><a href="https://a.org">a</a><a href="https://b.org">b</a>` })],
  ['a real button', p({ body: `<h1>Bread</h1><p>${WORDS}</p><button onclick="add(3)">Order</button><a href="/">Start</a>` })],
  ['a page of 1.5 MB', p({ body: `<h1>Bread</h1><p>${WORDS}</p><a href="/">Start</a><script>${'x'.repeat(1_500_000)}</script>` })],
  ['a visible price', p({ head: ld({ '@type': 'Product', name: 'Rye', offers: { '@type': 'Offer', price: '7.80', priceCurrency: 'EUR' } }), body: `<h1>Rye</h1><p>7,80 euros</p><p>${WORDS}</p><a href="/">Start</a>` })],
  ['a visible price in Indian writing', p({ head: ld({ '@type': 'Product', name: 'Oven', offers: { '@type': 'Offer', price: 200000, priceCurrency: 'INR' } }), body: `<h1>Oven</h1><p>Rs 2,00,000</p><p>${WORDS}</p><a href="/">Start</a>` })],
  ['a price with a thousands sign', p({ head: ld({ '@type': 'Product', name: 'Oven', offers: { '@type': 'Offer', price: '1299.00', priceCurrency: 'EUR' } }), body: `<h1>Oven</h1><p>1.299,00 euros</p><p>${WORDS}</p><a href="/">Start</a>` })],
  ['a product rating', p({ head: ld({ '@type': 'Product', name: 'Rye', aggregateRating: { '@type': 'AggregateRating', ratingValue: 4.6, reviewCount: 40 } }) })],
  ['a rating of another business', p({ head: ld({ '@type': 'Review', itemReviewed: { '@type': 'Restaurant', name: 'Other' }, reviewRating: { '@type': 'Rating', ratingValue: 4 } }) })],
  ['an organization without stars', p({ head: ld({ '@type': 'Organization', name: 'Linden Lane', url: 'ORIGIN' }) })],
  ['a graph with references', p({ head: ld({ '@graph': [{ '@type': 'WebPage', '@id': '#p', about: { '@id': '#x' } }, { '@type': 'Product', '@id': '#x', name: 'Rye', offers: { '@type': 'AggregateOffer', lowPrice: 3, priceCurrency: 'EUR' } }] }) })],
  ['the site named by its own domain', p({ title: 'Lindenlane' })],
  ['a share picture on another host', p({ head: '<meta property="og:image" content="https://images.ctfassets.net/a.png">' })],
  ['a page with the word staging in the path', p({ head: '<meta property="og:url" content="ORIGIN/staging-an-opera">' })],
  ['an svg with a title', p({ body: `<svg><title>Loaf</title></svg><h1>Bread</h1><p>${WORDS}</p><a href="/">Start</a>` })],
  ['a relative canonical in the header', p(), { headers: { link: '</bread>; rel="canonical"' } }],
  ['the same canonical again in the body', p({ body: `${own}<h1>Bread</h1><p>${WORDS}</p><a href="/">Start</a>` })],
  ['the same title twice', p({ head: '<title>Bread from Linden Lane</title>' })],
  ['a quote mark inside a description', p({ canonical: '' }).replace('</title>', `</title><meta name="keywords" content="A 15" stone"><meta name="author" content='Joe's bread'>${own}`)],
  ['an empty JSON-LD block', p({ head: '<script type="application/ld+json"> </script>' })],
  ['the same address in small percent codes', p({ canonical: '<link rel="canonical" href="ORIGIN/bread%c3%a9">', head: lang(['fr', 'ORIGIN/bread%c3%a9'], ['x-default', 'ORIGIN/bread%C3%A9']) }), {}, 'https://www.lindenlane.de/breadé'],
  ['a price with one digit after the point', p({ head: ld({ '@type': 'Product', name: 'Oven', offers: { '@type': 'Offer', price: 1299.9, priceCurrency: 'EUR' } }), body: `<h1>Oven</h1><p>1.299,90 euros</p><p>${WORDS}</p><a href="/">Start</a>` })],
  ['uppercase tags', p().replace('<title>', '<TITLE>').replace('</title>', '</TITLE>')],
];
for (const [name, html, more, url = HERE] of FINE) test(`leaves alone: ${name}`, () => assert.deepEqual(read(html, url, more), []));

test('a home page may be called Home if the name is in the address', () =>
  assert.deepEqual(read(page({ title: 'Astro' }), 'https://astro.build/'), []));

// ---------- with a server ----------

const check = async (url, ...args) => {
  const { code, stdout, stderr } = await run('page-check.mjs', [url, '--no-browser', '--json', ...args]);
  assert.ok(stdout, stderr);
  const result = JSON.parse(stdout);
  return { code, ...result, has: (state, rule) => result.findings.some((f) => f.state === state && f.rule === rule) };
};

test('a good page on a server: exit code 0', async (t) => {
  const { origin, seen } = await serve({ '/': page(), '/robots.txt': 'User-agent: *\nDisallow: /cart\n' }, t);
  const r = await check(origin);
  assert.equal(r.code, 0);
  assert.deepEqual(
    r.findings.filter((f) => ['fail', 'look'].includes(f.state)),
    [],
  );
  assert.equal(seen[0].headers['accept-language'], undefined, 'Googlebot names no language');
});
test('404 and 500', async (t) => {
  const { origin } = await serve({ '/broken': { status: 500, body: page() }, '/robots.txt': '' }, t);
  assert.ok((await check(`${origin}/gone`)).has('look', 'page is gone'));
  const r = await check(`${origin}/broken`);
  assert.ok(r.has('fail', 'status') && r.code === 1);
});
test('a firewall page is "could not tell", never a finding about the page', async (t) => {
  const { origin } = await serve(
    {
      '/cloudflare': { status: 403, headers: { 'cf-mitigated': 'challenge' }, body: '<title>Just a moment...</title>' },
      '/amazon': { status: 405, headers: { 'x-amzn-waf-action': 'captcha' }, body: '<title>Human?</title>' },
      '/not-ready': { status: 202, body: '<title></title><script>check()</script>' },
    },
    t,
  );
  for (const path of ['/cloudflare', '/amazon', '/not-ready']) {
    const r = await check(origin + path);
    assert.equal(r.code, 2, path);
    assert.deepEqual(r.findings, [], path);
  }
});
test('robots.txt: closed for Google, closed for AI search, down, and with a noindex nobody can see', async (t) => {
  const closed = await serve(
    { '/': page({ head: '<meta name="robots" content="noindex">' }), '/robots.txt': 'User-agent: *\nDisallow: /\n' },
    t,
  );
  const a = await check(closed.origin);
  assert.ok(a.has('look', 'blocked for Google') && a.has('fail', 'noindex that nobody can see'));
  const ai = await serve({ '/': page(), '/robots.txt': 'User-agent: OAI-SearchBot\nDisallow: /\n' }, t);
  assert.ok((await check(ai.origin)).has('look', 'blocked for AI search'));
  const trainers = await serve(
    { '/': page(), '/robots.txt': 'User-agent: GPTBot\nUser-agent: ClaudeBot\nUser-agent: Google-Extended\nDisallow: /\n' },
    t,
  );
  assert.ok(!(await check(trainers.origin)).has('look', 'blocked for AI search'));
  const down = await serve({ '/': page(), '/robots.txt': { status: 503 } }, t);
  assert.ok((await check(down.origin)).has('fail', 'robots.txt is down'));
});
test('canonical target that redirects, is gone or says noindex', async (t) => {
  const to = (path) => page({ canonical: `<link rel="canonical" href="ORIGIN${path}">` });
  const { origin } = await serve(
    {
      '/a': to('/moved'),
      '/b': to('/gone'),
      '/c': to('/hidden'),
      '/d': to('/good'),
      '/moved': { status: 301, headers: { location: '/good' } },
      '/good': page({ path: '/good' }),
      '/hidden': page({ head: '<meta name="robots" content="noindex">' }),
    },
    t,
  );
  for (const path of ['/a', '/b', '/c']) assert.ok((await check(origin + path)).has('fail', 'canonical target'), path);
  assert.ok(!(await check(`${origin}/d`)).has('fail', 'canonical target'));
});
test('a canonical in another language is a fault, but not while the page waits for its translation', async (t) => {
  const both = '<link rel="alternate" hreflang="en" href="ORIGIN/en"><link rel="alternate" hreflang="de" href="ORIGIN/de">';
  const german = '<h1>Brot</h1><p>Wir backen jeden Morgen um vier Uhr Brot aus Roggen und Weizen, der auf den Feldern nebenan wächst.</p>';
  const toEnglish = '<link rel="canonical" href="ORIGIN/en">';
  const of = async (body) => {
    const site = { '/en': page({ path: '/en', head: both }), '/de': page({ canonical: toEnglish, head: both, ...(body && { body }) }) };
    return check(`${(await serve(site, t)).origin}/de`);
  };
  assert.ok((await of(german)).has('fail', 'canonical names another language'));
  const waiting = await of();
  assert.ok(waiting.has('look', 'not translated yet') && !waiting.has('fail', 'canonical names another language'));
});
test('hreflang: a partner that does not link back is found, a country redirect is not judged', async (t) => {
  const alternates = lang(['de', 'ORIGIN/de'], ['en', 'ORIGIN/en'], ['fr', 'ORIGIN/fr']);
  const { origin } = await serve(
    {
      '/de': page({ path: '/de', head: alternates }),
      '/en': page({ path: '/en', head: alternates }),
      '/fr': page({ path: '/fr' }),
      '/x': page({ path: '/x', head: lang(['de', 'ORIGIN/x'], ['en', 'ORIGIN/geo']) }),
      '/geo': { status: 302, headers: { location: '/de' } },
    },
    t,
  );
  const r = await check(`${origin}/de`);
  assert.match(
    JSON.stringify(r.findings.find((f) => f.rule === 'hreflang pairs' && f.state === 'fail')?.evidence),
    /fr .*does not link back/,
  );
  const geo = await check(`${origin}/x`);
  assert.ok(!geo.has('fail', 'hreflang pairs') && geo.has('open', 'hreflang pairs'));
});
test('redirects: a chain and a temporary one', async (t) => {
  const { origin } = await serve(
    {
      '/1': { status: 301, headers: { location: '/2' } },
      '/2': { status: 302, headers: { location: '/3' } },
      '/3': page({ path: '/3' }),
      '/': { status: 307, headers: { location: '/en/' } },
      '/en/': page({ path: '/en/' }),
    },
    t,
  );
  const r = await check(`${origin}/1`);
  assert.ok(r.has('look', 'redirect chain') && r.has('look', 'temporary redirect'));
  const locale = await check(origin);
  assert.ok(locale.has('info', 'sent to a country or language version') && !locale.has('look', 'temporary redirect'));
});

const work = mkdtempSync(path.join(tmpdir(), 'page-check-test-'));
after(() => rmSync(work, { recursive: true, force: true }));
test('after JavaScript: what the scripts add, remove and change', async (t) => {
  const shell = page({
    canonical: '<link rel="canonical" href="ORIGIN/first">',
    head: '<meta name="robots" content="noindex">',
    body: '<div id="root"></div><script src="/a.js"></script>',
  });
  const { origin } = await serve({ '/': shell }, t);
  const file = path.join(work, 'late.html');
  writeFileSync(file, page({ canonical: `<link rel="canonical" href="${origin}/second">` }));
  const r = await check(origin, '--rendered', file);
  for (const rule of ['noindex removed by JavaScript', 'canonical changed by JavaScript']) assert.ok(r.has('fail', rule), rule);
  assert.ok(r.has('look', 'text needs JavaScript'));
});
test('redirects: a loop is a fault, letters of another script and a # in the address are not', async (t) => {
  const { origin } = await serve(
    {
      '/a': { status: 302, headers: { location: '/b' } },
      '/b': { status: 302, headers: { location: '/a' } },
      // A server that sends the letters as UTF-8, as many do.
      '/r': { status: 301, headers: { location: Buffer.from('/रोटी#top').toString('latin1') } },
      [encodeURI('/रोटी')]: page({
        title: 'Roti',
        path: encodeURI('/रोटी'),
        head: lang(['hi', `ORIGIN${encodeURI('/रोटी')}`], ['en', 'ORIGIN/roti']),
      }),
      '/roti': page({ title: 'Roti in English', path: '/roti', head: lang(['hi', `ORIGIN${encodeURI('/रोटी')}`], ['en', 'ORIGIN/roti']) }),
    },
    t,
  );
  const loop = await check(`${origin}/a`);
  assert.ok(loop.code === 1 && loop.has('fail', 'the redirects never end'));
  const letters = await check(`${origin}/r`);
  assert.deepEqual([letters.code, letters.status], [0, 200]);
  assert.ok(letters.has('pass', 'hreflang pairs') && letters.has('pass', 'canonical is this page'));
});
test('a page in UTF-16', async (t) => {
  const html = page().replaceAll('ORIGIN', 'https://e.com').replace('<meta charset="utf-8">', '');
  const { origin } = await serve({ '/': { headers: { 'content-type': 'text/html' }, body: Buffer.from(`\uFEFF${html}`, 'utf16le') } }, t);
  assert.equal((await check(origin)).title, 'Bread from Linden Lane');
});
test('a wrong call: exit code 2 and the usage', async () => {
  const { code, stderr } = await run('page-check.mjs', []);
  assert.equal(code, 2);
  assert.match(stderr, /Usage/);
});
test('a build on localhost that names the live site is read as if it stood there', async (t) => {
  const head = lang(['de', 'https://www.lindenlane.de/brot'], ['en', 'https://www.lindenlane.de/en/bread']);
  const own = (at) => `<link rel="canonical" href="https://www.lindenlane.de${at}">`;
  const { origin, seen } = await serve(
    {
      '/brot': page({ title: 'Brot', canonical: own('/brot'), head }),
      '/en/bread': page({ title: 'Bread', canonical: own('/en/bread'), head }),
      '/forgotten': page({ title: 'Forgotten', canonical: '<link rel="canonical" href="http://localhost:3000/forgotten">' }),
    },
    t,
  );
  const r = await check(`${origin}/brot`);
  assert.equal(r.url, 'https://www.lindenlane.de/brot');
  assert.ok(r.has('info', 'a test copy') && r.has('pass', 'canonical is this page') && r.has('pass', 'hreflang pairs'));
  assert.ok(
    seen.some((x) => x.path === '/en/bread'),
    'the partner is read on the copy, not on the live site',
  );
  // A localhost address inside the canonical is still a fault.
  assert.ok((await check(`${origin}/forgotten`, '--url', 'https://www.lindenlane.de/forgotten')).has('fail', 'canonical to a test host'));
});
