import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { checkLinks, readList } from '../skills/vibe-seo/scripts/link-check.mjs';
import { isPrivate, safeText } from '../skills/vibe-seo/scripts/lib.mjs';
import { nameTest } from '../skills/vibe-seo/scripts/lib-tables.mjs';
import { run } from './helpers/run.mjs';
import { page, serve } from './helpers/site.mjs';

const work = mkdtempSync(path.join(tmpdir(), 'link-check-test-'));
after(() => rmSync(work, { recursive: true, force: true }));

/** The internet in memory: an address maps to HTML, or to { status, headers, body }. */
const web =
  (pages, seen = []) =>
  async (url) => {
    seen.push(url);
    const x = pages[url] ?? { status: 404 };
    const { status = 200, headers = {}, body = '' } = typeof x === 'string' ? { body: x } : x;
    return {
      url: x.end ?? url,
      status,
      headers: { 'content-type': 'text/html', ...headers },
      robotsTags: headers.robots ? [headers.robots] : [],
      body: Buffer.from(body),
      hops: [],
      error: x.error ?? null,
    };
  };
const html = (body, head = '') => `<!doctype html><html><head><title>x</title>${head}</head><body>${body}</body></html>`;
async function check(pages, options = {}) {
  const from = Object.keys(pages).filter((url) => !url.includes('fixwell.example'));
  const result = await checkLinks(options.pages ?? from, {
    to: 'fixwell.example',
    open: web({ 'https://fixwell.example/': html('hi'), ...pages }),
    ...options,
  });
  return { ...result, rule: (name) => result.findings.find((f) => f.rule === name) };
}
const link = (rel = '', to = 'https://www.fixwell.example/', words = 'Fixwell') =>
  html(`<p>Try <a href="${to}"${rel ? ` rel="${rel}"` : ''}>${words}</a></p>`);

test('the kind of each link', async () => {
  const r = await check({
    'https://a.example/': link(),
    'https://b.example/': link('noopener nofollow'),
    'https://c.example/': link('sponsored'),
    'https://www.fixwell.example/': html('home'),
  });
  assert.deepEqual(r.rule('links found').evidence, [
    'plain, a search engine may count it: 1 page',
    'rel="nofollow": 1 page',
    'rel="sponsored": 1 page',
  ]);
  assert.equal(r.findings.length, 1);
});
test('after a move: links to the old domain count too, and the report names them', async () => {
  const pages = {
    'https://a.example/': link(),
    'https://b.example/': link('', 'https://www.fixwell-old.example/prices'),
    'https://c.example/': link('', 'https://fixwell-old.example/gone'),
    'https://d.example/': html('We like Fixwell.'),
    'https://www.fixwell.example/': html('home'),
    'https://e.example/': link('', 'https://fixwell-old.example/about'),
    'https://www.fixwell-old.example/prices': { body: html('prices'), end: 'https://fixwell.example/prices' },
    'https://fixwell-old.example/about': html('about'),
  };
  const from = ['a', 'b', 'c', 'd', 'e'].map((x) => `https://${x}.example/`);
  const both = await check(pages, { pages: from, to: 'fixwell.example, fixwell-old.example', name: 'Fixwell' });
  assert.match(both.rule('links found').what, /^on 4 of 5 pages/);
  assert.deepEqual(both.rule('links that still name an old domain').evidence, [
    'https://b.example/: https://www.fixwell-old.example/prices',
  ]);
  assert.match(both.rule('links that still name an old domain').what, /^1 address\. A redirect leads to fixwell\.example\./);
  assert.deepEqual(both.rule('the other domain answers by itself').evidence, ['https://e.example/: https://fixwell-old.example/about']);
  assert.equal(both.rule('links that end nowhere').evidence.length, 1);
  assert.deepEqual(both.rule('named without a link').evidence, ['https://d.example/']);
  const one = await check(pages, { pages: from, name: 'Fixwell' });
  assert.match(one.rule('links found').what, /^on 1 of 5 pages/);
  assert.equal(one.rule('links that still name an old domain'), undefined);
  assert.deepEqual(readList('https://fixwell-old.example/x\nhttps://a.example/', ['fixwell.example', 'fixwell-old.example']), [
    'https://a.example/',
  ]);
});
test('a comma in rel, and a page that gives no link any weight', async () => {
  const r = await check({
    'https://a.example/': link('nofollow,ugc'),
    'https://b.example/': link().replace('<title>', '<meta name="robots" content="index, nofollow"><title>'),
    'https://www.fixwell.example/': html('home'),
  });
  assert.deepEqual(r.rule('links found').evidence, ['rel="ugc nofollow": 1 page', 'rel="nofollow": 1 page']);
});
test('a phone version, a refusal to sell, and a name are no fault', async () => {
  const text = (words) => html(`<a href="https://fixwell.example/">Fixwell</a> ${words}`);
  const r = await check({
    'https://m.a.example/': link().replace('<title>', '<link rel="canonical" href="https://www.a.example/"><title>'),
    'https://b.example/': text('We do not accept sponsored posts or paid links. We never buy backlinks.'),
    'https://c.example/': text('<a href="https://film.example/">Judi Dench interview</a>'),
    'https://d.example/': text('We never sleep. Buy backlinks here.'),
  });
  assert.equal(r.rule('your link stands on a copy'), undefined);
  assert.equal(r.rule('bad neighbours'), undefined);
  assert.deepEqual(r.rule('sites that sell links').evidence, ['https://d.example/: "Buy backlinks"']);
});
test('an own page with an error, and an address that only leads to you', async () => {
  const open = web({ 'https://a.example/': link(), 'https://www.fixwell.example/': { status: 500 } });
  const result = await checkLinks(['https://a.example/', 'https://short.example/x'], {
    to: 'fixwell.example',
    open: async (url) => (url.includes('short') ? { ...(await open(url)), status: 200, url: 'https://fixwell.example/' } : open(url)),
  });
  const rule = (name) => result.findings.find((f) => f.rule === name);
  assert.deepEqual(rule('links to a page of yours that does not work now').evidence, ['https://www.fixwell.example/: answers 500']);
  assert.deepEqual(rule('addresses that only lead to you').evidence, ['https://short.example/x to https://fixwell.example/']);
  assert.match(rule('links found').what, /^on 1 of 2 pages/);
});
test('names of sites instead of pages: only their home page was read', async () => {
  const r = await check(
    { 'https://a.example/': html('hi'), 'https://b.example/': html('hi') },
    { pages: ['a.example', 'https://b.example/'] },
  );
  assert.deepEqual(r.rule('only the home page was read').evidence, ['https://a.example/']);
  assert.deepEqual(r.rule('no link to you').evidence, ['https://b.example/']);
});
test('no address of the own network, in any spelling', () => {
  for (const ip of ['::', '::1', '::7f00:1', '64:ff9b::a00:1', 'fe80::1', 'fd00::1', '::ffff:7f00:1', '0.0.0.0', '172.16.0.1'])
    assert.ok(isPrivate(ip), ip);
  for (const ip of ['64:ff9b::808:808', '2606:4700::1', '8.8.8.8', '172.32.0.1']) assert.ok(!isPrivate(ip), ip);
});
test('tokens and e-mail addresses are hidden, everything else stays', () => {
  assert.equal(safeText('/a?token=x1&page=2'), '/a?token=hidden&page=2');
  assert.equal(safeText('/u/asha%40mail.test/x'), '/u/hidden/x');
  for (const same of ['/img/logo@2x.png', '/@asha/post', '/a?color=red', 'https://a.example/x?y=1#z']) assert.equal(safeText(same), same);
});
test('a link to an address that is gone', async () => {
  const r = await check({
    'https://a.example/': link('', 'https://fixwell.example/old'),
    'https://b.example/': link('', '//fixwell.example/old'),
  });
  assert.equal(r.rule('links that end nowhere').state, 'fail');
  assert.deepEqual(r.rule('links that end nowhere').evidence, ['https://fixwell.example/old from https://a.example/ and 1 more']);
});
test('each own address is opened once, a list twice as long is not', async () => {
  const seen = [];
  const pages = { 'https://a.example/': link(), 'https://b.example/': link(), 'https://www.fixwell.example/': html('home') };
  await checkLinks(['https://a.example/', 'https://b.example/'], { to: 'fixwell.example', open: web(pages, seen) });
  assert.deepEqual(
    seen.filter((x) => x.includes('fixwell')),
    ['https://www.fixwell.example/'],
  );
});
test('named without a link, and not named at all', async () => {
  const pages = {
    'https://a.example/': html('Thanks to Fix-Well for the help'),
    'https://b.example/': html('We like prefixwellness'),
    'https://c.example/': { status: 410 },
  };
  const r = await check(pages, { name: 'Fixwell, Fix Well' });
  assert.deepEqual(r.rule('named without a link').evidence, ['https://a.example/']);
  assert.deepEqual(r.rule('neither link nor name').evidence, ['https://b.example/']);
  assert.deepEqual(r.rule('pages that are gone').evidence, ['https://c.example/']);
  assert.equal((await check(pages)).rule('no link to you').evidence.length, 2, 'without a name nobody can say more');
});
test('a refusal says nothing about the link', async () => {
  const r = await check({
    'https://a.example/': { status: 403 },
    'https://b.example/': { status: 0, error: 'no answer' },
    'https://c.example/': html('<script></script>'.repeat(5)),
  });
  assert.equal(r.rule('did not answer a script').evidence.length, 2);
  assert.equal(r.rule('drawn by scripts').state, 'open');
  assert.equal(r.rule('no link to you'), undefined);
});
test('noindex, a copy, sellers, bad neighbours and link lists', async () => {
  const many = Array.from({ length: 101 }, (_, i) => `<a href="https://s${i}.example/">s</a>`).join('');
  const r = await check({
    'https://a.example/': link().replace('<title>', '<meta name="robots" content="noindex"><title>'),
    'https://b.example/': link().replace('<title>', '<link rel="canonical" href="https://first.example/x"><title>'),
    'https://c.example/': html(
      '<a href="https://fixwell.example/">Fixwell</a> Guest post price: $80. <a href="https://spin.example/">Best online casino</a>',
    ),
    'https://d.example/': html(`<a href="https://fixwell.example/">Fixwell</a>${many}`),
  });
  assert.deepEqual(r.rule('your link stands on a page that is kept out of search').evidence, ['https://a.example/']);
  assert.deepEqual(r.rule('your link stands on a copy').evidence, ['https://b.example/: https://first.example/x']);
  assert.match(r.rule('sites that sell links').evidence[0], /^https:\/\/c\.example\/: "Guest post price: \$/);
  assert.deepEqual(r.rule('bad neighbours').evidence, ['https://c.example/: spin.example']);
  assert.deepEqual(r.rule('link lists').evidence, ['https://d.example/: 101 sites']);
});
test('normal pages raise no alarm', async () => {
  const r = await check({
    'https://a.example/': html(
      '<a href="https://fixwell.example/">Fixwell</a> Book your time slots. Our guest posts are written by friends. <a href="https://b.example/">Buy tickets</a>',
    ),
    'https://club.example/': html('<a href="https://fixwell.example/">here</a> We played poker. <a href="/casino-night">Casino night</a>'),
  });
  assert.deepEqual(
    r.findings.filter((f) => f.state !== 'info'),
    [],
  );
});
test('the same sales words on many sites, but not the name', async () => {
  const pages = (words) =>
    Object.fromEntries(Array.from({ length: 6 }, (_, i) => [`https://site${i}.example/`, link('', undefined, words)]));
  assert.match((await check(pages('best repair Leeds'))).rule('the same words in many links').what, /"best repair leeds" on 6 of 6 sites/);
  assert.equal((await check(pages('Fixwell Leeds'))).rule('the same words in many links'), undefined);
  assert.equal((await check(pages('here'))).rule('the same words in many links'), undefined);
});
test('a list as text, as an export with own addresses, and with bare names', () => {
  assert.deepEqual(readList('a.example/x\nhttps://b.example\n\nnot a page\n', ['fixwell.example']), [
    'https://a.example/x',
    'https://b.example/',
  ]);
  assert.deepEqual(
    readList('Linking page,Target page,Date\nhttps://a.example/x,https://www.fixwell.example/y,2026-12-01\n', ['fixwell.example']),
    ['https://a.example/x'],
  );
  assert.deepEqual(
    readList('Title,Referring page\nIntro to Node.js and vue.js,https://a.example/x\nNode.js,https://b.example/y\n', ['fixwell.example']),
    ['https://a.example/x', 'https://b.example/y'],
  );
  assert.deepEqual(readList('Site,Linking pages\nexample.org,1234\nhttp://\n', ['fixwell.example']), ['example.org']);
});
test('a name counts as whole words, in any script', () => {
  assert.ok(nameTest('C++ Club').test('our c++ club meets'));
  assert.ok(nameTest('दुकान').test('यह दुकान है'));
  assert.ok(!nameTest('Fix').test('prefix'));
  assert.equal(nameTest(' , '), null);
  for (const [name, text] of [
    ['小米', '我推荐小米手机'],
    ['Fixwell', '我推荐Fixwell手机'],
    ['삼성', '삼성을 추천'],
    ['無印良品', 'おすすめは無印良品です'],
    ["Haldi's", 'Try Haldi’s in Pune'],
    ['Zoë', 'Ask Zoe\u0308 first'],
    ['Acme, Inc.', 'Acme is good'],
  ])
    assert.ok(nameTest(name).test(text), name);
  assert.ok(!nameTest('कमल').test('कमला अच्छी है'), 'a vowel sign makes another word');
  assert.ok(!nameTest('Acme, Inc.').test('Globex Inc. is good'));
});

// ---------- addresses in print ----------

const phonePage = page({ head: '<meta name="viewport" content="width=device-width">' });
async function print(pages, address, t, ...more) {
  const { origin } = await serve(pages, t);
  const { code, stdout, stderr } = await run('link-check.mjs', ['--print', origin + address, ...more, '--json']);
  assert.equal(stderr, '');
  const [result] = JSON.parse(stdout);
  return { code, origin, ...result, rule: (name) => result.findings.find((f) => f.rule === name) };
}
const to = (location, status = 302) => ({ status, headers: { location } });
const MARK = 'utm_source=flyer-school&utm_medium=print&utm_campaign=2027-spring';

test('a good printed address', async (t) => {
  const r = await print({ '/f1': to(`/landing?${MARK}`), [`/landing?${MARK}`]: phonePage }, '/f1', t);
  assert.deepEqual([r.code, r.status, r.squares], [0, 200, '25 x 25']);
  assert.deepEqual(
    r.findings.map((f) => f.rule),
    ['http', 'where it ends', 'channel'],
    'http only because the test server has no certificate',
  );
});
test('a page that is gone, a circle, and a mark that is lost', async (t) => {
  assert.match((await print({}, '/f1', t)).rule('where it ends').what, /answers 404/);
  const circle = await print({ '/f1': to('/f2'), '/f2': to('/f1') }, '/f1', t);
  assert.deepEqual([circle.code, circle.rule('where it ends').what], [1, 'redirects in a circle']);
  const lost = await print({ '/f1': to(`/a?${MARK}`), [`/a?${MARK}`]: to('/a'), '/a': phonePage }, '/f1', t);
  assert.equal(lost.rule('the mark is lost on the way').state, 'fail');
});
test('a refusal is no proof that the address is broken', async (t) => {
  const r = await print({ '/f1': { status: 403 } }, '/f1', t);
  assert.deepEqual([r.code, r.rule('where it ends').state], [0, 'open']);
});
test('a permanent redirect of the short address, but not the one to www', async (t) => {
  const r = await print({ '/f1': to(`/landing?${MARK}`, 301), [`/landing?${MARK}`]: phonePage }, '/f1', t);
  assert.match(r.rule('permanent redirect').what, /^301/);
  const slash = (first, second) =>
    print({ '/f1': to('/f1/', first), '/f1/': to(`/landing?${MARK}`, second), [`/landing?${MARK}`]: phonePage }, '/f1', t);
  assert.equal((await slash(301, 302)).rule('permanent redirect'), undefined, 'a slash at the end is meant to stay');
  assert.ok((await slash(302, 301)).rule('permanent redirect'));
});
test('a page that sends people on by itself is followed', async (t) => {
  const sender = page({ head: '<meta http-equiv="refresh" content="0;url=/gone">' });
  const r = await print({ [`/f1?${MARK}`]: sender }, `/f1?${MARK}`, t);
  assert.ok(r.rule('the page sends people on by itself'));
  assert.match(r.rule('where it ends').what, /\/gone answers 404$/);
  assert.equal(r.rule('the mark is lost on the way').state, 'fail');
});
test('a code that is larger than the table says so', async (t) => {
  const long = `/${'x'.repeat(600)}`;
  assert.equal((await print({ [long]: phonePage }, long, t)).squares, 'more than 57 x 57');
});
test('words that Analytics puts into the wrong channel', async (t) => {
  const with_ = async (mark) => print({ [`/?${mark}`]: phonePage }, `/?${mark}`, t);
  assert.ok((await with_('utm_source=a&utm_medium=banner&utm_campaign=c')).rule('counted as an ad'));
  assert.ok((await with_('utm_source=a&utm_medium=mobile-code&utm_campaign=c')).rule('counted as a push message'));
  assert.ok((await with_('utm_source=a&utm_medium=organic&utm_campaign=c')).rule('counted as search'));
  assert.equal((await with_('utm_source=a&utm_medium=sm&utm_campaign=c')).rule('channel'), undefined);
  assert.ok((await with_('utm_source=a&utm_medium=print&utm_campaign=shop-window')).rule('counted as shopping'));
  assert.equal(
    (await with_('utm_source=a&utm_medium=print&utm_campaign=workshop')).rule('counted as shopping'),
    undefined,
    'workshop is no shop',
  );
  assert.ok((await with_('utm_source=Flyer&utm_medium=email&utm_campaign=c')).rule('capitals in the mark'));
  assert.ok((await with_('utm_source=a')).rule('half a mark'));
});
test('an address of somebody else, no mark, no phone page, a long and dense address, capitals', async (t) => {
  const long = `/Spring/${'x'.repeat(60)}`;
  const r = await print({ [long]: page() }, long, t, '--own', 'fixwell.example');
  for (const rule of [
    'an address that is not yours',
    'no mark',
    'not made for phones',
    'too long to type',
    'a dense code',
    'capitals in the address',
  ])
    assert.ok(r.rule(rule), rule);
});
test('wrong calls', async () => {
  const list = path.join(work, 'list.txt');
  writeFileSync(list, 'nothing here\n');
  for (const args of [[], [list], [list, '--to', 'fixwell.example'], [list, '--to', 'fixwell.example', '--max', 'many']])
    assert.equal((await run('link-check.mjs', args)).code, 2, args.join(' '));
});

// ---------- what a second review found ----------

test('secrets: whole words, other spellings, addresses inside addresses, and nothing that is harmless', () => {
  for (const [text, want] of [
    ['/r?otp=482913&pwd=x', '/r?otp=hidden&pwd=hidden'],
    ['/a#access_token=S1', '/a#access_token=hidden'],
    ['/r?%74oken=S1', '/r?%74oken=hidden'],
    ['/r?resetToken=S1', '/r?resetToken=hidden'],
    ['/x?next=%2Freset%3Ftoken%3DS1%26page%3D2', '/x?next=%2Freset%3Ftoken%3Dhidden%26page%3D2'],
    ['/r?contact=asha%2540mail.test', '/r?contact=hidden'],
    ['asha@müller.test', 'hidden'],
    ['/u/asha@163.com', '/u/hidden'],
  ])
    assert.equal(safeText(text), want);
  const fine = ['/s?keyword=red&postcode=4&author=b', '/x?country_code=IN&design=1', '/npm/react@18.2.0/umd/react.js', '/img/a@1.5x.png'];
  for (const same of fine) assert.equal(safeText(same), same);
});
test('the JSON holds no secret either', async () => {
  const r = await check({
    'https://a.example/': link('', 'https://www.fixwell.example/?token=S1').replace(
      '<title>',
      '<link rel="canonical" href="https://other.example/?token=S2"><title>',
    ),
    'https://www.fixwell.example/?token=S1': html('home'),
  });
  assert.equal(r.rows[0].links[0].to, 'https://www.fixwell.example/?token=hidden');
  assert.match(r.rule('your link stands on a copy').evidence[0], /token=hidden$/);
  assert.doesNotMatch(JSON.stringify(r), /S1|S2/);
});
test('an offer of links, also beside a no that belongs to something else', async () => {
  const sells = async (text) => Boolean((await check({ 'https://a.example/': html(`<p>${text}</p>`) })).rule('sites that sell links'));
  for (const text of [
    'Guest posts are free and we never charge a fee.',
    'Guest posts: no fee, no payment.',
    'Guest posts are not paid.',
    'Guest post guidelines: no paid links.',
  ])
    assert.ok(!(await sells(text)), text);
  for (const text of ['Guest posts: $50, no hidden fee', 'Guest posts no limit $40']) assert.ok(await sells(text), text);
  for (const text of [
    'Do not hesitate to write to us: sponsored posts, price $100.',
    'No spam, guest posts from $50.',
    'No results found Home Buy backlinks',
  ])
    assert.ok(await sells(text), text);
  for (const text of [
    'Sponsored posts for a fee are not accepted here.',
    'We do not currently accept guest posts, paid or not.',
    'We reject all sponsored posts with a price.',
  ])
    assert.ok(!(await sells(text)), text);
});
test('a list in many spellings: nothing disappears', () => {
  const read = (text) => readList(text, ['fixwell.example']);
  assert.deepEqual(read('Partner,Page\nA,https://a.example/x\nB,b.example/y\nNode.js,c.example\n'), [
    'https://a.example/x',
    'https://b.example/y',
    'c.example',
  ]);
  for (const text of ['(https://a.example/x)', '[A text](https://a.example/x)', '<https://a.example/x>'])
    assert.deepEqual(read(text), ['https://a.example/x'], text);
  assert.deepEqual(read('bücher.example'), ['bücher.example']);
});
test('user.github.io and someone.github.io are two sites', async () => {
  const copy = link().replace('<title>', '<link rel="canonical" href="https://someone.github.io/x"><title>');
  assert.ok((await check({ 'https://user.github.io/x': copy })).rule('your link stands on a copy'));
});
test('a page that sends on to a page that sends on, and two that send to each other', async (t) => {
  const to = (goal) => page({ head: `<meta http-equiv="refresh" content="0;url=${goal}">` });
  const r = await print({ [`/f1?${MARK}`]: to('/f2'), '/f2': to('/gone') }, `/f1?${MARK}`, t);
  assert.match(r.rule('where it ends').what, /\/gone answers 404$/);
  const round = await print({ '/r1': to('/r2'), '/r2': to('/r1') }, '/r1', t);
  assert.equal(round.rule('where it ends').state, 'fail');
});
test('more doors into the own network', () => {
  for (const ip of ['2002:7f00:1::', '2002:c0a8:101::1', '64:ff9b:1::a00:1', 'fec0::1', '192.0.0.1']) assert.ok(isPrivate(ip), ip);
  assert.ok(!isPrivate('2002:808:808::1'));
  // Some proxy programs give every site an address from here.
  assert.ok(!isPrivate('198.18.0.1'));
});

// ---------- what a third review found ----------

test('codes and keys that open something are hidden, the harmless ones stay', () => {
  for (const name of 'oobCode accesskey secretkey authkey privatekey passkey activation_code confirmation_code jsessionid PHPSESSID useremail emailaddress phonenumber mobile_no resetToken code key'.split(
    ' ',
  ))
    assert.equal(safeText(`/a?${name}=abc123`), `/a?${name}=hidden`, name);
  for (const name of 'keyword postcode pincode country_code promo_code monkey assessment author headphones smartphone tokyo'.split(' '))
    assert.equal(safeText(`/a?${name}=abc123`), `/a?${name}=abc123`, name);
});
test('a very long line is read in no time', () => {
  const start = Date.now();
  safeText('a'.repeat(100_000));
  assert.ok(Date.now() - start < 2000, String(Date.now() - start));
});
test('a list with marks before its lines', () => {
  assert.deepEqual(readList('- https://a.example/x\n* b.example\n1. c.example\n', ['fixwell.example']), [
    'https://a.example/x',
    'b.example',
    'c.example',
  ]);
});

// ---------- what a fourth review found ----------

test('numbered keys, ids of keys and lists of keys are hidden too', () => {
  for (const name of 'order_key api_key_2 key1 key_1 apikey_v2 api_key_id accessKeyId AWSAccessKeyId api_key[] key[] key%5B%5D reset_code_2 verification_code_1'.split(
    ' ',
  ))
    assert.equal(safeText(`/a?${name}=abc123`), `/a?${name}=hidden`, name);
  for (const name of 'postcode_2 country_code_1 utm_id page_id v2 id'.split(' '))
    assert.equal(safeText(`/a?${name}=abc123`), `/a?${name}=abc123`, name);
});
