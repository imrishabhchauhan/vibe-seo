// The readers: HTML, sitemaps, hreflang values, robots tags.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  bytesBefore,
  countWords,
  hreflangProblem,
  isNoindex,
  leftover,
  parseSitemap,
  readHtml,
  robotsRules,
  safeUrl,
  say,
} from '../skills/vibe-seo/scripts/lib.mjs';

const where = (html) => readHtml(html).links.find((l) => l.rel.includes('canonical'))?.where;
const CANON = '<link rel=canonical href="https://example.com/">';

// Where a browser ends <head>. Checked against Chrome.
// prettier-ignore
const HEADS = [
  ['a normal page', `<!doctype html><html><head><title>A</title>${CANON}</head><body></body></html>`, 'head'],
  ['no head tag at all', `<!doctype html><title>A</title>${CANON}<p>Text`, 'head'],
  ['an img before it', `<head><img src=x>${CANON}</head>`, 'body'],
  ['a div before it', `<head><div></div>${CANON}</head>`, 'body'],
  ['an iframe before it', `<head><iframe></iframe>${CANON}</head>`, 'body'],
  ['text before it', `<head>oops ${CANON}</head>`, 'body'],
  ['a script with tags in it', `<head><script>var a = "<div>"</script>${CANON}</head>`, 'head'],
  ['a noscript with a style before it', `<head><noscript><style>a{}</style></noscript>${CANON}</head>`, 'head'],
  ['a template before it', `<head><template><div>x</div></template>${CANON}</head>`, 'head'],
  ['a comment with tags before it', `<head><!-- <body><div> -->${CANON}</head>`, 'head'],
  ['the body', `<head></head><body>${CANON}</body>`, 'body'],
];
for (const [name, html, expected] of HEADS) test(`head: ${name}`, () => assert.equal(where(html), expected));

test('a title inside an svg is no page title', () =>
  assert.deepEqual(
    readHtml('<title>A</title><body><svg><title>Icon</title></svg>').titles.map((t) => t.text),
    ['A'],
  ));
test('text leaves out scripts, styles and templates', () =>
  assert.equal(
    readHtml('<body><script>var a</script><style>b{}</style><template>c</template><p>One</p><p>two &amp; three</p>').text,
    'One two & three',
  ));
test('attributes without quotes, in single quotes and in capitals', () =>
  assert.deepEqual(
    readHtml("<body><A HREF=/a>x</A><a href='/b?c=1&amp;d=2'>y</a>").anchors.map((a) => a.href),
    ['/a', '/b?c=1&d=2'],
  ));
test('a > inside an attribute does not end the tag', () =>
  assert.equal(readHtml('<body><a title="a > b" href="/c">x</a>').anchors[0].href, '/c'));
test('the name of an image link is its alt', () =>
  assert.equal(readHtml('<body><a href=/a><img alt="Our bread"></a>').anchors[0].text, 'Our bread'));
test('counts words in scripts without spaces', () => assert.ok(countWords('東京でおいしいパンを買う') > 3));
test('counts bytes, not letters', () => assert.equal(bytesBefore('हाँx', 3), 9));

// prettier-ignore
const LANGUAGE = [['en', true], ['en-GB', true], ['en-gb', true], ['de-AT', true], ['zh-Hant', true], ['zh-Hant-TW', true], ['x-default', true], ['hi-IN', true], ['en-UK', false], ['us', false], ['uk', true], ['eng', false], ['en-EU', false], ['es-419', false], ['en_US', false], ['jp', false]];
for (const [value, good] of LANGUAGE) test(`hreflang ${value}`, () => assert.equal(!hreflangProblem(value), good));

test('sitemap: a bare & breaks the file', () =>
  assert.match(parseSitemap('<urlset><url><loc>https://e.com/?a=1&b=2</loc></url></urlset>').problems.join(), /&amp;/));
test('sitemap: escaped, CDATA, namespace and image parts are fine', () => {
  const s = parseSitemap(
    '<?xml version="1.0"?><!-- a & b --><s:urlset xmlns:s="x"><s:url><s:loc>https://e.com/?a=1&amp;b=2</s:loc></s:url><s:url><s:loc><![CDATA[https://e.com/c?x&y]]></s:loc></s:url></s:urlset>',
  );
  assert.deepEqual([s.problems, s.entries.map((e) => e.loc)], [[], ['https://e.com/?a=1&b=2', 'https://e.com/c?x&y']]);
});
test('sitemap: the address of an image is not a page', () =>
  assert.deepEqual(
    parseSitemap(
      '<urlset><url><image:image><image:loc>https://e.com/i.jpg</image:loc></image:image><loc>https://e.com/a</loc></url></urlset>',
    ).entries.map((e) => e.loc),
    ['https://e.com/a'],
  ));
test('sitemap: a list of addresses as text', () => assert.equal(parseSitemap('https://e.com/a\nhttps://e.com/b\n').entries.length, 2));
test('sitemap: a list without entries may be one tag, and a file that was cut off is still broken', () => {
  const NEWS =
    '<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9"';
  for (const whole of [
    `${NEWS}/>`,
    `${NEWS} />\n`,
    '<urlset/>',
    '<sitemapindex/>',
    '<s:urlset xmlns:s="http://www.sitemaps.org/schemas/sitemap/0.9"/>',
  ])
    assert.deepEqual([parseSitemap(whole).problems, parseSitemap(whole).entries], [[], []], whole);
  assert.deepEqual([parseSitemap('<urlset/>').kind, parseSitemap('<sitemapindex/>').kind], ['urls', 'index']);
  for (const cut of [`${NEWS}>`, '<urlset><url><loc>https://e.com/</loc></url>', '<urlset><url/>'])
    assert.match(parseSitemap(cut).problems.join(), /ends before/, cut);
});
test('sitemap: HTML is no sitemap', () => assert.equal(parseSitemap('<!doctype html><html><body>App</body></html>').kind, null));
test('sitemap: a file that was cut off', () =>
  assert.match(parseSitemap('<urlset><url><loc>https://e.com/a</loc></url>').problems.join(), /ends before/));

const tag = (html, headers) => Boolean(isNoindex(robotsRules(readHtml(html), headers)));
// prettier-ignore
const TAGS = [
  ['meta robots', '<meta name=robots content="noindex, follow">', [], true],
  ['none', '<meta name=robots content=none>', [], true],
  ['only for another bot', '<meta name=bingbot content=noindex>', [], false],
  ['for Googlebot', '<meta name=googlebot content=noindex>', [], true],
  ['in the body it counts too', '<body><meta name=robots content=noindex>', [], true],
  ['HTTP header', '', ['noindex'], true],
  ['HTTP header with the name of a bot', '', ['otherbot: noindex, nofollow'], false],
  ['HTTP header with a date', '', ['unavailable_after: 25 Jun 2030 15:00:00 GMT'], false],
  ['max-snippet in a header is no bot name', '', ['max-snippet: 20, noindex'], true],
  ['noindex-like text', '<meta name=robots content="max-image-preview:large">', [], false],
];
for (const [name, html, headers, expected] of TAGS) test(`noindex: ${name}`, () => assert.equal(tag(html, headers), expected));

// prettier-ignore
const HOSTS = [['https://staging.example-shop.com/', true], ['https://my-app.vercel.app/', true], ['http://localhost:3000/', true], ['https://preview-12.shop.de/', true], ['https://test-prep.com/', false], ['https://stagecoach.com/', false], ['https://www.shop.de/', false], ['https://cdn.shop.de/', false], ['https://localfood.org/', false]];
for (const [url, expected] of HOSTS) test(`test host: ${url}`, () => assert.equal(Boolean(leftover(url, 'https://shop.de/')), expected));
test('a page on a preview host may name itself', () =>
  assert.equal(leftover('https://my-app.vercel.app/a', 'https://my-app.vercel.app/a'), false));
test('reports hide secrets in addresses', () =>
  assert.equal(safeUrl('https://a:b@e.com/?token=abc&q=1'), 'https://e.com/?token=hidden&q=1'));

test('text of a page cannot steer the terminal or turn the reading order', (t) => {
  const lines = [];
  t.mock.method(console, 'log', (line) => lines.push(line));
  say('\u001b[2J\u001b]0;x\u0007Rye\u202e bread\u009b1m\u0085 हिन्दी नमस्‍ते\n  next\tcell');
  assert.deepEqual(lines, ['[2J]0;xRye bread1m हिन्दी नमस्‍ते\n  next\tcell']);
});

// A browser starts a quoted value only directly after "=". Checked against Chrome.
// prettier-ignore
const ODD_TAGS = [
  ['a quote mark in an alt text', '<body><a href="/a"><img alt="Pan 15" wide" src="/x.jpg"></a><a href="/b">b</a>', ['/a', '/b']],
  ['a value without quotes that holds =', '<body><a href=/item.php?id=5&x=1>a</a>', ['/item.php?id=5&x=1']],
  ['no space between two attributes', '<body><a class="x"href="/a"title=y>a</a>', ['/a']],
  ['a > as the first letter of a value', '<body><a href=>a</a><a href="/b">b</a>', ['', '/b']],
  ['the first of two equal names counts', '<body><a href="/a" href="/b">a</a>', ['/a']],
  ['a quote that never ends takes the rest', '<body><a href="/a">a</a><a href="/b>b</a><p>text</p>', ['/a']],
];
for (const [name, html, hrefs] of ODD_TAGS)
  test(`tag: ${name}`, () =>
    assert.deepEqual(
      readHtml(html).anchors.map((a) => a.href),
      hrefs,
    ));
test('sitemap: feeds count, an entry can have several links', () => {
  const atom =
    '<feed xmlns="http://www.w3.org/2005/Atom"><link href="https://e.com/"/><entry><link rel="self" href="https://e.com/x.xml"/><link href="https://e.com/a?b=1&amp;c=2"/></entry></feed>';
  assert.deepEqual([parseSitemap(atom).kind, parseSitemap(atom).entries], ['feed', [{ loc: 'https://e.com/a?b=1&c=2' }]]);
});
