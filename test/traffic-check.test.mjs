import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { isoDates, readRows } from '../skills/vibe-seo/scripts/lib-tables.mjs';
import { findSteps, fromFeed } from '../skills/vibe-seo/scripts/traffic-check.mjs';
import { run } from './helpers/run.mjs';

const work = mkdtempSync(path.join(tmpdir(), 'traffic-check-test-'));
after(() => rmSync(work, { recursive: true, force: true }));
const day = (start, i) => new Date(Date.parse(start) + i * 864e5).toISOString().slice(0, 10);
/** Weekends are weaker, and no two days are alike. */
const wave = (i, base) => Math.round(base * [1, 1.05, 1.02, 0.98, 0.9, 0.6, 0.55][i % 7] * (1 + 0.06 * Math.sin(i * 1.7)));

let n = 0;
async function check(csv, ...args) {
  const files = [csv].flat().map((text) => {
    const file = path.join(work, `${(n += 1)}.${/^\s*[[{]/.test(text) ? 'json' : 'csv'}`);
    writeFileSync(file, text);
    return file;
  });
  const { code, stdout, stderr } = await run('traffic-check.mjs', [...files, '--offline', '--json', ...args]);
  const result = stdout ? JSON.parse(stdout) : {};
  return { code, stderr, ...result, rule: (name) => result.findings?.find((f) => f.rule === name) };
}
const dates = (start, days, clicks, impressions = (i) => clicks(i) * 30) =>
  [
    'Date,Clicks,Impressions,CTR,Position',
    ...Array.from({ length: days }, (_, i) => `${day(start, i)},${Math.round(clicks(i))},${Math.round(impressions(i))},3%,9.1`),
  ].join('\n');

test('a quiet site: weekends are no fall', async () => {
  const r = await check(dates('2026-08-01', 90, (i) => wave(i, 400)));
  assert.equal(r.code, 0);
  assert.equal(r.rule('no clear lasting step in clicks').state, 'pass');
});
test('a small site with noise only', () =>
  assert.equal(
    findSteps(Array.from({ length: 90 }, (_, i) => ({ date: day('2026-08-01', i), clicks: [2, 5, 0, 3, 1, 4, 6, 2][(i * 5) % 8] }))).change,
    null,
  ));
test('one bad day is no lasting change', async () =>
  assert.ok((await check(dates('2026-08-01', 90, (i) => (i === 50 ? 20 : wave(i, 400))))).rule('no clear lasting step in clicks')));
for (const [name, day0, factor] of [
  ['a fall', 60, 0.5],
  ['a rise', 60, 1.6],
])
  test(`${name}: finds the day`, async () => {
    const r = await check(dates('2026-08-01', 90, (i) => wave(i, 400) * (i >= day0 ? factor : 1)));
    assert.ok(r.facts.change.startsWith(day('2026-08-01', day0)), r.facts.change);
  });

test('an update that was announced on the day of the fall, but began later, is not named as the cause', async () => {
  const r = await check(
    dates('2026-10-01', 80, (i) => wave(i, 400) * (day('2026-10-01', i) >= '2026-11-26' ? 0.5 : 1)),
    '--on',
    '2026-11-26',
  );
  assert.match(JSON.stringify(r.findings), /November 2026 core update: 2026-11-10 to 2026-11-24/);
  assert.doesNotMatch(JSON.stringify(r.findings), /December 2026 core/);
});
test('an update that ran then is a possible cause, not the cause', async () => {
  const r = await check(dates('2026-10-01', 80, (i) => wave(i, 400) * (day('2026-10-01', i) >= '2026-12-04' ? 0.6 : 1)));
  const f = r.rule('an update of Google ran then');
  assert.equal(f.state, 'look');
  assert.match(f.evidence.join(), /December 2026 core update/);
});
test('the public list: a start named in the text beats the day of the announcement', () => {
  const update = (begin, end, ...texts) => ({
    begin,
    end,
    external_desc: 'X core update',
    service_name: 'Ranking',
    updates: texts.map((text) => ({ text })),
  });
  assert.deepEqual(
    fromFeed([
      update(
        '2026-11-24T16:00:00Z',
        '2026-12-18T10:00:00Z',
        'Complete.',
        'Released the X core update on December 2, 2026.',
        'Preannounced the X core update.',
      ),
    ]),
    [['X core update', '2026-12-02', '2026-12-18']],
  );
  assert.deepEqual(fromFeed([update('2026-12-16T16:00:00Z', undefined, 'Preannounced the X core update.')]), [
    ['X core update', null, null],
  ]);
  assert.deepEqual(fromFeed([update('2026-05-21T15:00:00Z', '2026-06-02T10:00:00Z', 'Released the X core update.')]), [
    ['X core update', '2026-05-21', '2026-06-02'],
  ]);
});

test('impressions of the wrong year are never compared', async () => {
  const r = await check(
    dates(
      '2025-11-23',
      392,
      (i) => wave(i, 400),
      (i) => wave(i, 400) * (day('2025-11-23', i) <= '2026-04-27' ? 60 : 30),
    ),
  );
  assert.equal(r.rule('impressions cannot be compared').state, 'look');
  assert.doesNotMatch(r.facts['last 28 days against the same weekdays a year earlier'], /impressions/);
  assert.match(r.facts['last 28 days against the 28 before'], /impressions/);
});
test('names the part of the site that fell', async () => {
  const rows = ['Date,Page,Clicks,Impressions,CTR,Position'];
  for (let i = 0; i < 70; i++)
    for (const [p, c] of [
      ['/guides/a', 80],
      ['/guides/b', 70],
      ['/shop/x', 60],
      ['/', 50],
    ])
      rows.push(
        `${day('2026-08-01', i)},https://e.com${p},${Math.round(wave(i, c) * (p.startsWith('/guides') && i >= 45 ? 0.1 : 1))},900,3%,5`,
      );
  const r = await check(rows.join('\n'));
  assert.match(r.facts.where[0], /^\/guides\/\.\.\./);
  assert.match(r.rule('one part explains most of it').what, /^\/guides/);
});
test('rows of the API as JSON', async () => {
  const rows = Array.from({ length: 60 }, (_, i) => ({
    keys: [day('2026-08-01', i), 'https://e.com/a'],
    clicks: wave(i, 90),
    impressions: 1000,
    ctr: 0.09,
    position: 3,
  }));
  assert.equal((await check(JSON.stringify({ rows }), '--dims', 'date,page')).facts.period, '2026-08-01 to 2026-09-29');
  assert.equal((await check(JSON.stringify({ rows }))).code, 2);
});
test('two pages for one query: only when both are shown, and as a question', async () => {
  const head = 'Query,Page,Clicks,Impressions,CTR,Position\n';
  const r = await check(
    `${head}boots,https://e.com/a,10,600,2%,6\nboots,https://e.com/b,9,400,2%,8\nsocks,https://e.com/a,1,2000,1%,9\nsocks,https://e.com/b,1,50,1%,60\n`,
  );
  assert.equal(r.rule('two pages for one query').state, 'look');
  assert.equal(r.rule('two pages for one query').evidence.length, 1);
});
test('two separate lists cannot say which page showed for which query', async () => {
  const r = await check([
    'Top queries,Clicks,Impressions,CTR,Position\nboots,96,14100,0.68%,11.8\n',
    'Top pages,Clicks,Impressions,CTR,Position\nhttps://e.com/a,90,14000,0.6%,11\n',
  ]);
  assert.equal(r.rule('which page showed for which query').state, 'open');
});
// prettier-ignore
const LANGUAGES = [
  ['German', 'Datum;Klicks;Impressionen;CTR;Position\n2026-08-01;1.234;56.789;2,17 %;8,4\n'],
  ['French', 'Date,Clics,Impressions,CTR,Position\n2026-08-01,"1 234","56 789","2,17 %","8,4"\n'],
  ['Spanish', 'Fecha,Clics,Impresiones,CTR,Posición\n2026-08-01,1234,56789,"2,17%","8,4"\n'],
  ['Japanese', '日付,クリック数,表示回数,CTR,掲載順位\n2026-08-01,1234,56789,2.17%,8.4\n'],
  ['Hindi', 'तारीख,क्लिक,इंप्रेशन,CTR,स्थिति\n2026-08-01,"1,234","56,789",2.17%,8.4\n'],
  ['Dutch', 'Datum,Klikken,Vertoningen,CTR,Positie\n2026-08-01,1234,56789,"2,17%","8,4"\n'],
  ['Swiss', 'Datum;Klicks;Impressionen;CTR;Position\n01.08.2026;1’234;56’789;2.17%;8.4\n'],
  ['a language that the script does not know', 'Päivä,Klikkaukset x,Näyttökerrat,CTR %,Sijainti\n2026-08-01,1234,56789,"2,17 %","8,4"\n'],
  ['with a tab', 'Date\tClicks\tImpressions\tCTR\tPosition\n2026-08-01\t1,234\t56,789\t2.17%\t8.4\n'],
];
for (const [name, csv] of LANGUAGES)
  test(`reads a file: ${name}`, () => {
    const { rows, has } = readRows(csv);
    assert.deepEqual([has, rows[0].clicks, rows[0].impressions, rows[0].ctr, rows[0].position], [['date'], 1234, 56789, 2.17, 8.4]);
  });
for (const [name, csv, list] of [
  ['Japanese queries', '上位のクエリ,クリック数,表示回数,CTR,掲載順位\nパン,12,345,3.4%,8.4\n', 'query'],
  ['Italian pages', 'Pagine principali,Clic,Impressioni,CTR,Posizione\nhttps://e.com/a,12,345,"3,4%","8,4"\n', 'page'],
  ['an unknown language with addresses', 'Sivut,Klikkaukset,Näyttökerrat,CTR,Sijainti\nhttps://e.com/a,12,345,"3,4 %","8,4"\n', 'page'],
])
  test(`reads a list: ${name}`, () => {
    const { rows, has } = readRows(csv);
    assert.deepEqual([has, rows[0].clicks, rows[0].impressions], [[list], 12, 345]);
  });
test('dates in other ways, and dates that could mean two days', () => {
  assert.deepEqual(isoDates(['11/27/2026', '11/28/2026']), ['2026-11-27', '2026-11-28']);
  assert.deepEqual(isoDates(['27/11/2026', '1/12/2026']), ['2026-11-27', '2026-12-01']);
  assert.deepEqual(isoDates(['27.11.2026', '1.12.26']), ['2026-11-27', '2026-12-01']);
  assert.deepEqual(isoDates(['Nov 27, 2026', 'December 1, 2026']), ['2026-11-27', '2026-12-01']);
  assert.deepEqual(isoDates(['20261127']), ['2026-11-27']);
  assert.throws(() => isoDates(['03/04/2026', '04/04/2026']), /must look like/);
});
test('Indian numbers, and a cell that is no number', async () => {
  const r = await check(
    'Top queries,Clicks,Impressions,CTR,Position\nshoes,"1,23,456","12,34,567",10%,3.2\nboots,n/a,10,0%,4\nsocks,–,0,0%,–\n',
  );
  assert.match(r.facts['query (3 rows)'], /^123,456 clicks, 1,234,577 impressions/);
  assert.match(r.rule('the file').what, /^1 cell is no number/, 'a dash means nothing, and that is no fault');
});
test('a comparison of two periods: which numbers are the current ones', async () => {
  const names = (a, b) => ['Clicks', 'Impressions', 'CTR', 'Position'].flatMap((x) => [`${a} ${x}`, `${b} ${x}`]).join();
  const now = await check(`Top queries,${names('Last 28 days', 'Previous 28 days')}\nboots,15,1200,900,29000,2%,4%,9,3\n`);
  assert.match(now.facts['query (1 rows)'], /^15 clicks, 900 impressions/);
  assert.match(now.facts['clicks against the period before'], /^15 against 1,200 \(-99%\): more than chance/);
  assert.deepEqual(now.rule('fell more than chance').evidence, ['boots: 1,200 -> 15 clicks (-99%)']);
  const turned = await check(`Top queries,${names('Previous 28 days', 'Last 28 days')}\nboots,1200,15,29000,900,4%,2%,3,9\n`);
  assert.match(turned.facts['query (1 rows)'], /^15 clicks/);
});
test('a fall of nine days is found, and the last days are never called fine', async () => {
  const r = await check(dates('2026-08-01', 90, (i) => wave(i, 1000) * (i >= 81 ? 0.5 : 1)));
  assert.ok(r.facts.change.startsWith(day('2026-08-01', 81)), r.facts.change);
  const quiet = await check(dates('2026-08-01', 90, (i) => wave(i, 1000) * (i >= 86 ? 0.5 : 1)));
  assert.match(quiet.rule('the last days').what, /after 2026-10-23 cannot be told yet/);
});
test('a holiday that ended is no lasting change', async () => {
  const r = await check(dates('2025-11-01', 120, (i) => wave(i, 900) * (i >= 49 && i < 65 ? 0.35 : 1)));
  assert.equal(r.facts.change, undefined);
  assert.match(r.rule('steps that went back').evidence.join(), /^2025-12-20 to 2026-01-04/);
  const both = await check(dates('2025-11-01', 150, (i) => wave(i, 900) * (i >= 49 && i < 65 ? 0.35 : i >= 110 ? 0.7 : 1)));
  assert.ok(both.facts.change.startsWith(day('2025-11-01', 110)), both.facts.change);
});
test('traffic that stopped: the file ends early, and that is said', async () => {
  const r = await check(dates('2026-08-01', 90, (i) => wave(i, 400)));
  assert.equal(r.rule('the file ends early').state, 'look');
});
test('days without a row in the middle count as no clicks', async () => {
  const lines = dates('2026-08-01', 90, (i) => wave(i, 400)).split('\n');
  const r = await check([...lines.slice(0, 41), ...lines.slice(61)].join('\n'));
  assert.match(r.rule('steps that went back').evidence.join(), /^2026-09-10 to 2026-09-29/);
});
test('--on near the end compares the same weekdays', async () => {
  const week = (i) => (i % 7 < 5 ? 1000 : 200);
  const r = await check(dates('2026-08-03', 82, week), '--on', '2026-10-21');
  assert.match(r.facts.change, /3 days against the same weekdays a week before, \+0%/);
});
test('two exports one after the other are read as one', async () => {
  const both = dates('2026-08-01', 90, (i) => wave(i, 400) * (i >= 45 ? 0.4 : 1)).split('\n');
  const r = await check([both.slice(0, 50).join('\n'), [both[0], ...both.slice(46)].join('\n')]);
  assert.equal(r.facts.period, '2026-08-01 to 2026-10-29');
  assert.ok(r.facts.change.startsWith(day('2026-08-01', 45)), r.facts.change);
});
test('hidden queries are a subject only where the file has queries', async () => {
  assert.equal((await check(dates('2026-08-01', 90, (i) => wave(i, 400)))).rule('hidden queries'), undefined);
  assert.equal((await check('Top queries,Clicks,Impressions,CTR,Position\nrye bread,10,100,10%,3\n')).rule('hidden queries').state, 'open');
});
test('a file without clicks: exit code 2', async () => assert.equal((await check('Name,City\nA,B\n')).code, 2));
