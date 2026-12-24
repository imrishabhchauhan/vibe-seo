import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { number, pageKey, range, readRows, share } from '../skills/vibe-seo/scripts/lib-tables.mjs';
import { nameOnly } from '../skills/vibe-seo/scripts/queries-check.mjs';
import { run } from './helpers/run.mjs';

const work = mkdtempSync(path.join(tmpdir(), 'queries-check-test-'));
after(() => rmSync(work, { recursive: true, force: true }));

const site = 'https://www.example.com';
/** One row: search, page, impressions, clicks, place. */
const row = (query, page, impressions, clicks, position) => ({ query, page: site + page, impressions, clicks, position });
const many = (n, make) => Array.from({ length: n }, (_, i) => make(i));
let n = 0;
const file = (rows, more = {}) => {
  const name = path.join(work, `${(n += 1)}.json`);
  writeFileSync(name, JSON.stringify({ rows, totals: {}, ...more }));
  return name;
};
async function check(rows, ...args) {
  const names = [rows].flat(2).some((x) => typeof x === 'string') ? [rows].flat() : [file(rows)];
  const { code, stdout, stderr } = await run('queries-check.mjs', [...names, '--json', ...args]);
  const result = stdout ? JSON.parse(stdout) : {};
  return { code, stderr, ...result, rule: (name) => result.findings?.find((f) => f.rule === name) };
}
/** A healthy blog: 6% at places 1 to 3, 2% at places 4 to 10. */
const blog = many(20, (i) => row(`how to bake bread ${i}`, `/blog/bread-${i}`, 1000, 20, 6));
const top = many(5, (i) => row(`rye bread recipe ${i}`, `/blog/rye-${i}`, 400, 24, 2));

// ---------- reading ----------

test('pageKey: tracking, #, www and the slash at the end make no new page; a real parameter does', () => {
  for (const same of ['https://www.example.com/a/?utm_source=x', 'https://example.com/a#part', 'https://example.com/a?srsltid=1'])
    assert.deepEqual(pageKey(same), { host: 'example.com', path: '/a' });
  assert.equal(pageKey('https://example.com/a?color=red').path, '/a?color=red');
  assert.deepEqual(pageKey('/a/'), { host: '', path: '/a' });
});
test('range: small numbers give a wide range, and 0 of 20 is not 0%', () => {
  const [low, high] = range(0, 20);
  assert.equal(low, 0);
  assert.ok(high > 0.15 && high < 0.17, String(high));
  assert.deepEqual(range(0, 0), [0, 1]);
  assert.equal(share(0.0012), '0.12%');
});
test('nameOnly: names, their first letters and beginnings, but no search with one more word', () => {
  const page = '/colleges/chaudhary-charan-singh-university-meerut';
  for (const query of ['ccsu', 'chaudhary charan singh university', 'charan singh university']) assert.ok(nameOnly(query, page), query);
  for (const query of ['ccsu fees', 'best university in meerut', 'chaudhary charan singh university admission'])
    assert.ok(!nameOnly(query, page), query);
});

// ---------- one period ----------

test('parts of one list are joined, and a part of 1,000 rows alone is a cut list', async () => {
  const first = many(1000, (i) => row(`bread ${i}`, '/blog/bread', 10, 1, 5));
  const cut = await check(first);
  assert.equal(cut.rule('the list is cut').state, 'look');
  assert.equal(cut.rule('click rates and chances').state, 'open');
  assert.equal(cut.rule('near the top'), undefined);
  const whole = await check([file(first), file(many(300, (i) => row(`cake ${i}`, '/blog/cake', 10, 0, 5)))]);
  assert.equal(whole.rule('the list is cut'), undefined);
  assert.match(whole.facts['query and page (1,300 rows)'], /^1,000 clicks, 13,000 impressions/);
});
test('two periods in one call are refused, not added', async () => {
  const r = await check([file(blog), file(blog.map((x) => ({ ...x, clicks: x.clicks + 3 })))]);
  assert.equal(r.code, 2);
  assert.match(r.stderr, /--before/);
});
test('a list by date is sent to the other script', async () => {
  const r = await check([{ date: '2026-12-01', clicks: 1, impressions: 2, position: 3 }]);
  assert.equal(r.code, 2);
  assert.match(r.stderr, /traffic-check/);
});

test('pages for the names of others: found, explained, and not counted as a chance', async () => {
  const names = many(30, (i) => row(`green valley college ${i}`, `/colleges/green-valley-college-${i}`, 4000, 4, 7));
  const r = await check([...blog, ...top, ...names]);
  const weak = r.rule('many impressions, hardly a click');
  assert.match(weak.what, /^\/colleges\/\.\.\. \(30 pages\): 120,000 impressions at places 4 to 10 and 120 clicks, 0\.10%/);
  assert.match(weak.what, /only the name on the page/);
  assert.ok(!r.rule('near the top').evidence.join().includes('/colleges/'));
});
test('a weak kind of page without names gets another advice', async () => {
  const terms = many(30, (i) => row(`what does term ${i} mean today`, `/glossary/entry-${i}`, 4000, 4, 7));
  assert.match((await check([...blog, ...terms])).rule('many impressions, hardly a click').what, /Open the results page/);
});
test('a kind of page far below the first ten places is not called weak there', async () => {
  const far = many(30, (i) => row(`green valley college ${i}`, `/colleges/green-valley-college-${i}`, 4000, 0, 40));
  assert.equal((await check([...blog, ...top, ...far])).rule('many impressions, hardly a click'), undefined);
});
test('kinds of page with like rates are no finding', async () =>
  assert.equal(
    (await check([...blog, ...many(20, (i) => row(`shoe ${i} size`, `/shoes/model-${i}`, 1000, 14, 7))])).rule(
      'many impressions, hardly a click',
    ),
    undefined,
  ));

test('fewer clicks than the own usual: only when it is more than chance', async () => {
  const r = await check([
    ...blog,
    ...top,
    row('sourdough starter', '/blog/starter', 4000, 20, 6),
    row('gluten free bread', '/blog/gluten', 25, 0, 6),
    row('white bread', '/blog/white', 1000, 15, 6),
  ]);
  const found = r.rule('fewer clicks than your other pages at the same place');
  assert.equal(found.evidence.length, 1);
  assert.match(found.evidence[0], /^\/blog\/starter: 20 clicks of 4,000 impressions, your usual would be about 79/);
});
test('too little data: no rate of the own site, and no rate of another site instead', async () => {
  const r = await check([row('rye bread', '/rye', 150, 2, 8), row('oat bread', '/oat', 90, 3, 2)]);
  assert.equal(r.rule('what a better place would bring').state, 'open');
  assert.equal(r.rule('click rate of single pages').state, 'open');
  assert.match(r.rule('near the top').evidence[0], /^\/rye: 150 impressions at places 4 to 20, 2 clicks\. Searches/);
});
test('the gain comes from the own rates, as a range', async () => {
  const r = await check([...blog, ...top]);
  assert.match(
    r.rule('what a place at the top is worth here').what,
    /^your pages get 5\.0% to 7\.1% of the impressions at places 1 to 3 and 2\.0%/,
  );
  assert.match(r.rule('near the top').evidence[0], /20 clicks, about 50 to 71 at places 1 to 3/);
});
test('a page that already does as well as the top promises nothing', async () => {
  const r = await check([...blog, ...top, row('bread knife', '/blog/knife', 2000, 180, 5)]);
  assert.match(r.rule('near the top').evidence[0], /knife.*already as good/);
});
test('a list by page alone gives no gain, because its place is an average', async () => {
  const pages = [...blog, ...top].map(({ query, ...x }) => x);
  const r = await check(pages);
  assert.match(r.rule('what a better place would bring').what, /average over all searches/);
  assert.equal(r.rule('which page showed for which query').state, 'open');
});
test('jump links (#) are the same page: clicks added, impressions not', async () => {
  const r = await check([
    row('rye bread', '/rye', 900, 30, 4),
    row('rye bread', '/rye#flour', 600, 5, 7),
    row('rye bread', '/rye#oven', 600, 0, 7),
  ]);
  assert.match(r.facts['query and page (3 rows)'], /^35 clicks, 900 impressions/);
  assert.equal(r.rule('no query with two pages').state, 'pass');
});
test('countries and other spellings of one address are added up, and the place is weighed', async () => {
  const lands = [
    { ...row('rye bread', '/rye', 1000, 10, 2), country: 'ind' },
    { ...row('rye bread', '/rye', 3000, 10, 6), country: 'usa' },
  ];
  const r = await check(lands);
  assert.match(Object.values(r.facts)[0], /^20 clicks, 4,000 impressions/);
  assert.match(r.rule('near the top').evidence[0], /^\/rye: 4,000 impressions .* rye bread \(5\)/);
  const spelled = await check(['/a', '/a?srsltid=1', '/a/'].map((page) => row('rye bread', page, 1000, 10, 5)));
  assert.match(Object.values(spelled.facts)[0], /^30 clicks, 3,000 impressions/);
});
const csv = (text) => {
  const name = path.join(work, `${(n += 1)}.csv`);
  writeFileSync(name, text);
  return name;
};
test('CSV: a line with totals, a column "URL CTR", a place with three digits after the comma', async () => {
  const sum =
    'Top queries,Clicks,Impressions,CTR,Position\nrye bread,10,1000,1%,"8,345"\noat bread,20,2000,1%,"6,120"\nGrand total,30,3000,1%,7\n';
  const r = await check([csv(sum)]);
  assert.match(r.facts['query (2 rows)'], /^30 clicks, 3,000 impressions/);
  assert.equal(r.rule('near the top').evidence.length, 2);
  const looker = await check([csv('Landing Page,Url Clicks,Impressions,URL CTR,Average Position\nhttps://example.com/a,10,1000,1%,5\n')]);
  assert.match(looker.rule('near the top').evidence[0], /^\/a: 1,000/);
  const real = await check([
    csv('Top queries,Clicks,Impressions,CTR,Position\ntotal,30,900,1%,2\nrye bread,5,1000,1%,5\noat,5,1000,1%,5\n'),
  ]);
  assert.match(real.facts['query (3 rows)'], /^40 clicks/, '"total" can be a real search');
});
test('a broken address, a wrong pattern, and the columns in another order', async () => {
  assert.equal((await check([{ ...row('a b', '/a', 100, 1, 5), page: 'http://' }])).code, 0);
  const wrong = await check([file(blog)], '--brand', 'c++');
  assert.equal(wrong.code, 2);
  assert.match(wrong.stderr, /backslash/);
  const turned = blog.map(({ query, page, ...x }) => ({ page, query, ...x }));
  assert.match((await check([file(blog), file(turned)])).facts['query and page (20 rows)'], /^400 clicks, 20,000 impressions/);
});
test('no token and no e-mail address in the report', async () => {
  const r = await check([...blog, row('reset my password', '/reset?token=SECRET1&mail=asha@mail.test', 9000, 30, 8)]);
  assert.ok(!/SECRET1|asha@/.test(JSON.stringify({ ...r, rule: 0 })));
  assert.match(r.rule('near the top').evidence[0], /^\/reset\?token=hidden/);
});
test('position 0 means no value and never counts as the first place', async () => {
  const r = await check([...blog, row('strange', '/blog/strange', 5000, 0, 0)]);
  assert.equal(r.rule('what a better place would bring').state, 'open');
});

test('the own name: guessed, also in two words, and doubtful spellings are asked about', async () => {
  const r = await check([
    row('example', '/', 100, 50, 1),
    row('example login', '/', 100, 20, 1),
    row('exam ple', '/', 40, 10, 1),
    row('egsample shop', '/', 40, 9, 1),
    row('rye bread', '/rye', 100, 5, 5),
  ]);
  assert.match(r.facts['clicks by kind of search'], /^80 with your own name \(guessed from the address: example\), 14 without/);
  assert.deepEqual(r.rule('is this your own name too?').evidence, ['egsample shop: 9 clicks']);
  const given = await check([row('acme', '/', 100, 50, 1), row('rye bread', '/rye', 100, 5, 5)], '--brand', 'acme');
  assert.match(given.facts['clicks by kind of search'], /^50 with your own name/);
});
const at = (host, list) => list.map((x) => ({ ...x, page: x.page.replace(site, `https://${host}`) }));
test('an own name of two letters: no promise that rests on it', async () => {
  const r = await check(at('hp.com', [...blog, ...top, row('hp', '/', 1000, 900, 1)]));
  assert.match(r.rule('what a better place would bring').what, /--brand/);
  assert.ok(!/at places 1 to 3/.test(r.rule('near the top').evidence[0]));
  const named = await check(at('hp.com', [...blog, ...top, row('hp', '/', 1000, 900, 1)]), '--brand', '^hp$');
  assert.match(named.rule('near the top').evidence[0], /at places 1 to 3/);
});
test('a guess that is also a common word is asked about, a name in another script is read', async () => {
  const cars = ['cars for sale', 'used cars', 'carsharing', 'cars'].map((q, i) => row(q, `/c${i}`, 1000, 300, 2));
  const r = await check(at('cars.example', [...cars, row('van rental', '/van', 100, 5, 5)]));
  assert.equal(r.rule('is all of this your own name?').evidence.length, 3);
  const hindi = await check(at('मेरीदुकान.example', [row('मेरीदुकान', '/', 100, 90, 1), row('चाय', '/tea', 100, 10, 5)]));
  assert.match(hindi.facts['clicks by kind of search'], /^90 with your own name \(guessed from the address: मेरीदुकान\)/);
});
test('hidden queries: a number when the tool names the total, otherwise not checked', async () => {
  const r = await check([file(blog, { totals: { clicks: 1000, impressions: 50000 } })]);
  assert.match(r.facts['clicks by kind of search'], /600 of 1,000 without words/);
  assert.equal((await check(blog)).rule('hidden queries').state, 'open');
});

// ---------- two periods ----------

const older = (rows, change) =>
  file(
    rows.map((x, i) => ({ ...x, ...change(x, i) })),
    { dates: { start_date: '2026-10-01', end_date: '2026-10-28' } },
  );
const newer = (rows) => file(rows, { dates: { start_date: '2026-10-29', end_date: '2026-11-25' } });

test('two periods: small moves are chance, large ones are not', async () => {
  const now = [row('a b', '/a', 1000, 28, 5), row('c d', '/c', 1000, 50, 5)];
  const r = await check(
    [newer(now)],
    '--before',
    older(now, (x, i) => ({ clicks: [40, 200][i] })),
  );
  assert.deepEqual(r.rule('fell more than chance').evidence, ['/c: 200 -> 50 clicks (-75%)']);
  assert.deepEqual(r.rule('too few clicks to tell').evidence, ['/a: 40 -> 28 clicks (-30%)']);
});
const reason = async (now, change) => {
  const r = await check(
    [newer([...now, ...blog, ...top])],
    '--before',
    older([...now, ...blog, ...top], (x, i) => (i < now.length ? change(x) : {})),
  );
  return Object.fromEntries(
    r.facts['where the difference comes from'].map((line) => [
      line.replace(/^\S+ /, '').slice(0, 14),
      Number(line.split(' ')[0].replace(/,/g, '')),
    ]),
  );
};
test('why clicks fell: fewer impressions, a worse place, or fewer clicks at the same place', async () => {
  const views = await reason([row('oat bread', '/oat', 500, 30, 2)], () => ({ impressions: 1000, clicks: 60 }));
  assert.equal(views['more or fewer '], -30);
  assert.equal(views['another place'], 0);
  const place = await reason([row('oat bread', '/oat', 1000, 20, 6)], () => ({ position: 2, clicks: 60 }));
  assert.ok(place['another place'] < -35, JSON.stringify(place));
  const same = await reason([row('oat bread', '/oat', 1000, 20, 2)], () => ({ clicks: 60 }));
  assert.equal(same['another click r'.slice(0, 14)], -40);
});
test('a page that is gone and one that is new', async () => {
  const r = await check(
    [newer([row('oat bread', '/oats', 1000, 40, 5)])],
    '--before',
    older([row('oat bread', '/oat', 1000, 40, 5)], () => ({})),
  );
  assert.deepEqual(r.rule('fell more than chance').evidence, ['/oat: 40 -> 0 clicks (-100%)']);
  assert.match(r.rule('rose more than chance').what, /can be the same page/);
});
test('the months when Google counted wrongly: only clicks are compared', async () => {
  const before = file(blog, { dates: { start_date: '2026-03-01', end_date: '2026-03-28' } });
  const r = await check([newer(blog)], '--before', before);
  assert.equal(r.rule('impressions and places cannot be compared').state, 'look');
  assert.equal(r.facts['where the difference comes from'], undefined);
});
test('28 days against 90 days are not compared', async () => {
  const long = file(blog, { dates: { start_date: '2026-07-31', end_date: '2026-10-28' } });
  const r = await check([newer(blog)], '--before', long);
  assert.match(r.rule('against the period before').what, /28 and 90 days/);
  assert.equal(r.rule('fell more than chance'), undefined);
});
test('cut lists: a missing page stands below the end, it is not gone', async () => {
  const pages = (from) => many(1000, (i) => ({ page: `${site}/b${i + from}`, impressions: 50, clicks: 25, position: 5 }));
  const r = await check([newer(pages(0))], '--before', file(pages(300), { dates: { start_date: '2026-10-01', end_date: '2026-10-28' } }));
  assert.equal(r.rule('fell more than chance'), undefined, 'the last row of both lists has 25 clicks');
  assert.match(r.facts['clicks against the period before'], /no verdict on the sum$/);
});
test('a cut list by search and page says nothing about a page: its searches can all stand below the end', async () => {
  const rest = (n) => many(n, (i) => row(`bread ${i}`, `/b${i}`, 100, 9, 5));
  const small = many(20, (i) => row(`x ${i}`, '/x', 100, 6, 5));
  const r = await check(
    [newer(rest(1000))],
    '--before',
    older([...rest(980), ...small], () => ({})),
  );
  assert.equal(r.rule('fell more than chance'), undefined);
  assert.equal(r.rule('against the period before').state, 'open');
  assert.equal(r.facts['where the difference comes from'], undefined);
});
test('the older file holds another kind of list: that is said', async () => {
  const pages = blog.map(({ query, ...x }) => x);
  assert.match((await check([file(blog)], '--before', file(pages))).rule('against the period before').what, /no list by query and page/);
});
test('two files that do not name their time: that is said', async () => {
  const r = await check([file(blog)], '--before', file(blog.map((x) => ({ ...x, clicks: x.clicks * 2 }))));
  assert.equal(r.rule('the time of the two files').state, 'open');
});

// ---------- what a second review found ----------

test('a search that is an e-mail address is not printed', async () => {
  const r = await check(many(3, (i) => ({ query: `asha${i}@mail.test`, impressions: 1000, clicks: 5, position: 8 })));
  assert.doesNotMatch(JSON.stringify(r), /mail\.test/);
});
test('a mark before three digits: the form of the number decides, then the other numbers of the file', () => {
  for (const [text, want] of [
    ['1234.567', 1234.567],
    ['0.500', 0.5],
    ['1.234', 1234],
    ['1.234.567', 1234567],
    ['1,23,456.75', 123456.75],
  ])
    assert.equal(number(text), want, text);
  const german = readRows('Häufigste Suchanfragen;Klicks;Impressionen;CTR;Position\nbrot;1.234;12.345;10,0 %;8,345\n').rows[0];
  assert.deepEqual([german.clicks, german.impressions, german.position], [1234, 12345, 8.345]);
});
test('a line with the sum in another language, and one that sums more than the table shows', () => {
  const read = (last) => readRows(`Query,Clicks,Impressions\nred,20,2000\nblue,10,1000\ngreen,5,500\n${last}\n`).rows.map((x) => x.query);
  for (const last of ['Gesamtsumme,35,3500', 'Grand total,60,9000', 'Summe,35,3500', 'Total,60,9000'])
    assert.deepEqual(read(last), ['red', 'blue', 'green'], last);
  assert.equal(read('total,2,300').length, 4, 'a real search');
  const brand = readRows('Query,Clicks,Impressions\ntotal,900,9000\nred,20,2000\nblue,10,1000\n').rows;
  assert.equal(brand.length, 3, 'a brand with that name stands first');
});
test('two folders, one cut and one complete: the whole is cut', async () => {
  const part = (folder, n, all) =>
    file(
      many(n, (i) => row(`${folder} ${i}`, `/${folder}/${i}`, 100, 3, 5)),
      { rowCount: all },
    );
  assert.ok((await check([part('blog', 600, 900), part('shop', 500, 500)])).rule('the list is cut'));
  assert.equal((await check([part('blog', 900, 900), part('shop', 500, 500)])).rule('the list is cut'), undefined);
});
test('two parts that differ only in a column nobody knows are added, and a copy is not', async () => {
  const part = (type, n) => file([{ ...row('oat bread', '/oat', 100 * n, n, 5), searchAppearance: type }]);
  assert.match((await check([part('VIDEO', 7), part('FAQ', 3)])).facts['query and page (1 rows)'] ?? '', /^10 clicks/);
  assert.match((await check([part('VIDEO', 7), part('VIDEO', 7)])).facts['query and page (1 rows)'] ?? '', /^7 clicks/);
});

// ---------- what a third review found ----------

test('two folders without a number of all rows: each has its own end', async () => {
  const csv = (folder, n, clicks) =>
    `Page,Clicks,Impressions\n${many(n, (i) => `${site}/${folder}/${i},${Math.max(clicks - i, 0)},100`).join('\n')}\n`;
  const text = (content) => {
    const name = path.join(work, `${(n += 1)}.csv`);
    writeFileSync(name, content);
    return name;
  };
  assert.ok((await check([text(csv('blog', 1000, 1100)), text(csv('shop', 300, 700))])).rule('the list is cut'));
  const second = `Page,Clicks,Impressions\n${many(300, (i) => `${site}/blog/z${i},50,100`).join('\n')}\n`;
  assert.equal(
    (await check([text(csv('blog', 1000, 1100)), text(second)])).rule('the list is cut'),
    undefined,
    'the second part of one list',
  );
});
test('"Total" is never a search, wherever it stands', () => {
  const read = (rows) => readRows(`Query,Clicks,Impressions\n${rows}\n`).rows.map((x) => x.query);
  assert.deepEqual(read('Total,60,9000\nred,20,2000\nblue,10,1000'), ['red', 'blue']);
  assert.deepEqual(read('red,20,2000\nTotal,20,2000'), ['red']);
});

// ---------- what a fourth review found ----------

test('two parts of a list that is sorted by address: nothing says that it is cut', async () => {
  const part = (from, to) => {
    const name = path.join(work, `${(n += 1)}.csv`);
    const lines = many(to - from, (i) => `${site}/p${String(from + i).padStart(5, '0')},${(i * 7) % 90},1000`);
    writeFileSync(name, `Page,Clicks,Impressions\n${lines.join('\n')}\n`);
    return name;
  };
  assert.equal((await check([part(0, 1000), part(1000, 1300)])).rule('the list is cut'), undefined);
});
