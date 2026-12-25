import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { readAnalytics } from '../skills/vibe-seo/scripts/lib-tables.mjs';
import { run } from './helpers/run.mjs';

const work = mkdtempSync(path.join(tmpdir(), 'analytics-check-test-'));
after(() => rmSync(work, { recursive: true, force: true }));
const day = (i) => new Date(Date.parse('2026-08-01') + i * 864e5).toISOString().slice(0, 10);
let n = 0;
const file = (content) => {
  const text = typeof content === 'string' ? content : JSON.stringify(Array.isArray(content) ? { rows: content, totals: [{}] } : content);
  const name = path.join(work, `${(n += 1)}.${/^\s*[[{]/.test(text) ? 'json' : 'csv'}`);
  writeFileSync(name, text);
  return name;
};
async function check(reports, ...search) {
  const args = search.flatMap((x) => ['--search', file(x)]);
  const { code, stdout, stderr } = await run('analytics-check.mjs', [...reports.map(file), '--json', ...args]);
  const result = stdout ? JSON.parse(stdout) : {};
  return { code, stderr, ...result, rule: (name) => result.findings?.find((f) => f.rule === name) };
}
const visit = (sessionSource, sessionMedium, sessions, more = {}) => ({
  hostName: 'example.com',
  sessionSource,
  sessionMedium,
  sessions,
  engagedSessions: Math.round(sessions * 0.6),
  keyEvents: 0,
  ...more,
});

// ---------- reading ----------

test('the same report from the API, from a server with other spelling, from a connector and from the screen', () => {
  const api = JSON.stringify({
    dimensionHeaders: [{ name: 'hostName' }, { name: 'date' }],
    metricHeaders: [{ name: 'sessions' }, { name: 'engagedSessions' }],
    rows: [{ dimensionValues: [{ value: 'example.com' }, { value: '20261201' }], metricValues: [{ value: '1200' }, { value: '700' }] }],
    rowCount: 1,
  });
  const snake = api.replace(/[a-z]+(Headers|Values|Count)/g, (x) => x.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`));
  const connector = JSON.stringify({
    result: { rows: [{ hostName: 'example.com', date: '20261201', sessions: 1200, engagedSessions: 700 }] },
  });
  const screen =
    '# ----------------\n# Traffic\n# Start date: 20261201\n#\nHostname,Date,Sessions,Engaged sessions\nexample.com,20261201,"1,200",700\n,,"1,200",700\n';
  for (const text of [api, snake, connector, screen]) {
    const { rows, has } = readAnalytics(text);
    assert.deepEqual(rows, [{ hostName: 'example.com', date: '2026-12-01', sessions: 1200, engaged: 700 }], text.slice(0, 60));
    assert.deepEqual(has.sort(), ['date', 'hostName']);
  }
});
test('source and medium in one column are taken apart, and warnings of the API are passed on', () => {
  const x = readAnalytics('Session source / medium,Sessions\ngoogle / organic,12\n(not set),3\n');
  assert.deepEqual(
    x.rows.map((r) => [r.source, r.medium]),
    [
      ['google', 'organic'],
      ['(not set)', '(not set)'],
    ],
  );
  const api = { rows: [{ hostName: 'a', sessions: 1 }], metadata: { subjectToThresholding: true, dataLossFromOtherRow: true } };
  assert.equal(readAnalytics(JSON.stringify(api)).notes.length, 2);
});
test('the line with the totals is left out, a visit without a landing page is not', () => {
  const pages = (csv) => readAnalytics(csv).rows.map((r) => [r.landingPage, r.sessions]);
  const rows = 'Landing page,Sessions\n';
  assert.deepEqual(pages(`${rows},1500\n/,1000\n,400\n/a,100\n`), [
    ['/', 1000],
    ['', 400],
    ['/a', 100],
  ]);
  assert.deepEqual(pages(`${rows}/,1000\n/a,100\nTotals,1100\n`).length, 2);
});
test('names with _, numbers with a fraction, numbers that nobody can read, a second table', () => {
  const x = readAnalytics(
    JSON.stringify({
      rows: [
        { landing_page: '/a', session_source: 'x', engaged_sessions: '1,234', key_events: '12.5' },
        { landing_page: '/b', session_source: 'x', engaged_sessions: '1.2K', key_events: '3.125' },
      ],
    }),
  );
  assert.deepEqual(
    x.rows.map((r) => [r.engaged, r.keyEvents]),
    [
      [1234, 12.5],
      [0, 3.125],
    ],
  );
  assert.deepEqual(x.notes, ['1 cell is no number and counts as 0']);
  const two = readAnalytics('Landing page,Sessions\n/a,120\n\nCountry,Sessions\nIndia,120\n');
  assert.deepEqual(two.rows, [{ landingPage: '/a', sessions: 120 }]);
  assert.match(two.notes[0], /more than one table/);
  assert.deepEqual(readAnalytics('Landing page,Sessions\n/a,120\n\n\n').notes, [], 'empty lines at the end are no table');
});
test('a report is complete when it holds as many rows as it names', async () => {
  const rows = (from, k) => Array.from({ length: k }, (_, i) => ({ landingPage: `/p${from + i}`, sessions: 5 }));
  const part = (from, k, rowCount) => ({ rows: rows(from, k), rowCount });
  const cut = (r) => r.findings.find((f) => /cut$/.test(f.rule));
  assert.equal(cut(await check([part(0, 25, 25)])), undefined);
  assert.equal(cut(await check([part(0, 1000, 1500), part(1000, 500, 1500)])), undefined);
  assert.match(cut(await check([part(0, 1000, 4000), part(1000, 1000, 4000)])).what, /^it ends after 2,000 rows of 4,000/);
  assert.equal(cut(await check([{ rows: rows(0, 25) }])).rule, 'the report may be cut');
});
test('two reports with other columns are one, a column nobody knows is added up', async () => {
  const [counts, marks] = [
    { eventName: 'generate_lead', eventCount: 40 },
    { eventName: 'generate_lead', keyEvents: 20 },
  ];
  assert.deepEqual((await check([[counts], [marks]])).rule('fewer key events than events').evidence, ['generate_lead: 20 of 40']);
  const browser = (landingPage, name, sessions) => ({ landingPage, browser: name, sessions, keyEvents: 5 });
  const parts = [[browser('/a', 'Chrome', 100), browser('/a', 'Safari', 100)], [browser('/c', 'Chrome', 10)]];
  assert.equal((await check(parts)).rule('pages where the results begin').evidence[0], '/a: 10 key events in 200 visits');
  const twice = await check([[{ landingPage: '/a', sessions: 1 }], [{ landingPage: '/a', sessions: 2 }]]);
  assert.match(twice.stderr, /Give one period at a time/);
});
test('a list of Search Console is no report of Analytics: exit code 2', async () => {
  const r = await check([[{ page: '/a', clicks: 1, impressions: 2, position: 3 }]]);
  assert.equal(r.code, 2);
  assert.match(r.stderr, /no report of Analytics/);
});

// ---------- host names ----------

test('several host names, a test copy, a bare server address and a translation are told apart', async () => {
  const hosts = {
    'example.com': 900,
    'www.example.com': 50,
    'old-example.com': 400,
    'localhost:3000': 9,
    '203.0.113.7': 3,
    'example-com.translate.goog': 5,
  };
  const r = await check([Object.entries(hosts).map(([hostName, sessions]) => ({ hostName, sessions }))]);
  assert.deepEqual(r.rule('one property, several host names').evidence, ['example.com: 950 visits', 'old-example.com: 400 visits']);
  assert.deepEqual(r.rule('visits of a test copy are counted').evidence, ['localhost:3000: 9 visits']);
  assert.deepEqual(r.rule('the site opens under the bare address of its server').evidence, ['203.0.113.7: 3 visits']);
  assert.equal(r.rule('read through Google Translate').state, 'info');
});
test('www and a stray host are no second site', async () => {
  const r = await check([
    [
      { hostName: 'example.com', sessions: 900 },
      { hostName: 'www.example.com', sessions: 200 },
      { hostName: 'copy.example.net', sessions: 2 },
    ],
  ]);
  assert.equal(r.rule('one property, several host names'), undefined);
});
test('without hostName that is said, because every comparison depends on it', async () =>
  assert.equal((await check([[{ sessionSource: 'google', sessionMedium: 'organic', sessions: 10 }]])).rule('host names').state, 'open'));

// ---------- sources ----------

test('self-referrals, payment pages, test copies and links without a known medium', async () => {
  const r = await check([
    [
      visit('google', 'organic', 500),
      visit('(direct)', '(none)', 100),
      visit('example.com', 'referral', 12),
      visit('checkout.stripe.com', 'referral', 8),
      visit('localhost:8080', 'referral', 4),
      visit('poster', 'print', 20),
      visit('instagram_bio', '(not set)', 14),
      visit('newsletter', 'email', 30),
      visit('perplexity', '(not set)', 3),
      visit('partner.org', 'referral', 25),
    ],
  ]);
  assert.deepEqual(r.rule('the site sends visits to itself').evidence, ['example.com / referral: 12 visits']);
  assert.deepEqual(r.rule('a payment or sign-in page gets the credit').evidence, ['checkout.stripe.com / referral: 8 visits']);
  assert.deepEqual(r.rule('visits that come from a test copy').evidence, ['localhost:8080 / referral: 4 visits']);
  assert.deepEqual(r.rule('your own links without a medium that Analytics knows').evidence, [
    'poster / print: 20 visits',
    'instagram_bio / (not set): 14 visits',
  ]);
});
test('a healthy site: nothing to look at', async () => {
  const r = await check([
    [
      visit('google', 'organic', 500),
      visit('(direct)', '(none)', 200),
      visit('newsletter', 'email', 30),
      visit('partner.org', 'referral', 25),
    ],
  ]);
  assert.deepEqual(
    r.findings.filter((f) => f.state === 'look'),
    [],
  );
});
test('with the channel in the report, the channel decides and not a list in the script', async () => {
  const r = await check([
    [
      visit('google', 'organic', 500, { sessionDefaultChannelGroup: 'Organic Search' }),
      visit('whatsapp', 'broadcast', 20, { sessionDefaultChannelGroup: 'Organic Social' }),
      visit('poster', 'print', 20, { sessionDefaultChannelGroup: 'Unassigned' }),
    ],
  ]);
  assert.deepEqual(r.rule('your own links without a medium that Analytics knows').evidence, ['poster / print: 20 visits']);
});
test('one place with several names', async () => {
  const r = await check([
    [visit('google', 'organic', 50), visit('ig', 'social', 5), visit('Instagram_bio', 'social', 9), visit('instagram.com', 'referral', 40)],
  ]);
  assert.deepEqual(r.rule('one place, several names').evidence, ['instagram: Instagram_bio / social: 9 visits, ig / social: 5 visits']);
});
test('AI assistants are added up over all channels, and compared with chance in mind', async () => {
  const more = (sessionDefaultChannelGroup, sessionKeyEventRate) => ({ sessionDefaultChannelGroup, sessionKeyEventRate, keyEvents: 60 });
  const rows = (rate) => [
    visit('google', 'organic', 5000, more('Organic Search', 0.01)),
    visit('chatgpt.com', 'ai-assistant', 100, more('AI Assistant', rate)),
    visit('chatgpt.com', 'referral', 40, more('Referral', 0.05)),
    visit('perplexity.ai', 'referral', 10, more('Referral', 0)),
    visit('claims.ai-news.com', 'referral', 70, more('Referral', 0)),
  ];
  const r = await check([rows(0.08)]);
  assert.match(r.rule('visits from AI assistants').what, /^150 by source, spread over 2 channels/);
  assert.equal(r.rule('visits from AI assistants bring more results').state, 'info');
  assert.match(
    r.facts['visits by source'].join(),
    /AI assistants: 150, 60% engaged, 180 key events, 10 visits with one \(true rate between 3\.7% and 12%\)/,
  );
  assert.equal((await check([rows(0.01)])).rule('visits from AI assistants bring more results'), undefined);
});
test('many key events of a few visitors prove nothing: no range, no "more results"', async () => {
  const r = await check([[visit('google', 'organic', 2000, { keyEvents: 100 }), visit('chatgpt.com', 'referral', 40, { keyEvents: 40 })]]);
  assert.equal(r.rule('visits from AI assistants bring more results'), undefined);
  assert.equal(r.rule('which source brings more results').state, 'open');
  assert.match(r.facts['visits by source'].join(), /AI assistants: 40, 60% engaged, 40 key events \(100\.0 for 100 visits\)/);
});
test('without the channel, a source that Google knows is no fault', async () => {
  const known = [
    visit('instagram', 'bio', 9),
    visit('facebook.com', 'post', 8),
    visit('youtube', 'description', 7),
    visit('email', 'news', 6),
  ];
  const r = await check([[visit('google', 'organic', 500), ...known, visit('poster', 'print', 5)]]);
  assert.deepEqual(r.rule('your own links without a medium that Analytics knows').evidence, ['poster / print: 5 visits']);
});
test('test.de and dev.to are names, staging.example.com is a copy', async () => {
  const r = await check([
    [
      visit('dev.to', 'referral', 400, { hostName: 'www.test.de' }),
      visit('google', 'organic', 5000, { hostName: 'www.test.de' }),
      visit('google', 'organic', 5, { hostName: 'staging.test.de' }),
      visit('google', 'organic', 4, { hostName: 'shop-dev.test.co.uk' }),
      visit('google', 'organic', 3, { hostName: '172.16.0.9' }),
    ],
  ]);
  assert.deepEqual(r.rule('visits of a test copy are counted').evidence, [
    'staging.test.de: 5 visits',
    'shop-dev.test.co.uk: 4 visits',
    '172.16.0.9: 3 visits',
  ]);
  assert.equal(r.rule('visits that come from a test copy'), undefined);
  assert.deepEqual(r.facts['host names'], ['test.de: 5,400 visits']);
  const small = await check([[visit('google', 'organic', 90, { hostName: 'baker.netlify.app' })]]);
  assert.equal(small.rule('visits of a test copy are counted'), undefined, 'a small site can live there for good');
});
test('many visits without a source that leave at once', async () => {
  const rows = (engagedSessions) => [visit('google', 'organic', 500), visit('(direct)', '(none)', 500, { engagedSessions })];
  assert.equal((await check([rows(100)])).rule('many visits without a source leave at once').state, 'look');
  assert.equal((await check([rows(280)])).rule('many visits without a source leave at once'), undefined);
});

// ---------- events ----------

const event = (eventName, eventCount, keyEvents) => ({ eventName, eventCount, keyEvents });
test('steps counted as results, results without a mark, a checkout without a purchase', async () => {
  const r = await check([
    [
      event('page_view', 9000, 0),
      event('cta_click', 60, 60),
      event('generate_lead', 40, 20),
      event('contact_submit', 12, 0),
      event('begin_checkout', 9, 0),
    ],
  ]);
  assert.match(r.rule('steps are counted as results').what, /^75% of all key events/);
  assert.deepEqual(r.rule('these look like results and are not marked').evidence, ['contact_submit: 12']);
  assert.match(r.rule('fewer key events than events').what, /younger .* or it counts once/);
  assert.deepEqual(r.rule('fewer key events than events').evidence, ['generate_lead: 20 of 40']);
  assert.equal(r.rule('a checkout, but never a purchase').state, 'look');
});
test('a word inside another word is no result', async () => {
  const r = await check([
    [event('facebook_click', 30, 30), event('ebook_view', 20, 20), event('unsubscribe', 9, 0), event('formSubmit', 8, 0)],
  ]);
  assert.deepEqual(r.rule('steps are counted as results').evidence, ['facebook_click: 30', 'ebook_view: 20']);
  assert.deepEqual(r.rule('these look like results and are not marked').evidence, ['formSubmit: 8']);
});
test('a shop that is measured well', async () => {
  const r = await check([[event('page_view', 9000, 0), event('begin_checkout', 90, 0), event('purchase', 40, 40)]]);
  assert.deepEqual(
    r.findings.filter((f) => f.state === 'look'),
    [],
  );
});

// ---------- time ----------

const daily = (length, sessions, views = (i) => sessions(i) * 2) =>
  Array.from({ length }, (_, i) => ({
    date: day(i).replaceAll('-', ''),
    hostName: 'example.com',
    sessionSource: 'google',
    sessionMedium: 'organic',
    sessions: Math.round(sessions(i)),
    screenPageViews: Math.round(views(i)),
  }));
const wave = (i, base) => base * [1, 1.05, 1.02, 0.98, 0.9, 0.6, 0.55][i % 7] * (1 + 0.05 * Math.sin(i * 1.7));

test('page views that double are found, a normal wave is not', async () => {
  const twice = await check([
    daily(
      60,
      (i) => wave(i, 100),
      (i) => wave(i, 100) * (i >= 40 ? 4 : 2),
    ),
  ]);
  assert.match(twice.rule('page views may be counted twice').what, new RegExp(day(40)));
  assert.equal((await check([daily(60, (i) => wave(i, 100))])).rule('page views may be counted twice'), undefined);
});
test('days without any visit on a busy site', async () => {
  const rows = daily(60, (i) => wave(i, 100)).filter((_, i) => i !== 30 && i !== 31);
  assert.deepEqual((await check([rows])).rule('days without a single visit').evidence, [`${day(30)}, ${day(31)}`]);
});
const clicks = (length, value) =>
  Array.from({ length }, (_, i) => ({ date: day(i), clicks: Math.round(value(i)), impressions: 5000, position: 5 }));
test('visits halve and clicks do not: the measuring changed, with the day', async () => {
  const r = await check(
    [daily(90, (i) => wave(i, 90) * (i >= 70 ? 0.5 : 1))],
    clicks(90, (i) => wave(i, 100)),
  );
  const found = r.rule('the measuring changed, not only the traffic');
  const at = Date.parse(/from about (\S+)/.exec(found.what)[1]);
  assert.ok(Math.abs(at - Date.parse(day(70))) <= 3 * 864e5, found.what);
});
test('the tag stops and never comes back: that is said, and nothing is called fine', async () => {
  const r = await check(
    [daily(40, (i) => wave(i, 90))],
    clicks(60, () => 100),
  );
  assert.match(
    r.rule('clicks go on, visits end').what,
    new RegExp(`^Search Console has 100 clicks a day after ${day(39)}, up to ${day(59)}`),
  );
  assert.equal(r.rule('visits for each click stay the same'), undefined);
});
test('visits of Google end, those of others go on: the days without a visit count', async () => {
  const mails = daily(60, () => 20).map((x) => ({ ...x, sessionSource: 'news', sessionMedium: 'email' }));
  const r = await check(
    [[...daily(40, () => 100), ...mails]],
    clicks(60, () => 100),
  );
  assert.match(r.rule('days with clicks and no visit').what, /^20 days on example\.com/);
  assert.match(r.rule('the measuring changed, not only the traffic').what, /0\.00 visits for each click/);
});
test('a second site in the property does not change the first one', async () => {
  const blog = daily(60, () => 80).slice(40);
  const r = await check(
    [[...daily(60, () => 100), ...blog.map((x) => ({ ...x, hostName: 'blog.example.net' }))]],
    clicks(60, () => 100),
  );
  assert.equal(r.rule('visits for each click over time').state, 'open');
  assert.equal(r.rule('the number of visits changed for good'), undefined);
  assert.match(r.facts.days, /on example\.com$/);
  const known = await check(
    [[...daily(60, () => 100), ...blog.map((x) => ({ ...x, hostName: 'blog.example.net' }))]],
    clicks(60, () => 100),
    [{ page: 'https://example.com/', clicks: 6000, impressions: 90_000, position: 5 }],
  );
  assert.equal(known.rule('visits for each click stay the same').state, 'pass');
});
test('visits and clicks fall together: that is no fault of the measuring', async () => {
  const r = await check(
    [daily(90, (i) => wave(i, 90) * (i >= 70 ? 0.5 : 1))],
    clicks(90, (i) => wave(i, 100) * (i >= 70 ? 0.5 : 1)),
  );
  assert.equal(r.rule('visits for each click stay the same').state, 'pass');
});
test('few clicks a day: too little to judge', async () => {
  const r = await check(
    [daily(90, (i) => wave(i, 9))],
    clicks(90, (i) => wave(i, 10)),
  );
  assert.equal(r.rule('visits for each click over time').state, 'open');
});

test('a list by date beside a report by page, and the other way round, compare nothing and do not stop', async () => {
  const pages = await check(
    [[{ landingPage: '/a', sessions: 5 }]],
    clicks(30, () => 100),
  );
  assert.deepEqual([pages.code, pages.facts['Google clicks and visits']], [0, undefined]);
  const dates = await check([daily(30, () => 100).map(({ sessionSource, sessionMedium, ...x }) => x)], [found('/a', 100)]);
  assert.equal(dates.code, 0);
});

// ---------- pages ----------

const lands = (landingPage, sessions, keyEvents = 0, hostName = 'example.com') => ({
  ...visit('google', 'organic', sessions),
  landingPage,
  keyEvents,
  hostName,
});
const found = (page, count) => ({ page: `https://www.example.com${page}`, clicks: count, impressions: count * 30, position: 5 });

test('clicks without visits on one page: the tag is missing there', async () => {
  const pages = ['/a', '/b', '/c', '/d/'];
  const r = await check(
    [[...pages.map((p) => lands(p.replace(/\/$/, ''), 90)), lands('/broken', 4), lands('/a', 800, 0, 'old-example.com')]],
    [...pages.map((p) => found(p, 100)), found('/broken', 100), found('/broken#part', 5)],
  );
  assert.deepEqual(r.rule('clicks arrive, visits do not').evidence, ['/broken: 105 clicks, 4 visits']);
  assert.match(r.facts['Google clicks and visits'], /^364 visits \(google \/ organic\) for 505 clicks on example\.com/);
  assert.equal(r.rule('more visits than clicks can bring'), undefined);
});
test('visits of other sources are not compared with clicks of Google', async () => {
  const r = await check(
    [[lands('/a', 90), { ...lands('/a', 900), sessionSource: 'newsletter', sessionMedium: 'email' }]],
    [found('/a', 100)],
  );
  assert.match(r.facts['Google clicks and visits'], /^90 visits/);
});
test('the home page is a page, and (not set) is none', async () => {
  for (const none of ['(not set)', '']) {
    const r = await check([[lands('/', 500, 5), lands(none, 100)]]);
    assert.match(r.rule('visits without a landing page').what, /^100 of 600/);
    assert.deepEqual(r.rule('pages where the results begin').evidence, ['/: 5 key events in 500 visits']);
  }
  const alone = [
    ['/', 1000],
    ['', 400],
    ['/a', 100],
  ].map(([landingPage, sessions]) => ({ landingPage, sessions }));
  assert.match((await check([alone])).rule('visits without a landing page').what, /^400 of 1,500/);
});
test('no token and no e-mail address in the report', async () => {
  const r = await check([[lands('/reset?token=SECRET1&email=asha@mail.test', 500, 5), lands('/u/asha@mail.test', 400, 4)]]);
  assert.ok(!/SECRET1|asha/.test(JSON.stringify(r)), JSON.stringify(r));
  assert.match(r.rule('pages where the results begin').evidence[0], /^\/reset\?token=hidden&email=hidden: 5/);
});
test('a page with many visits and no result is named only when that is no chance', async () => {
  const r = await check([[lands('/shop', 1000, 40), lands('/guide', 700), lands('/small', 60)]]);
  assert.deepEqual(r.rule('many visits, never a result').evidence, ['/guide: 700 visits']);
});

// ---------- what a second review found ----------

test('two periods in one report: the first one counts, and that is said', () => {
  const rows = [
    { landingPage: '/a', dateRange: 'date_range_1', sessions: 900, keyEvents: 9 },
    { landingPage: '/a', dateRange: 'date_range_0', sessions: 100, keyEvents: 10 },
  ];
  const x = readAnalytics(JSON.stringify({ rows }));
  assert.deepEqual(x.rows, [{ landingPage: '/a', sessions: 100, keyEvents: 10 }]);
  assert.match(x.notes[0], /2 periods .* Only "date_range_0" was read/);
});
test('parts of a report with a column nobody knows are added', async () => {
  const part = (deviceModel, sessions) => ({
    rows: daily(30, () => sessions).map((x) => ({ ...x, deviceModel })),
    rowCount: 60,
  });
  const r = await check(
    [part('iPhone', 70), part('Pixel', 30)],
    clicks(30, () => 100),
  );
  assert.deepEqual(r.facts['host names'], ['example.com: 3,000 visits']);
  assert.equal(r.rule('the report is cut'), undefined);
  assert.match((await check([part('iPhone', 70)])).rule('the report is cut').what, /30 rows of 60/);
});
test('a site that moves to another name of its domain, and one for phones: no false alarm about the tag', async () => {
  const on = (hostName, rows) => rows.map((x) => ({ ...x, hostName }));
  const list = clicks(60, () => 100);
  const moved = await check(
    [
      [
        ...on(
          'www.example.com',
          daily(30, () => 90),
        ),
        ...on('shop.example.com', daily(60, () => 92).slice(30)),
      ],
    ],
    list,
  );
  assert.equal(moved.rule('days with clicks and no visit'), undefined);
  assert.equal(moved.rule('visits for each click over time').state, 'open', 'without the pages nobody can tell');
  const names = ['www', 'shop'].map((x) => ({ page: `https://${x}.example.com/`, clicks: 3000, impressions: 90_000, position: 5 }));
  const told = await check(
    [
      [
        ...on(
          'www.example.com',
          daily(30, () => 90),
        ),
        ...on('shop.example.com', daily(60, () => 92).slice(30)),
      ],
    ],
    list,
    names,
  );
  assert.equal(told.rule('visits for each click stay the same').state, 'pass');
  const phones = on(
    'm.example.com',
    daily(60, (i) => (i < 30 ? 40 : 70)),
  );
  const both = await check([[...daily(60, (i) => (i < 30 ? 60 : 30)), ...phones]], list);
  assert.equal(both.rule('the measuring changed, not only the traffic'), undefined);
});
test('a small site: a day without a visit is chance. One day more in Search Console is no dead tag', async () => {
  const few = await check(
    [daily(60, (i) => (i % 5 ? 2 : 0))],
    clicks(60, () => 12),
  );
  assert.equal(few.rule('days with clicks and no visit'), undefined);
  const late = await check(
    [daily(59, () => 90)],
    clicks(60, () => 100),
  );
  assert.equal(late.rule('clicks go on, visits end'), undefined);
  assert.equal(late.rule('visits for each click stay the same').state, 'pass');
});
test('"(other)" is no visit without a page', async () => {
  const page = (landingPage, sessions, keyEvents) => ({ landingPage, sessions, keyEvents });
  const r = await check([[page('/a', 5000, 50), page('(other)', 4000, 0), page('(not set)', 100, 0)]]);
  assert.equal(r.rule('visits without a landing page'), undefined);
  assert.equal(r.rule('many visits, never a result'), undefined);
});
test('a test copy is one of your own, not a page of another company', async () => {
  const r = await check([
    [visit('google', 'organic', 500), visit('preview.mailerlite.com', 'referral', 9), visit('staging.example.com', 'referral', 7)],
  ]);
  assert.deepEqual(r.rule('visits that come from a test copy').evidence, ['staging.example.com / referral: 7 visits']);
});
test('names of events: a bookmark and a video are no result, formsubmit is one', async () => {
  const event = (eventName, eventCount) => ({ eventName, eventCount, keyEvents: 0 });
  const r = await check([[event('video_complete', 90), event('bookmark_added', 80), event('formsubmit', 40), event('table_booking', 5)]]);
  assert.deepEqual(r.rule('these look like results and are not marked').evidence, ['formsubmit: 40', 'table_booking: 5']);
});
test('a metric that the first row leaves out, a chart before the table, and a line of remarks after it', () => {
  const rows = [
    { landingPage: '/a', sessions: 100 },
    { landingPage: '/b', sessions: 900, keyEvents: 50 },
  ];
  assert.deepEqual(readAnalytics(JSON.stringify({ rows })).counts, ['sessions', 'keyEvents']);
  const chart = readAnalytics('Nth day,Sessions\n0,5\n1,7\n\nLanding page,Sessions\n/a,5\n/b,7\n');
  assert.deepEqual(chart.rows, [
    { landingPage: '/a', sessions: 5 },
    { landingPage: '/b', sessions: 7 },
  ]);
  const two = readAnalytics('Landing page,Sessions\n/a,5\n# Countries\nCountry,Sessions\nIndia,120\n');
  assert.deepEqual(two.rows, [{ landingPage: '/a', sessions: 5 }]);
});
test('a cut report with a line of totals, and key events with a fraction', () => {
  const lines = Array.from({ length: 5000 }, (_, i) => `/p${i},2`).join('\n');
  assert.equal(readAnalytics(`Landing page,Sessions\nGrand total,10000\n${lines}\n`).cut, true);
  const keys = (cell) => readAnalytics(`Landing page,Sessions,Key events\n/a,1000,${cell}\n/b,900,3.5\n`).rows[0].keyEvents;
  assert.equal(keys('12.125'), 12.125);
  const lone = readAnalytics('Landing page,Sessions,Key events\n/a,1000,12.125\n');
  assert.match(lone.notes[0], /"12\.125" can be a fraction or thousands/);
});

// ---------- what a third review found ----------

test('a tag that dies on www is found, however many visits another name of the domain has', async () => {
  const on = (hostName, rows) => rows.map((x) => ({ ...x, hostName }));
  const list = clicks(60, () => 100);
  const page = (host) => ({ page: `https://${host}/`, clicks: 3000, impressions: 90_000, position: 5 });
  const report = [
    ...on(
      'www.example.com',
      daily(40, () => 95),
    ),
    ...on(
      'blog.example.com',
      daily(60, () => 400),
    ),
  ];
  const known = await check([report], list, [page('www.example.com')]);
  assert.equal(known.rule('days with clicks and no visit').state, 'look');
  assert.equal(known.rule('visits for each click stay the same'), undefined);
  const unknown = await check([report], list);
  assert.equal(unknown.rule('visits for each click over time').state, 'open');
  assert.equal(unknown.rule('visits for each click stay the same'), undefined);
});
test('two periods with a column of money are not added up', async () => {
  const report = (n) =>
    `Landing page,Sessions,Campaign cost\n${Array.from({ length: 30 }, (_, i) => `/p${i},${n + i},₹${200 + n + i}`).join('\n')}\n`;
  assert.match((await check([report(100), report(200)])).stderr, /two periods\?/);
  const names = (kind, n) => `Landing page,Sessions,Kind\n${Array.from({ length: 30 }, (_, i) => `/p${i},${n + i},${kind}`).join('\n')}\n`;
  const parts = await check([names('new', 200), names('old', 100)]);
  assert.match(parts.rule('the report').what, /differ only in "Kind"/);
});
test('hours and ids are written as numbers and still part the rows', () => {
  const api = (name) =>
    JSON.stringify({
      dimensionHeaders: [{ name: 'date' }, { name }],
      metricHeaders: [{ name: 'sessions' }],
      rows: Array.from({ length: 24 }, (_, i) => ({
        dimensionValues: [{ value: '20261201' }, { value: String(i) }],
        metricValues: [{ value: '5' }],
      })),
      rowCount: 48,
    });
  for (const name of ['hour', 'sessionCampaignId', 'customEvent:step']) {
    const x = readAnalytics(api(name));
    assert.deepEqual([x.rows.length, x.rows[0].sessions, x.parts.length], [1, 120, 24], name);
  }
  const connector = JSON.stringify({ rows: [1, 2, 3].map((hour) => ({ date: '20261201', hour, sessions: 5 })) });
  assert.equal(readAnalytics(connector).parts.length, 3);
});
test('two periods, each with its own line of totals: the current one, without its totals', () => {
  const csv = (a, b) => `Landing page,Date range,Sessions\n,${a},300\n/a,${a},200\n/b,${a},100\n,${b},150\n/a,${b},90\n/b,${b},60\n`;
  const sums = (text) => readAnalytics(text).rows.map((x) => x.sessions);
  assert.deepEqual(sums(csv('Current', 'Previous')), [200, 100]);
  assert.deepEqual(sums(csv('Previous', 'Current')), [90, 60]);
  assert.deepEqual(sums(csv('2026-11-01 - 2026-11-30', '2026-12-01 - 2026-12-20')), [90, 60]);
  assert.deepEqual(sums(csv('"Nov 1 - Nov 30, 2026"', '"Dec 1 - Dec 20, 2026"')), [90, 60]);
});

// ---------- what a fourth review found ----------

const on = (hostName, rows) => rows.map((x) => ({ ...x, hostName }));
const thirty = (make) => Array.from({ length: 30 }, (_, i) => make(i)).join('\n');
test('two parts with other pages get no remark, two months are never added', async () => {
  const part = (folder, kind, n) => `Landing page,Sessions,Kind\n${thirty((i) => `/${folder}${i},${n - i},${kind}`)}\n`;
  assert.equal((await check([part('a', 'new', 200), part('b', 'old', 100)])).rule('the report'), undefined);
  const month = (name, n) => `Landing page,Sessions,Month\n${thirty((i) => `/p${i},${n - i},${name}`)}\n`;
  assert.match((await check([month(11, 200), month(12, 100)])).stderr, /two periods\?/);
  for (const money of ['US$', 'R$ ', 'AED ', 'CHF ']) {
    const paid = (n) => `Landing page,Sessions,Cost\n${thirty((i) => `/p${i},${n - i},${money}${n + i}`)}\n`;
    assert.match((await check([paid(200), paid(100)])).stderr, /two periods\?/, money);
  }
  const numbered = (n) => `Row ID,Landing page,Sessions\n${thirty((i) => `${(i + n) % 30},/p${i},${n - i}`)}\n`;
  assert.match((await check([numbered(200), numbered(101)])).stderr, /two periods\?/);
});
test('a limit counts the rows of all periods, and a real line without a name is no total', () => {
  const rows = (period, n) => Array.from({ length: n }, (_, i) => `/p${i},${period},${9000 - i}`).join('\n');
  assert.equal(readAnalytics(`Landing page,Date range,Sessions\n${rows('Current', 2500)}\n${rows('Previous', 2500)}\n`).cut, true);
  const blank = readAnalytics('Landing page,Date range,Sessions\n/a,Current,90\n,Current,85\n/a,Previous,200\n,Previous,300\n').rows;
  assert.deepEqual(
    blank.map((x) => x.sessions),
    [90, 85],
  );
});
test('two sites in one property and no list by page: nobody can tell which one Search Console counted', async () => {
  const report = [
    ...on(
      'other.example',
      daily(60, () => 400),
    ),
    ...on(
      'www.example.com',
      daily(40, () => 95),
    ),
  ];
  const list = clicks(60, () => 100);
  const unknown = await check([report], list);
  assert.equal(unknown.rule('visits for each click over time').state, 'open');
  assert.equal(unknown.rule('visits for each click over time').evidence.length, 2);
  const page = (host) => ({ page: `https://${host}/`, clicks: 3000, impressions: 90_000, position: 5 });
  assert.equal((await check([report], list, [page('www.example.com')])).rule('days with clicks and no visit').state, 'look');
  const none = await check([report], list, [page('third.example')]);
  assert.match(none.rule('visits for each click over time').what, /^no visit from Google under a host name/);
});
test('visits that moved to another name of the site: the report says where they are', async () => {
  const moved = [
    ...on(
      'm.example.com',
      daily(30, () => 90),
    ),
    ...on('www.example.com', daily(60, () => 92).slice(30)),
  ];
  const www = [{ page: 'https://www.example.com/', clicks: 3000, impressions: 90_000, position: 5 }];
  const r = await check(
    [moved],
    clicks(60, () => 100),
    www,
  );
  assert.match(r.rule('days with clicks and no visit').what, /only under m\.example\.com/);
});
test('visits and results side by side for each kind of page', async () => {
  const articles = Array.from({ length: 40 }, (_, i) => lands(`/blog/${i}`, 10));
  const r = await check([[...articles, lands('/repair/roof', 30, 4), lands('/repair/wall', 20, 1), lands('/', 60, 2)]]);
  assert.deepEqual(
    r.rule('visits and results by kind of page').evidence.map((x) => x.replace(/\s+/g, ' ')),
    ['/blog/...: 400 visits, 0 key events', '/: 60 visits, 2 key events', '/repair/...: 50 visits, 5 key events'],
  );
  const alone = await check([[lands('/a', 50, 1), lands('/b', 60, 2)]]);
  assert.equal(alone.rule('visits and results by kind of page'), undefined, 'single pages are listed one by one already');
});
